/**
 * Phase 2 — Wizard khởi tạo, mã mời, rời gia đình (PLAN 6.1; docs/05_TEST_CASES.md nhóm ONB).
 * A1 = ADMIN nhà A, A2 = MEMBER nhà A, B1 = ADMIN nhà B, C1 = người mới chưa có gia đình.
 */
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

let pool: pg.Pool;
let A1: string, A2: string, B1: string, C1: string;
let famA: string, famB: string;

const q = <T = Record<string, unknown>>(user: string, sql: string, params: unknown[] = []) =>
  asUser(pool, user, async (c) => (await c.query(sql, params)).rows as T[]);

async function createWithOpening(user: string, fam: string, account: object, opening: number | null, qty: number | null = null) {
  const rows = await q<{ id: string }>(user,
    "select public.create_account_with_opening($1, $2::jsonb, $3, '2026-12-09', $4) as id",
    [fam, JSON.stringify(account), opening, qty]);
  return rows[0].id;
}

async function balance(user: string, accountId: string) {
  const rows = await q<{ balance: string; quantity: string }>(user,
    "select balance, quantity from public.v_account_balances where account_id = $1", [accountId]);
  return rows[0] ? { balance: Number(rows[0].balance), quantity: Number(rows[0].quantity) } : null;
}

beforeAll(async () => {
  pool = await createTestDatabase();
  A1 = await createUser(pool, "a1@example.test");
  A2 = await createUser(pool, "a2@example.test");
  B1 = await createUser(pool, "b1@example.test");
  C1 = await createUser(pool, "c1@example.test");
  famA = (await q<{ id: string }>(A1, "select public.create_family('Nhà A', 'Toàn') as id"))[0].id;
  famB = (await q<{ id: string }>(B1, "select public.create_family('Nhà B', 'Bình') as id"))[0].id;
  const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [famA]))[0].code;
  expect((await q<{ r: string }>(A2, "select public.join_family($1, 'Vợ') as r", [code]))[0].r).toBe("OK");
});

afterAll(async () => {
  if (pool) await dropTestDatabase(pool);
});

describe("Wizard — số dư đầu kỳ (create_account_with_opening)", () => {
  it("ONB-01: ví tiền mặt 2.500.000 → số dư +2.500.000, có 1 giao dịch ADJUSTMENT/OPENING nguồn WIZARD", async () => {
    const id = await createWithOpening(A1, famA, { name: "Tiền mặt", account_type: "CASH", location: "Ở nhà" }, 2_500_000);
    expect(await balance(A1, id)).toEqual({ balance: 2_500_000, quantity: 0 });
    const tx = await q(A1, "select tx_type, adjustment_reason, source, note from public.v_transactions where to_account_id = $1", [id]);
    expect(tx).toEqual([{ tx_type: "ADJUSTMENT", adjustment_reason: "OPENING", source: "WIZARD", note: "Số dư đầu kỳ" }]);
  });

  it("ONB-02: thẻ tín dụng đang nợ 3.000.000 → số dư −3.000.000 (nợ là số âm)", async () => {
    const id = await createWithOpening(A1, famA, {
      name: "Thẻ VIB", account_type: "CREDIT_CARD", location: "VIB", credit_limit: 50_000_000, statement_day: 20, due_day: 5,
    }, 3_000_000);
    expect((await balance(A1, id))!.balance).toBe(-3_000_000);
  });

  it("ONB-03: khoản vay còn nợ 800tr → số dư −800.000.000", async () => {
    const id = await createWithOpening(A1, famA, {
      name: "Vay mua nhà", account_type: "LOAN", location: "BIDV", loan_principal: 1_000_000_000, interest_rate: 8.5,
      term_months: 240, repay_day: 10, repay_method: "EQUAL_PRINCIPAL",
    }, 800_000_000);
    expect((await balance(A1, id))!.balance).toBe(-800_000_000);
  });

  it("ONB-04: vàng 5 chỉ trị giá 42.500.000 → số dư 42.500.000, số lượng 5", async () => {
    const id = await createWithOpening(A1, famA, { name: "Vàng SJC", account_type: "GOLD", location: "Két nhà", asset_code: "SJC", unit: "CHI" }, 42_500_000, 5);
    expect(await balance(A1, id)).toEqual({ balance: 42_500_000, quantity: 5 });
  });

  it("ONB-05: không nhập số dư (0) → tạo Account, không tạo giao dịch", async () => {
    const id = await createWithOpening(A1, famA, { name: "MoMo", account_type: "EWALLET", location: "Điện thoại" }, 0);
    expect((await balance(A1, id))!.balance).toBe(0);
    expect(await q(A1, "select 1 from public.v_transactions where to_account_id = $1 or from_account_id = $1", [id])).toHaveLength(0);
  });

  it("ONB-06: thiếu trường bắt buộc theo loại (sổ tiết kiệm thiếu lãi suất) → từ chối, không để lại Account mồ côi", async () => {
    await expect(createWithOpening(A1, famA, { name: "Sổ TK lỗi", account_type: "SAVINGS_DEPOSIT", location: "VCB", institution: "VCB" }, 100_000_000))
      .rejects.toThrow(/accounts_savings_ck/);
    expect(await q(A1, "select 1 from public.accounts where name = 'Sổ TK lỗi'")).toHaveLength(0);
  });

  it("ONB-07: số dư âm → từ chối", async () => {
    await expect(createWithOpening(A1, famA, { name: "Âm", account_type: "CASH", location: "x" }, -5)).rejects.toThrow(/OPENING_MUST_BE_POSITIVE/);
  });

  it("ONB-08: người nhà B không tạo được Account vào nhà A qua RPC (RLS vẫn áp dụng)", async () => {
    await expect(createWithOpening(B1, famA, { name: "Xâm nhập", account_type: "CASH", location: "x" }, 1000))
      .rejects.toThrow(/row-level security/);
  });

  it("ONB-09: không giả mạo được chủ sở hữu (owner trong JSON bị bỏ qua)", async () => {
    const id = await createWithOpening(A2, famA, { name: "Ví vợ", account_type: "CASH", location: "Túi", owner_user_id: A1, visibility: "PRIVATE" }, 500_000);
    const rows = await q<{ owner_user_id: string }>(A2, "select owner_user_id from public.accounts where id = $1", [id]);
    expect(rows[0].owner_user_id).toBe(A2);
    // Riêng của vợ → chồng (ADMIN) không thấy số dư
    expect(await balance(A1, id)).toBeNull();
  });

  it("ONB-10: Tài sản ròng ban đầu = Σ số dư nhìn thấy được", async () => {
    const rows = await q<{ total: string }>(A1, "select sum(balance)::bigint as total from public.v_account_balances where family_id = $1", [famA]);
    // 2.500.000 − 3.000.000 − 800.000.000 + 42.500.000 + 0 (không gồm ví riêng của vợ)
    expect(Number(rows[0].total)).toBe(2_500_000 - 3_000_000 - 800_000_000 + 42_500_000);
  });
});

describe("Mã mời & thành viên", () => {
  it("INV-01: ADMIN thu hồi mã → mã không dùng được nữa", async () => {
    const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [famA]))[0].code;
    await q(A1, "update public.invites set revoked_at = now() where code = $1", [code]);
    expect((await q<{ r: string }>(C1, "select public.join_family($1, 'Khách') as r", [code]))[0].r).toBe("INVALID");
  });

  it("INV-02: MEMBER không xem/thu hồi được mã mời", async () => {
    expect(await q(A2, "select * from public.invites")).toHaveLength(0);
  });

  it("INV-03: mã hết hạn (quá 7 ngày) → INVALID", async () => {
    const code = (await q<{ code: string }>(A1, "select public.create_invite($1) as code", [famA]))[0].code;
    await pool.query("update public.invites set expires_at = now() - interval '1 minute' where code = $1", [code]);
    expect((await q<{ r: string }>(C1, "select public.join_family($1, 'Khách') as r", [code]))[0].r).toBe("INVALID");
  });

  it("INV-04: đang ở gia đình khác thì không tạo/tham gia được gia đình mới", async () => {
    await expect(q(A2, "select public.create_family('Nhà mới', 'Vợ')")).rejects.toThrow(/ALREADY_IN_FAMILY/);
    const code = (await q<{ code: string }>(B1, "select public.create_invite($1) as code", [famB]))[0].code;
    expect((await q<{ r: string }>(A2, "select public.join_family($1, 'Vợ') as r", [code]))[0].r).toBe("ALREADY_IN_FAMILY");
  });

  it("MEM-01: ADMIN duy nhất không rời gia đình được", async () => {
    await expect(q(A1, "select public.leave_family($1)", [famA])).rejects.toThrow(/FAMILY_NEEDS_ADMIN/);
  });

  it("MEM-02: thành viên rời đi → mất quyền xem dữ liệu nhà A; Account chung ở lại; Account riêng vẫn thuộc người đó", async () => {
    const shared = await createWithOpening(A2, famA, { name: "Quỹ chung vợ tạo", account_type: "CASH", location: "Tủ" }, 1_000_000);
    await q(A2, "select public.leave_family($1)", [famA]);
    expect(await q(A2, "select * from public.accounts where family_id = $1", [famA])).toHaveLength(0);
    expect(await balance(A1, shared)).toEqual({ balance: 1_000_000, quantity: 0 });
    const own = await pool.query("select count(*)::int as n from public.accounts where owner_user_id = $1 and visibility = 'PRIVATE'", [A2]);
    expect(own.rows[0].n).toBe(1);
    // Sau khi rời có thể tạo gia đình mới
    const fam = (await q<{ id: string }>(A2, "select public.create_family('Nhà mới', 'Vợ') as id"))[0].id;
    expect(fam).toBeTruthy();
  });

  it("MEM-03: người chưa đăng nhập không gọi được RPC wizard", async () => {
    await expect(asUser(pool, null, (c) => c.query(
      "select public.create_account_with_opening($1, '{}'::jsonb)", [famA]), { role: "anon" }))
      .rejects.toThrow(/permission denied/);
  });
});

describe("Ảnh đại diện (0006)", () => {
  it("AVA-01: lưu được ảnh tự chọn dạng data URL JPEG; tự cập nhật hồ sơ của mình", async () => {
    const tiny = "data:image/jpeg;base64," + "A".repeat(100);
    await q(A1, "update public.family_members set avatar_url = $1, avatar_custom = true where user_id = $2 and left_at is null", [tiny, A1]);
    const r = await q<{ avatar_url: string; avatar_custom: boolean }>(A1, "select avatar_url, avatar_custom from public.family_members where user_id = $1 and left_at is null", [A1]);
    expect(r[0]).toEqual({ avatar_url: tiny, avatar_custom: true });
  });

  it("AVA-02: từ chối link http, javascript:, SVG và ảnh quá lớn", async () => {
    for (const bad of ["http://x.com/a.png", "javascript:alert(1)", "data:image/svg+xml;base64,AAAA",
      "data:image/jpeg;base64," + "A".repeat(60_001)]) {
      await expect(q(A1, "update public.family_members set avatar_url = $1 where user_id = $2 and left_at is null", [bad, A1]))
        .rejects.toThrow(/family_members_avatar_ck/);
    }
  });

  it("AVA-03: người nhà B không sửa được ảnh của người nhà A", async () => {
    await q(B1, "update public.family_members set avatar_url = null where user_id = $1", [A1]);
    const r = await q<{ avatar_url: string | null }>(A1, "select avatar_url from public.family_members where user_id = $1 and left_at is null", [A1]);
    expect(r[0].avatar_url).not.toBeNull();
  });
});
