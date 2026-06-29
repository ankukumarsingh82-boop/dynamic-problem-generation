import { Pool, type PoolConfig } from "pg";

let pool: Pool | null = null;

/** Strip sslmode from URL so Pool.ssl config controls verification (Supabase pooler). */
export function resolveKbDatabaseUrl(raw?: string): string {
  const url = (raw ?? process.env.KB_DATABASE_URL ?? "").trim();
  if (!url) {
    throw new Error(
      "KB_DATABASE_URL is not set. Add your Supabase Session pooler connection string from Dashboard → Database."
    );
  }
  return url
    .replace(/[?&]sslmode=[^&]*/g, "")
    .replace(/\?&/, "?")
    .replace(/\?$/, "");
}

function poolSsl(): PoolConfig["ssl"] {
  if (process.env.KB_DATABASE_SSL_REJECT_UNAUTHORIZED === "true") {
    return undefined;
  }
  return { rejectUnauthorized: false };
}

export function getKbPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: resolveKbDatabaseUrl(),
      max: Number(process.env.KB_DATABASE_POOL_MAX ?? 3),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: Number(process.env.KB_DATABASE_CONNECT_TIMEOUT_MS ?? 15_000),
      ssl: poolSsl(),
    });
  }
  return pool;
}

export async function testKbConnection(): Promise<boolean> {
  const client = await getKbPool().connect();
  try {
    await client.query("SELECT 1");
    return true;
  } finally {
    client.release();
  }
}

export async function closeKbPool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
