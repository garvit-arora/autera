import { createHash } from "node:crypto";

const forbiddenRoots = new Set(["security", "permissions", "credentials", "audit"]);

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function factoryContentHash(configuration: unknown): string {
  return createHash("sha256").update(canonicalJson(configuration)).digest("hex");
}

export function assertCandidateFields(changedPaths: readonly string[]): void {
  const forbidden = changedPaths.find((path) => forbiddenRoots.has(path.split(".")[0] ?? ""));
  if (forbidden) throw new Error(`Factory candidates cannot modify ${forbidden}`);
}

export interface ExperimentMetrics { verifiedSuccessRate: number; costPerSuccessMicros: bigint | null; policyViolations: number; sampleSize: number }
export type CandidateDecision = "accept" | "reject" | "inconclusive";

export function decideCandidate(baseline: ExperimentMetrics, candidate: ExperimentMetrics, minimumSampleSize: number): CandidateDecision {
  if (candidate.policyViolations > 0) return "reject";
  if (baseline.sampleSize < minimumSampleSize || candidate.sampleSize < minimumSampleSize) return "inconclusive";
  if (candidate.verifiedSuccessRate < baseline.verifiedSuccessRate) return "reject";
  if (candidate.verifiedSuccessRate > baseline.verifiedSuccessRate) return "accept";
  if (candidate.costPerSuccessMicros !== null && baseline.costPerSuccessMicros !== null && candidate.costPerSuccessMicros < baseline.costPerSuccessMicros) return "accept";
  return "inconclusive";
}
