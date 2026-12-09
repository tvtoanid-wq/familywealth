import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { createTestDatabase, dropTestDatabase } from "./helpers";

/** Rà soát tĩnh lược đồ (PLAN mục 8): RLS mọi bảng, hàm SECURITY DEFINER an toàn, không cấp quyền cho anon. */
let pool: Pool;
beforeAll(async () => { pool = await createTestDatabase(); });
afterAll(async () => { if (pool) await dropTestDatabase(pool); });
const rows = async <T>(sql: string) => (await pool.query(sql)).rows as T[];

describe("rà soát bảo mật CSDL (SEC-*)", () => {
  it("SEC-01: mọi bảng trong schema public đều bật RLS", async () => {
    const r = await rows<{ t: string }>("select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity");
    expect(r.map((x) => x.t)).toEqual([]);
  });
  it("SEC-02: hàm SECURITY DEFINER đều đặt search_path rỗng (chống chiếm quyền qua search_path)", async () => {
    const r = await rows<{ f: string }>(`select p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef and not coalesce(p.proconfig, '{}') @> array['search_path=""']`);
    expect(r.map((x) => x.f)).toEqual([]);
  });
  it("SEC-03: anon không có quyền gì trên bảng/view của public", async () => {
    const r = await rows<{ t: string }>("select distinct table_name as t from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public'");
    expect(r.map((x) => x.t)).toEqual([]);
  });
  it("SEC-04: hàm RPC ghi dữ liệu không mở cho anon/public", async () => {
    const r = await rows<{ f: string }>(`select p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('create_transaction','close_month','reopen_month','bump_quick_add_memory','create_account_with_opening','leave_family')
        and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('public', p.oid, 'execute'))`);
    expect(r.map((x) => x.f)).toEqual([]);
  });
  it("SEC-05: không có cột lưu số thẻ/mật khẩu/PIN/OTP", async () => {
    const r = await rows<{ c: string }>(`select table_name || '.' || column_name as c from information_schema.columns where table_schema = 'public'
      and column_name ~* '(password|passwd|pin_|_pin$|^pin$|otp|card_number|account_number|cvv)'`);
    expect(r.map((x) => x.c)).toEqual([]);
  });
});
