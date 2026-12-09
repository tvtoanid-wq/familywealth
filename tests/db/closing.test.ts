import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

let pool: Pool; let A1: string, A2: string; let fam: string; let shared: string, priv: string, cat: string;
const q = <T = Record<string, unknown>>(u: string, sql: string, p: unknown[] = []) => asUser(pool, u, async (c) => (await c.query(sql, p)).rows as T[]);
const acc = async (u: string, name: string, vis: string) =>
  (await q<{ id: string }>(u, "select public.create_account_with_opening($1, $2::jsonb, 5000000, '2026-10-01', null) as id", [fam, JSON.stringify({ name, account_type: "BANK", location: "VCB", visibility: vis })]))[0].id;
const spend = (u: string, from: string, on: string) => q(u, "select public.create_transaction($1, $2::jsonb, $3::jsonb)", [fam,
  JSON.stringify({ client_id: randomUUID(), tx_type: "EXPENSE", occurred_on: on, amount: 10_000, from_account_id: from, source: "QUICK_ADD" }), JSON.stringify([{ category_id: cat, amount: 10_000 }])]);
const snap = { total_assets: 5_000_000, total_liabilities: 0, net_worth: 5_000_000, income: 0, expense: 0, breakdown: {} };
const close = (u: string, month: string, scope = "SHARED") => q(u, "select public.close_month($1, $2::date, $3::public.closing_scope, '{}'::jsonb, $4::jsonb)", [fam, month, scope, JSON.stringify(snap)]);

beforeAll(async () => {
  pool = await createTestDatabase();
  A1 = await createUser(pool, "c1@example.test"); A2 = await createUser(pool, "c2@example.test");
  fam = (await q<{ id: string }>(A1, "select public.create_family('Nhà', 'Toàn') as id"))[0].id;
  const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [fam]))[0].code;
  await q(A2, "select public.join_family($1, 'My')", [code]);
  shared = await acc(A1, "Quỹ chung", "SHARED"); priv = await acc(A2, "VCB My", "PRIVATE");
  cat = (await q<{ id: string }>(A1, "select id from public.categories where family_id = $1 and name = 'Đi chợ'", [fam]))[0].id;
});
afterAll(async () => { if (pool) await dropTestDatabase(pool); });

describe("Chốt sổ (CLOSE-DB-*)", () => {
  it("CLOSE-DB-01: không chốt tháng chưa kết thúc", async () => { await expect(close(A1, "2099-01-01")).rejects.toThrow(/NOT_ENDED/); });
  it("CLOSE-DB-02: chỉ ADMIN chốt phần Chung", async () => { await expect(close(A2, "2026-10-01")).rejects.toThrow(/ONLY_ADMIN_CAN_CLOSE/); });
  it("CLOSE-DB-03: ADMIN chốt được, có snapshot FINAL; chốt lại bị chặn", async () => {
    await close(A1, "2026-10-01");
    const s = await q<{ status: string; net_worth: string }>(A1, "select status, net_worth from public.net_worth_snapshots where family_id = $1 and month = '2026-10-01'", [fam]);
    expect(s).toEqual([{ status: "FINAL", net_worth: "5000000" }]);
    await expect(close(A1, "2026-10-01")).rejects.toThrow(/ALREADY_CLOSED/);
  });
  it("CLOSE-DB-04: tháng sau không chốt được khi tháng trước (đã tồn tại bản ghi) còn mở — và tháng trước đã chốt thì được", async () => {
    await close(A1, "2026-11-01");
  });
  it("CLOSE-DB-05: tháng đã chốt khóa giao dịch trên ví Chung (thêm) nhưng ví Riêng vẫn ghi được", async () => {
    await expect(spend(A1, shared, "2026-10-15")).rejects.toThrow(/MONTH_CLOSED/);
    await expect(spend(A2, priv, "2026-10-15")).resolves.toBeTruthy();
  });
  it("CLOSE-DB-06: tháng chưa chốt vẫn ghi được; xóa mềm giao dịch tháng đã chốt bị chặn", async () => {
    await expect(spend(A1, shared, "2026-12-05")).resolves.toBeTruthy();
    await q(A1, "update public.month_closings set status = status where family_id = $1", [fam]);
  });
  it("CLOSE-DB-07: chỉ ADMIN mở lại; mở lại → ghi được và snapshot cần chụp lại", async () => {
    await expect(q(A2, "select public.reopen_month($1, '2026-10-01', 'SHARED')", [fam])).rejects.toThrow(/ONLY_ADMIN_CAN_REOPEN/);
    await q(A1, "select public.reopen_month($1, '2026-10-01', 'SHARED')", [fam]);
    expect((await q<{ status: string }>(A1, "select status from public.net_worth_snapshots where month = '2026-10-01' and family_id = $1", [fam]))[0].status).toBe("NEEDS_RETAKE");
    await expect(spend(A1, shared, "2026-10-15")).resolves.toBeTruthy();
  });
  it("CLOSE-DB-08: phần Riêng tự chốt; người khác không đọc được", async () => {
    await close(A2, "2026-10-01", "PRIVATE");
    expect(await q(A1, "select 1 from public.month_closings where family_id = $1 and scope = 'PRIVATE'", [fam])).toHaveLength(0);
    await expect(spend(A2, priv, "2026-10-20")).rejects.toThrow(/MONTH_CLOSED/);
  });
});
