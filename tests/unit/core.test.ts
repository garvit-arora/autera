import { describe, expect, it } from "vitest";
import { assertBudgetReservation, canTransitionTask, inPercentageRollout, rankEmployees, rolloutBucket, topologicalSort } from "@autera/core";
import { assertCandidateFields, decideCandidate, factoryContentHash } from "@autera/evolution";
import { assertSafeExternalUrl, isActionAllowed, redactSecrets, resolveWorkspacePath, verifyHmacSha256 } from "@autera/security";
import { createHmac } from "node:crypto";

describe("task state and DAG invariants", () => {
  it("permits verification-backed completion but not direct running completion", () => {
    expect(canTransitionTask("verifying", "completed")).toBe(true);
    expect(canTransitionTask("running", "completed")).toBe(false);
  });
  it("sorts dependencies and rejects cycles", () => {
    const sorted = topologicalSort([{ id: "verify", dependencies: ["build"] }, { id: "build", dependencies: [] }]);
    expect(sorted.map((item) => item.id)).toEqual(["build", "verify"]);
    expect(() => topologicalSort([{ id: "a", dependencies: ["b"] }, { id: "b", dependencies: ["a"] }])).toThrow(/cycle/);
  });
});

describe("workforce, flags and budgets", () => {
  it("ranks available capability coverage", () => {
    const result = rankEmployees([{ name: "typescript", weight: 2, minimumLevel: 3 }], [
      { id: "senior", available: true, currentWorkload: 0, capabilities: { typescript: 4 } },
      { id: "junior", available: true, currentWorkload: 0, capabilities: { typescript: 1 } }
    ]);
    expect(result[0]?.employeeId).toBe("senior");
    expect(result[0]?.coverage).toBe(1);
  });
  it("assigns deterministic rollout cohorts", () => {
    expect(rolloutBucket("candidate", "task-42")).toBe(rolloutBucket("candidate", "task-42"));
    expect(inPercentageRollout("candidate", "task-42", 100)).toBe(true);
    expect(inPercentageRollout("candidate", "task-42", 0)).toBe(false);
  });
  it("prevents overspending", () => {
    expect(() => assertBudgetReservation({ limitMicros: 100n, consumedMicros: 60n, reservedMicros: 30n }, 11n)).toThrow(/exceeded/);
  });
});

describe("security and evolution", () => {
  it("enforces roles and signatures", () => {
    expect(isActionAllowed("viewer", "promote_factory")).toBe(false);
    const secret = "a sufficiently long secret";
    const payload = "payload";
    const signature = `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
    expect(verifyHmacSha256(payload, signature, secret)).toBe(true);
    expect(redactSecrets("token=abc123 password=hunter2")).not.toContain("abc123");
  });
  it("blocks SSRF and workspace traversal", () => {
    expect(() => assertSafeExternalUrl("http://example.com")).toThrow(/HTTPS/);
    expect(() => assertSafeExternalUrl("https://169.254.169.254/latest/meta-data")).toThrow(/denied/);
    expect(assertSafeExternalUrl("https://api.github.com/repos").hostname).toBe("api.github.com");
    expect(() => resolveWorkspacePath("C:\\work\\repo", "..\\secret.txt")).toThrow(/escapes/);
  });
  it("uses immutable hashes and blocks security mutation", () => {
    expect(factoryContentHash({ b: 2, a: 1 })).toBe(factoryContentHash({ a: 1, b: 2 }));
    expect(() => assertCandidateFields(["security.allowedActions"])).toThrow(/cannot modify/);
  });
  it("treats small samples as inconclusive and violations as rejection", () => {
    expect(decideCandidate({ verifiedSuccessRate: 0.5, costPerSuccessMicros: 10n, policyViolations: 0, sampleSize: 2 }, { verifiedSuccessRate: 1, costPerSuccessMicros: 8n, policyViolations: 0, sampleSize: 2 }, 5)).toBe("inconclusive");
    expect(decideCandidate({ verifiedSuccessRate: 0.5, costPerSuccessMicros: 10n, policyViolations: 0, sampleSize: 5 }, { verifiedSuccessRate: 1, costPerSuccessMicros: 8n, policyViolations: 1, sampleSize: 5 }, 5)).toBe("reject");
  });
});
