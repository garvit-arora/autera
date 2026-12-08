import { getConnectionString } from "@netlify/database";
import postgres, { type Sql } from "postgres";

let client: Sql | undefined;

function connectionString(): string {
  const explicitUrl = process.env.DATABASE_URL?.trim();
  if (explicitUrl) return explicitUrl;
  if (process.env.NETLIFY_DB_URL || process.env.NETLIFY) return getConnectionString();
  throw new Error("Database is not configured. Set DATABASE_URL locally or provision Netlify Database.");
}

export function database(): Sql {
  client ??= postgres(connectionString(), { max: 8, idle_timeout: 20, connect_timeout: 10 });
  return client;
}

export async function closeDatabase(): Promise<void> {
  if (client) await client.end({ timeout: 5 });
  client = undefined;
}
