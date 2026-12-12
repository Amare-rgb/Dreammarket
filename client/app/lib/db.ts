import { Pool } from "pg";

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): Pool {
  if (pool) return pool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. The /api/auth routes require a Neon PostgreSQL connection string."
    );
  }

  pool = new Pool({
    connectionString,
    // Neon requires SSL; its cert chain is not in the default CA bundle.
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
  return pool;
}

async function ensureAuthTables(): Promise<void> {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    const db = getPool();
    // The `users` table is managed by Prisma (server/prisma/schema.prisma).
    // Only the auth-token secret store is owned by these route handlers.
    await db.query(`
      CREATE TABLE IF NOT EXISTS app_secrets (
        "key" VARCHAR(128) NOT NULL PRIMARY KEY,
        "value" TEXT NOT NULL
      )
    `);
  })();
  return schemaReady;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureAuthTables();
  const result = await getPool().query(sql, params);
  return result.rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<void> {
  await ensureAuthTables();
  await getPool().query(sql, params);
}

export async function getSecret(key: string): Promise<string | null> {
  const row = await queryOne<{ value: string }>(
    'SELECT "value" FROM app_secrets WHERE "key" = $1 LIMIT 1',
    [key]
  );
  return row?.value ?? null;
}

export async function setSecret(key: string, value: string): Promise<void> {
  await execute(
    'INSERT INTO app_secrets ("key", "value") VALUES ($1, $2) ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value"',
    [key, value]
  );
}
