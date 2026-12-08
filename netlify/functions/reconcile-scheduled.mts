import type { Config } from "@netlify/functions";
import { database } from "../../packages/database/src/client";
import { recoverExpiredJobs } from "../../packages/runtime/src/jobs";

export default async function reconcile(): Promise<void> {
  const sql = database();
  const recovered = await recoverExpiredJobs(sql);
  console.log(JSON.stringify({ event: "jobs.reconciled", recovered, timestamp: new Date().toISOString() }));
}

export const config: Config = { schedule: "*/15 * * * *" };
