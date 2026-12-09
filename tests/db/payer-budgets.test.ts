import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

let pool: Pool; let A1: string, A2: string, B1: string; let fam: string; let shared: string, priv: string, cat: string;
const q = <T = Record<string, unknown>>(u: string, sql: string, p: unknown[] = []) => asUser(pool, u, async (c) => (await c.query(sql, p)).rows as T[]);
const acc = async (u: string, name: string, vis: string, open: number) =>
  (await q<{ id: string }>(u, "select public.create_account_with_opening($1, $2::jsonb, $3, '2026-12-01', null) as id", [fam, JSON.stringify({ name, account_type: "BANK", location: "VCB", visibility: vis }), open]))[0].id;
const mk = (u: string, over: object) => q<{ id: string }>(u, "select public.create_transaction($1, $2::jsonb, $3::jsonb) as id", [fam,
  JSON.stringify({ client_id: randomUUID(), tx_type: "EXPENSE", occurred_on: "2026-12-09", amount: 50_000, source: "QUICK_ADD", ...over }), JSON.stringify([{ category_id: cat, amount: 50_000 }])]).then((r) => r[0].id);
const paidBy = async (u: string, id: string) => (await q<{ p: string | null }>(u, "select paid_by_user_id as p from public.v_transactions where id = $1", [id]))[0]?.p;

beforeAll(async () => {
  pool = await createTestDatabase();
  A1 = await createUser(pool, "p1@example.test"); A2 = await createUser(pool, "p2@example.test"); B1 = await createUser(pool, "p3@example.test");
  fam = (await q<{ id: string }>(A1, "select public.create_family('Nhà', 'Toàn') as id"))[0].id;
  const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [fam]))[0].code;
  await q(A2, "select public.join_family($1, 'My')", [code]);
  shared = await acc(A1, "Quỹ chung", "SHARED", 5_000_000); priv = await acc(A2, "VCB My", "PRIVATE", 2_000_000);
  cat = (await q<{ id: string }>(A1, "select id from public.categories where family_id = $1 and name = 'Đi chợ'", [fam]))[0].id;
});
afterAll(async () => { if (pool) await dropTestDatabase(pool); });

describe("người chi (PAY-*)", () => {
  it("PAY-01: mặc định người chi = người nhập", async () => { expect(await paidBy(A1, await mk(A1, { from_account_id: shared }))).toBe(A1); });
  it("PAY-02: nhập hộ — chọn vợ trả từ quỹ chung", async () => { expect(await paidBy(A1, await mk(A1, { from_account_id: shared, paid_by_user_id: A2 }))).toBe(A2); });
  it("PAY-03: chi từ TK riêng của vợ → người chi luôn là vợ dù gửi gì", async () => {
    expect(await paidBy(A2, await mk(A2, { from_account_id: priv, paid_by_user_id: A1, is_family_expense: true }))).toBe(A2);
  });
  it("PAY-04: người ngoài gia đình không thể là người chi", async () => {
    await expect(mk(A1, { from_account_id: shared, paid_by_user_id: B1 })).rejects.toThrow(/PAYER_NOT_MEMBER/);
  });
});

describe("ngân sách nhóm (GB-*)", () => {
  it("GB-01: ADMIN đặt được; mỗi nhóm 1 dòng", async () => {
    await q(A1, "insert into public.group_budgets(family_id, group_key, amount) values ($1, 'an-uong', 6000000)", [fam]);
    await expect(q(A1, "insert into public.group_budgets(family_id, group_key, amount) values ($1, 'an-uong', 1)", [fam])).rejects.toThrow();
  });
  it("GB-02: thành viên thường xem được nhưng không sửa được", async () => {
    expect(await q(A2, "select amount from public.group_budgets where family_id = $1", [fam])).toHaveLength(1);
    expect(await q(A2, "update public.group_budgets set amount = 1 where family_id = $1 returning id", [fam])).toHaveLength(0);
    await expect(q(A2, "insert into public.group_budgets(family_id, group_key, amount) values ($1, 'hoc-phi', 5)", [fam])).rejects.toThrow();
  });
  it("GB-03: gia đình khác không thấy", async () => {
    const f2 = (await q<{ id: string }>(B1, "select public.create_family('Nhà B', 'Bình') as id"))[0].id;
    expect(await q(B1, "select 1 from public.group_budgets where family_id = $1", [fam])).toHaveLength(0);
    expect(f2).toBeTruthy();
  });
});
