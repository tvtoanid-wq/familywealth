/**
 * Tiện ích test database: dựng CSDL Postgres tạm, áp migration, đóng vai người dùng.
 * CHỈ chạy trên Postgres local/CI (không bao giờ chạy trên Supabase cloud).
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import pg from "pg";

const ADMIN_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";
const ALLOWED_HOSTS = new Set(["localhost", "127.0.0.1", "postgres", "::1"]);

export const TEST_DB = `fw_test_${process.pid}`;

function assertSafeHost(url: string) {
  const host = new URL(url).hostname;
  if (!ALLOWED_HOSTS.has(host)) {
    throw new Error(`Từ chối chạy test DB trên host "${host}" — chỉ cho phép Postgres local/CI.`);
  }
}

function urlFor(db: string) {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${db}`;
  return u.toString();
}

/** Tạo CSDL mới, áp stub Supabase + toàn bộ migration theo thứ tự tên file. */
export async function createTestDatabase(): Promise<pg.Pool> {
  assertSafeHost(ADMIN_URL);
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${TEST_DB}`);
  await admin.query(`create database ${TEST_DB}`);
  await admin.end();

  const pool = new pg.Pool({ connectionString: urlFor(TEST_DB), max: 4 });
  const root = join(__dirname, "..", "..");
  await pool.query(readFileSync(join(root, "tests/db/supabase-stub.sql"), "utf8"));
  const migDir = join(root, "supabase/migrations");
  for (const f of readdirSync(migDir).filter((n) => n.endsWith(".sql")).sort()) {
    await pool.query(readFileSync(join(migDir, f), "utf8"));
  }
  return pool;
}

export async function dropTestDatabase(pool: pg.Pool) {
  await pool.end();
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${TEST_DB} with (force)`);
  await admin.end();
}

export async function createUser(pool: pg.Pool, email: string): Promise<string> {
  const id = randomUUID();
  await pool.query("insert into auth.users(id, email) values ($1, $2)", [id, email]);
  return id;
}

/**
 * Chạy `fn` trong 1 transaction với vai trò `authenticated` và auth.uid() = userId
 * (giống request thật qua Supabase). Mặc định COMMIT; lỗi thì ROLLBACK và ném lại.
 */
export async function asUser<T>(
  pool: pg.Pool,
  userId: string | null,
  fn: (c: pg.PoolClient) => Promise<T>,
  opts: { rollback?: boolean; role?: "authenticated" | "anon" } = {},
): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${opts.role ?? "authenticated"}`);
    await c.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(userId ? { sub: userId, role: "authenticated" } : { role: "anon" }),
    ]);
    const out = await fn(c);
    await c.query(opts.rollback ? "rollback" : "commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}
