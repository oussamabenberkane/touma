import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

/** The site runs from the seed until this variable exists. */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5_000 });
    // An idle connection closed by the server must not take the process down.
    pool.on("error", (error) => console.error("Database connection closed:", error.message));
  }
  return pool;
}

export async function query<Row extends QueryResultRow>(text: string, values: unknown[] = []): Promise<Row[]> {
  return (await getPool().query<Row>(text, values)).rows;
}

/** Runs several statements so that all of them apply, or none. */
export async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
