import { createHash } from "node:crypto";

export function rolloutBucket(flagKey: string, targetingKey: string, salt = "v1"): number {
  const hex = createHash("sha256").update(`${salt}:${flagKey}:${targetingKey}`).digest("hex").slice(0, 13);
  return Number.parseInt(hex, 16) % 10_000;
}

export function inPercentageRollout(flagKey: string, targetingKey: string, percentage: number, salt?: string): boolean {
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) throw new Error("Percentage must be between 0 and 100");
  return rolloutBucket(flagKey, targetingKey, salt) < Math.round(percentage * 100);
}
