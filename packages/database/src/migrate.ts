import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { closeDatabase, database } from "./client";

const directory = resolve(process.cwd(), "netlify/database/migrations");
const checkOnly = process.argv.includes("--check");

async function main(): Promise<void> {
  const sql = database();
  await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
  const files = (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort();
  const applied = new Set((await sql<{ name: string }[]>`SELECT name FROM schema_migrations`).map((row) => row.name));
  const pending = files.filter((name) => !applied.has(name));
  if (checkOnly) {
    if (pending.length > 0) throw new Error(`Pending migrations: ${pending.join(", ")}`);
    console.log(`Migration check passed (${applied.size} applied)`);
    return;
  }
  for (const name of pending) {
    const source = await readFile(resolve(directory, name), "utf8");
    await sql.begin(async (transaction) => {
      await transaction.unsafe(source);
      await transaction`INSERT INTO schema_migrations (name) VALUES (${name})`;
    });
    console.log(`Applied ${name}`);
  }
  console.log(`Database current (${files.length} migrations)`);
}

main().finally(closeDatabase).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
