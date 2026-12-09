/** Phase 4b — lưu giao dịch nguyên tử, idempotent, RLS, ghi nhớ thói quen (TX-17/18/19, QA-20). */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

let pool: pg.Pool;
let A1: string, A2: string, B1: string;
let famA: string, famB: string;
let cash: string, fund: string, wifePriv: string, husbandPriv: string, catCho: string, catDien: string;

const q = <T = Record<string, unknown>>(user: string, sql: string, params: unknown[] = []) =>
  asUser(pool, user, async (c) => (await c.query(sql, params)).rows as T[]);
const mkAccount = async (user: string, fam: string, name: string, type: string, vis: "SHARED" | "PRIVATE", opening: number) =>
  (await q<{ id: string }>(user, "select public.create_account_with_opening($1, $2::jsonb, $3, '2026-12-01', null) as id",
    [fam, JSON.stringify({ name, account_type: type, location: "Nhà", visibility: vis }), opening]))[0].id;
const tx = (over: Record<string, unknown>) => ({ client_id: randomUUID(), occurred_on: "2026-12-09", source: "QUICK_ADD", ...over });
const create = (user: string, fam: string, t: object, lines: object[] = []) =>
  q<{ id: string }>(user, "select public.create_transaction($1, $2::jsonb, $3::jsonb) as id", [fam, JSON.stringify(t), JSON.stringify(lines)]).then((r) => r[0].id);
const balance = async (user: string, id: string) => Number((await q<{ balance: string }>(user, "select balance from public.v_account_balances where account_id = $1", [id]))[0].balance);

beforeAll(async () => {
  pool = await createTestDatabase();
  A1 = await createUser(pool, "a1@example.test"); A2 = await createUser(pool, "a2@example.test"); B1 = await createUser(pool, "b1@example.test");
  famA = (await q<{ id: string }>(A1, "select public.create_family('Nhà A', 'Toàn') as id"))[0].id;
  famB = (await q<{ id: string }>(B1, "select public.create_family('Nhà B', 'Bình') as id"))[0].id;
  const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [famA]))[0].code;
  await q(A2, "select public.join_family($1, 'Vợ')", [code]);
  cash = await mkAccount(A1, famA, "Tiền mặt", "CASH", "SHARED", 1_000_000);
  fund = await mkAccount(A1, famA, "Quỹ chung", "BANK", "SHARED", 10_000_000);
  husbandPriv = await mkAccount(A1, famA, "VCB riêng chồng", "BANK", "PRIVATE", 5_000_000);
  wifePriv = await mkAccount(A2, famA, "VCB riêng vợ", "BANK", "PRIVATE", 0);
  const cats = await q<{ id: string; name: string }>(A1, "select id, name from public.categories where family_id = $1 and kind = 'EXPENSE'", [famA]);
  catCho = cats.find((c) => c.name === "Đi chợ")!.id; catDien = cats.find((c) => c.name === "Điện")!.id;
});
afterAll(async () => { if (pool) await dropTestDatabase(pool); });

describe("create_transaction", () => {
  it("chi tiêu: số dư giảm, có 1 dòng danh mục", async () => {
    const id = await create(A1, famA, tx({ tx_type: "EXPENSE", amount: 250_000, from_account_id: cash }), [{ category_id: catCho, amount: 250_000 }]);
    expect(await balance(A1, cash)).toBe(750_000);
    const lines = await q(A1, "select category_id, amount from public.transaction_lines where transaction_id = $1", [id]);
    expect(lines).toEqual([{ category_id: catCho, amount: "250000" }]);
  });
  it("TX-18: gửi lại cùng client_id → trả cùng id, chỉ 1 bản ghi", async () => {
    const t = tx({ tx_type: "EXPENSE", amount: 100_000, from_account_id: cash });
    const a = await create(A1, famA, t, [{ category_id: catCho, amount: 100_000 }]);
    const b = await create(A1, famA, t, [{ category_id: catCho, amount: 100_000 }]);
    expect(b).toBe(a);
    expect((await q(A1, "select 1 from public.v_transactions where client_id = $1", [t.client_id]))).toHaveLength(1);
  });
  it("TX-17: tách hóa đơn 2 danh mục khớp tổng; lệch 1 đồng bị từ chối", async () => {
    await create(A1, famA, tx({ tx_type: "EXPENSE", amount: 1_000_000, from_account_id: fund }), [{ category_id: catCho, amount: 700_000 }, { category_id: catDien, amount: 300_000 }]);
    await expect(create(A1, famA, tx({ tx_type: "EXPENSE", amount: 1_000_000, from_account_id: fund }), [{ category_id: catCho, amount: 700_000 }, { category_id: catDien, amount: 299_999 }])).rejects.toThrow(/TX_LINES_SUM_MISMATCH/);
  });
  it("chuyển khoản không được có dòng danh mục; thiếu dòng cho chi tiêu bị từ chối", async () => {
    await expect(create(A1, famA, tx({ tx_type: "TRANSFER", amount: 1, from_account_id: cash, to_account_id: fund }), [{ category_id: catCho, amount: 1 }])).rejects.toThrow(/TX_LINES_NOT_ALLOWED/);
    await expect(create(A1, famA, tx({ tx_type: "EXPENSE", amount: 5, from_account_id: cash }), [])).rejects.toThrow(/TX_LINES_SUM_MISMATCH/);
    const before = await balance(A1, fund);
    await create(A1, famA, tx({ tx_type: "TRANSFER", amount: 2_000_000, from_account_id: fund, to_account_id: cash }));
    expect(await balance(A1, fund)).toBe(before - 2_000_000);
  });
  it("RLS: không ghi vào tài khoản riêng của người khác, không ghi sang gia đình khác, khách bị chặn", async () => {
    await expect(create(A1, famA, tx({ tx_type: "EXPENSE", amount: 1, from_account_id: wifePriv }), [{ category_id: catCho, amount: 1 }])).rejects.toThrow();
    await expect(create(B1, famA, tx({ tx_type: "EXPENSE", amount: 1, from_account_id: cash }), [{ category_id: catCho, amount: 1 }])).rejects.toThrow();
    await expect(asUser(pool, null, (c) => c.query("select public.create_transaction($1, '{}'::jsonb)", [famA]), { role: "anon" })).rejects.toThrow();
  });
  it("chi từ TK riêng gắn 'Cả nhà': chồng thấy dòng giao dịch nhưng không thấy tên TK riêng của vợ (D-41)", async () => {
    const id = await create(A2, famA, tx({ tx_type: "EXPENSE", amount: 3_000_000, from_account_id: wifePriv, is_family_expense: true }), [{ category_id: catDien, amount: 3_000_000 }]);
    const row = (await q<{ from_account_id: string | null; from_private_owner_name: string | null; is_family_expense: boolean }>(A1,
      "select from_account_id, from_private_owner_name, is_family_expense from public.v_transactions where id = $1", [id]))[0];
    expect(row.from_account_id).toBeNull(); expect(row.from_private_owner_name).toBe("Vợ"); expect(row.is_family_expense).toBe(true);
    expect(await q(A1, "select 1 from public.v_account_balances where account_id = $1", [wifePriv])).toHaveLength(0);
  });
  it("TX-19: xóa mềm hoàn lại số dư và ghi audit; thành viên khác gia đình không xóa được", async () => {
    const id = await create(A1, famA, tx({ tx_type: "EXPENSE", amount: 400_000, from_account_id: husbandPriv }), [{ category_id: catCho, amount: 400_000 }]);
    expect(await balance(A1, husbandPriv)).toBe(4_600_000);
    expect(await q(B1, "update public.transactions set deleted_at = now() where id = $1 returning id", [id])).toHaveLength(0);
    expect(await q(A1, "update public.transactions set deleted_at = now() where id = $1 returning id", [id])).toHaveLength(1);
    expect(await balance(A1, husbandPriv)).toBe(5_000_000);
    expect(Number((await q<{ n: string }>(A1, "select count(*) as n from public.audit_log where row_id = $1", [id]))[0].n)).toBeGreaterThan(0);
  });
});

describe("bump_quick_add_memory (QA-20)", () => {
  it("ghi nhớ rồi cập nhật: lần sau dùng ví/danh mục mới nhất, đếm số lần", async () => {
    await q(A1, "select public.bump_quick_add_memory($1, '  Đi Chợ ', $2, $3)", [famA, catCho, cash]);
    await q(A1, "select public.bump_quick_add_memory($1, 'đi chợ', $2, $3)", [famA, catCho, fund]);
    const rows = await q<{ keyword: string; account_id: string; hits: number }>(A1, "select keyword, account_id, hits from public.quick_add_memory where family_id = $1", [famA]);
    expect(rows).toEqual([{ keyword: "đi chợ", account_id: fund, hits: 2 }]);
    expect(await q(A2, "select 1 from public.quick_add_memory where family_id = $1", [famA])).toHaveLength(0); // mỗi người một thói quen
    await q(A1, "select public.bump_quick_add_memory($1, '   ', null, null)", [famA]);
    expect(await q(A1, "select 1 from public.quick_add_memory where family_id = $1", [famA])).toHaveLength(1);
  });
  it("người ngoài gia đình không ghi được", async () => {
    await expect(q(B1, "select public.bump_quick_add_memory($1, 'x', null, null)", [famA])).rejects.toThrow();
  });
  it("famB tồn tại độc lập", async () => { expect(famB).not.toBe(famA); });
});
