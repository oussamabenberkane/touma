/**
 * Creates missing tables, then adds the starting content that is not there yet.
 * Safe to run again: it never changes a part that is already in the database.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { seedSections } from "../lib/content/sections";

async function main() {
  // Table changes want a direct connection; Neon provides one beside the pooled one.
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing. Add it to .env.local first.");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
    const { rows } = await client.query<{ name: string }>("select name from schema_migrations");
    const applied = new Set(rows.map((row) => row.name));
    const folder = join(process.cwd(), "db", "migrations");
    for (const name of (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort()) {
      if (applied.has(name)) continue;
      await client.query("begin");
      try {
        await client.query(await readFile(join(folder, name), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [name]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
      console.log(`Tables: ${name} applied`);
    }
    for (const [key, data] of Object.entries(seedSections())) {
      const result = await client.query(
        "insert into content_sections (key, data, updated_by) values ($1, $2, 'seed') on conflict (key) do nothing",
        [key, JSON.stringify(data)],
      );
      console.log(`Content: ${key} ${result.rowCount ? "added" : "already there, left alone"}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
