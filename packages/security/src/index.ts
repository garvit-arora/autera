import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { resolve, relative, isAbsolute } from "node:path";

export type OrganizationRole = "owner" | "administrator" | "developer" | "reviewer" | "viewer";
export type PolicyAction = "read" | "create_task" | "approve" | "manage_members" | "promote_factory" | "merge_pr" | "deploy_production";

const allowed: Readonly<Record<OrganizationRole, readonly PolicyAction[]>> = {
  owner: ["read", "create_task", "approve", "manage_members", "promote_factory", "merge_pr", "deploy_production"],
  administrator: ["read", "create_task", "approve", "manage_members", "promote_factory", "merge_pr"],
  developer: ["read", "create_task"],
  reviewer: ["read", "approve"],
  viewer: ["read"]
};

export function isActionAllowed(role: OrganizationRole, action: PolicyAction): boolean { return allowed[role].includes(action); }

export function verifyHmacSha256(payload: string, provided: string | null, secret: string, prefix = "sha256="): boolean {
  if (!provided || secret.length < 16) return false;
  const expected = `${prefix}${createHmac("sha256", secret).update(payload).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function redactSecrets(value: string): string {
  return value
    .replace(/(bearer\s+)[a-z0-9._~+/=-]+/gi, "$1[REDACTED]")
    .replace(/((?:api[_-]?key|token|secret|password)\s*[=:]\s*)[^\s,;]+/gi, "$1[REDACTED]")
    .replace(/-----BEGIN [^-]+ PRIVATE KEY-----[\s\S]*?-----END [^-]+ PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]");
}

function privateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map(Number); const [a, b] = parts;
  if (parts.length !== 4 || a === undefined || b === undefined) return false;
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function assertSafeExternalUrl(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("Only HTTPS external URLs are allowed");
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname === "metadata.google.internal") throw new Error("Private network destinations are denied");
  if (isIP(hostname) === 4 && privateIpv4(hostname)) throw new Error("Private network destinations are denied");
  if (isIP(hostname) === 6 && (hostname === "::1" || hostname.startsWith("fc") || hostname.startsWith("fd") || hostname.startsWith("fe80:"))) throw new Error("Private network destinations are denied");
  if (url.username || url.password) throw new Error("Credentials in external URLs are denied");
  return url;
}

export function resolveWorkspacePath(workspaceRoot: string, untrustedPath: string): string {
  const root = resolve(workspaceRoot); const target = resolve(root, untrustedPath); const rel = relative(root, target);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("Path escapes the authorized workspace");
  return target;
}
