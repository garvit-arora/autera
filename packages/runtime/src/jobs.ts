import type { Sql } from "postgres";

export interface LeasedJob { id: string; organizationId: string; taskId: string | null; jobType: string; payload: unknown; attemptCount: number; maximumAttempts: number }

export async function acquireJobs(sql: Sql, workerId: string, limit: number, leaseSeconds = 60): Promise<LeasedJob[]> {
  if (limit < 1 || limit > 100) throw new Error("Job acquisition limit must be between 1 and 100");
  return sql.begin(async (transaction) => {
    const rows = await transaction<{
      id: string; organization_id: string; task_id: string | null; job_type: string; payload: unknown; attempt_count: number; maximum_attempts: number;
    }[]>`
      WITH candidates AS (
        SELECT id FROM jobs
        WHERE status = 'pending' AND scheduled_at <= now()
        ORDER BY scheduled_at, created_at
        FOR UPDATE SKIP LOCKED
        LIMIT ${limit}
      )
      UPDATE jobs j
      SET status = 'leased', lease_owner = ${workerId}, lease_expires_at = now() + (${leaseSeconds} * interval '1 second'), heartbeat_at = now(), attempt_count = attempt_count + 1, updated_at = now()
      FROM candidates c
      WHERE j.id = c.id
      RETURNING j.id, j.organization_id, j.task_id, j.job_type, j.payload, j.attempt_count, j.maximum_attempts
    `;
    return rows.map((row) => ({ id: row.id, organizationId: row.organization_id, taskId: row.task_id, jobType: row.job_type, payload: row.payload, attemptCount: row.attempt_count, maximumAttempts: row.maximum_attempts }));
  });
}

export async function recoverExpiredJobs(sql: Sql): Promise<number> {
  const rows = await sql<{ id: string }[]>`
    UPDATE jobs SET
      status = CASE WHEN attempt_count >= maximum_attempts THEN 'dead_letter'::job_status ELSE 'pending'::job_status END,
      lease_owner = NULL, lease_expires_at = NULL,
      scheduled_at = CASE WHEN attempt_count >= maximum_attempts THEN scheduled_at ELSE now() + (LEAST(300, power(2, attempt_count)) * interval '1 second') END,
      last_error = 'Lease expired', updated_at = now()
    WHERE status = 'leased' AND lease_expires_at < now()
    RETURNING id
  `;
  return rows.length;
}
