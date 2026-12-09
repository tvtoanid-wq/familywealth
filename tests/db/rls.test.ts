/**
 * Test RLS & toàn vẹn dữ liệu (docs/02_RLS_MATRIX.md, docs/05_TEST_CASES.md).
 * 2 gia đình, 3 người dùng giả lập: A1 = ADMIN nhà A, A2 = MEMBER nhà A, B1 = ADMIN nhà B.
 */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

let pool: pg.Pool;
let A1: string, A2: string, B1: string;
let famA: string, famB: string;
let vcbShared: string, a1Private: string, a2Private: string, receivable: string;
let catDiCho: string, catDien: string;

async function insertAccount(user: string, fam: string, fields: Record<string, unknown>): Promise<string> {
  return asUser(pool, user, async (c) => {
    const cols = Object.keys(fields);
    const vals = Object.values(fields);
    const r = await c.query(
      `insert into public.accounts(family_id, owner_user_id, created_by, ${cols.join(",")})
       values ($1, $2, $2, ${cols.map((_, i) => `$${i + 3}`).join(",")}) returning id`,
      [fam, user, ...vals],
    );
    return r.rows[0].id as string;
  });
}

type Tx = {
  type: string; amount: number; from?: string | null; to?: string | null;
  lines?: { category: string; amount: number }[]; familyExpense?: boolean; clientId?: string;
};

async function insertTx(c: pg.PoolClient, user: string, fam: string, tx: Tx): Promise<string> {
  const r = await c.query(
    `insert into public.transactions(family_id, client_id, tx_type, occurred_on, amount,
       from_account_id, to_account_id, is_family_expense, adjustment_reason, created_by)
     values ($1, $2, $3, '2026-12-09', $4, $5, $6, $7, $8, $9) returning id`,
    [fam, tx.clientId ?? randomUUID(), tx.type, tx.amount, tx.from ?? null, tx.to ?? null,
     tx.familyExpense ?? false, tx.type === "ADJUSTMENT" ? "OPENING" : null, user],
  );
  // RETURNING cần quyền SELECT cột id — đã cấp; các cột tài khoản thì không.
  const id = r.rows[0].id as string;
  for (const l of tx.lines ?? []) {
    await c.query(
      "insert into public.transaction_lines(family_id, transaction_id, category_id, amount) values ($1,$2,$3,$4)",
      [fam, id, l.category, l.amount],
    );
  }
  return id;
}

beforeAll(async () => {
  pool = await createTestDatabase();
  A1 = await createUser(pool, "a1@example.test");
  A2 = await createUser(pool, "a2@example.test");
  B1 = await createUser(pool, "b1@example.test");

  famA = await asUser(pool, A1, async (c) =>
    (await c.query("select public.create_family('Nhà A', 'Toàn') as id")).rows[0].id);
  famB = await asUser(pool, B1, async (c) =>
    (await c.query("select public.create_family('Nhà B', 'Bình') as id")).rows[0].id);

  const code = await asUser(pool, A1, async (c) =>
    (await c.query("select public.create_invite($1) as code", [famA])).rows[0].code as string);
  const joined = await asUser(pool, A2, async (c) =>
    (await c.query("select public.join_family($1, 'Vợ') as r", [code.toLowerCase()])).rows[0].r);
  expect(joined).toBe("OK");

  vcbShared = await insertAccount(A1, famA, { name: "VCB chung", account_type: "BANK", location: "VCB", visibility: "SHARED" });
  a1Private = await insertAccount(A1, famA, { name: "TCB riêng chồng", account_type: "BANK", location: "Techcombank", visibility: "PRIVATE" });
  a2Private = await insertAccount(A2, famA, { name: "Thẻ riêng vợ", account_type: "BANK", location: "MB", visibility: "PRIVATE" });
  receivable = await insertAccount(A1, famA, { name: "Anh Nam nợ", account_type: "RECEIVABLE", location: "Anh Nam", debtor_name: "Anh Nam" });

  const cats = await asUser(pool, A1, async (c) =>
    (await c.query("select id, name from public.categories where family_id = $1", [famA])).rows);
  catDiCho = cats.find((r) => r.name === "Đi chợ")!.id;
  catDien = cats.find((r) => r.name === "Điện")!.id;
});

afterAll(async () => {
  if (pool) await dropTestDatabase(pool);
});

describe("Dữ liệu mặc định khi tạo gia đình", () => {
  it("DB-05: seed 33 danh mục chi + 10 danh mục thu, Lọ mặc định tổng 100%", async () => {
    const r = await asUser(pool, A1, async (c) =>
      (await c.query(
        "select kind, count(*)::int n from public.categories where family_id=$1 group by kind order by kind", [famA])).rows);
    expect(r).toEqual([{ kind: "EXPENSE", n: 33 }, { kind: "INCOME", n: 10 }]);
    const j = await asUser(pool, A1, async (c) =>
      (await c.query("select nec_pct+ffa_pct+ltss_pct+edu_pct+play_pct+give_pct as total, nec_pct from public.jars_config where family_id=$1", [famA])).rows[0]);
    expect(Number(j.total)).toBe(100);
    expect(Number(j.nec_pct)).toBe(55);
  });

  it("A1 là ADMIN, A2 là MEMBER", async () => {
    const r = await asUser(pool, A1, async (c) =>
      (await c.query("select display_name, role from public.family_members where family_id=$1 order by role", [famA])).rows);
    expect(r).toEqual([{ display_name: "Toàn", role: "ADMIN" }, { display_name: "Vợ", role: "MEMBER" }]);
  });
});

describe("RLS — cách ly gia đình & quyền riêng tư", () => {
  it("RLS-01: B1 không đọc được bất kỳ dữ liệu nào của nhà A", async () => {
    await asUser(pool, B1, async (c) => {
      for (const t of ["families", "family_members", "accounts", "categories", "jars_config", "v_transactions", "v_account_balances", "audit_log"]) {
        const col = t === "families" ? "id" : "family_id";
        const r = await c.query(`select count(*)::int n from public.${t} where ${col} = $1`, [famA]);
        expect(r.rows[0].n, t).toBe(0);
      }
    });
    // và ngược lại: A1 (ADMIN nhà A) cũng không thấy nhà B
    const n = await asUser(pool, A1, async (c) =>
      (await c.query("select count(*)::int n from public.categories where family_id = $1", [famB])).rows[0].n);
    expect(n).toBe(0);
  });

  it("RLS-01b: B1 không ghi được Account vào nhà A", async () => {
    await expect(insertAccount(B1, famA, { name: "Hack", account_type: "CASH", location: "x" }))
      .rejects.toThrow(/row-level security/);
  });

  it("RLS-02: A2 không thấy Account PRIVATE của A1 (kể cả ADMIN không thấy của A2)", async () => {
    const seenByA2 = await asUser(pool, A2, async (c) =>
      (await c.query("select id from public.accounts where family_id=$1", [famA])).rows.map((r) => r.id));
    expect(seenByA2).toContain(vcbShared);
    expect(seenByA2).toContain(a2Private);
    expect(seenByA2).not.toContain(a1Private);

    const seenByA1 = await asUser(pool, A1, async (c) =>
      (await c.query("select account_id from public.v_account_balances where family_id=$1", [famA])).rows.map((r) => r.account_id));
    expect(seenByA1).toContain(a1Private);
    expect(seenByA1).not.toContain(a2Private);
  });

  it("RLS-03 (một phần): số dư tổng hợp của A2 không chứa tiền trong TK riêng của A1", async () => {
    await asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "ADJUSTMENT", amount: 77_000_000, to: a1Private }));
    const total = await asUser(pool, A2, async (c) =>
      Number((await c.query("select coalesce(sum(balance),0) s from public.v_account_balances where family_id=$1", [famA])).rows[0].s));
    expect(total).toBe(0);
  });

  it("RLS-03b: A2 gọi RPC account_ledger_balance cho TK riêng của A1 → không lấy được số", async () => {
    const v = await asUser(pool, A2, async (c) =>
      (await c.query("select public.account_ledger_balance($1) v", [a1Private])).rows[0].v);
    expect(v).toBeNull();
  });

  it("RLS-04: A2 (MEMBER) không sửa được cấu hình Lọ; A1 (ADMIN) sửa được", async () => {
    const n = await asUser(pool, A2, async (c) =>
      (await c.query("update public.jars_config set nec_pct=50, play_pct=15 where family_id=$1", [famA])).rowCount);
    expect(n).toBe(0);
    const m = await asUser(pool, A1, async (c) =>
      (await c.query("update public.jars_config set nec_pct=50, play_pct=15 where family_id=$1", [famA])).rowCount, { rollback: true });
    expect(m).toBe(1);
  });

  it("RLS-05: A2 không tạo được mã mời và không mở lại được sổ đã chốt", async () => {
    await expect(asUser(pool, A2, (c) => c.query("select public.create_invite($1)", [famA])))
      .rejects.toThrow(/ONLY_ADMIN/);
    await asUser(pool, A1, (c) => c.query(
      "insert into public.month_closings(family_id, month, scope, status, closed_by, closed_at) values ($1,'2026-11-01','SHARED','CLOSED',$2,now())",
      [famA, A1]));
    const n = await asUser(pool, A2, async (c) =>
      (await c.query("update public.month_closings set status='REOPENED' where family_id=$1", [famA])).rowCount);
    expect(n).toBe(0);
    const m = await asUser(pool, A1, async (c) =>
      (await c.query("update public.month_closings set status='REOPENED' where family_id=$1", [famA])).rowCount, { rollback: true });
    expect(m).toBe(1);
  });

  it("RLS-06: A1 chuyển Riêng → Chung; A2 thấy giao dịch nhưng phía TK riêng bị che", async () => {
    const txId = await asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "TRANSFER", amount: 15_000_000, from: a1Private, to: vcbShared }));
    const row = await asUser(pool, A2, async (c) =>
      (await c.query("select * from public.v_transactions where id=$1", [txId])).rows[0]);
    expect(row.to_account_id).toBe(vcbShared);
    expect(row.from_account_id).toBeNull();
    expect(row.from_private_owner_name).toBe("Toàn");
    expect(Number(row.amount)).toBe(15_000_000);
  });

  it("RLS-11: chi 'Cả nhà' trả bằng thẻ riêng của vợ — chồng thấy số tiền, danh mục, người chi; không thấy TK", async () => {
    const txId = await asUser(pool, A2, (c) => insertTx(c, A2, famA, {
      type: "EXPENSE", amount: 1_000_000, from: a2Private, familyExpense: true,
      lines: [{ category: catDien, amount: 1_000_000 }] }));
    await asUser(pool, A1, async (c) => {
      const row = (await c.query("select * from public.v_transactions where id=$1", [txId])).rows[0];
      expect(row.from_account_id).toBeNull();
      expect(row.from_private_owner_name).toBe("Vợ");
      expect(row.created_by).toBe(A2);
      const lines = (await c.query("select category_id, amount from public.transaction_lines where transaction_id=$1", [txId])).rows;
      expect(lines).toEqual([{ category_id: catDien, amount: "1000000" }]);
      const acc = (await c.query("select count(*)::int n from public.accounts where id=$1", [a2Private])).rows[0].n;
      expect(acc).toBe(0);
    });
  });

  it("RLS-12: A2 không ghi được giao dịch từ TK riêng của A1", async () => {
    await expect(asUser(pool, A2, (c) => insertTx(c, A2, famA, {
      type: "EXPENSE", amount: 100_000, from: a1Private, lines: [{ category: catDiCho, amount: 100_000 }] })))
      .rejects.toThrow(/row-level security/);
  });

  it("RLS-13: client không đọc trực tiếp cột tài khoản trên bảng transactions gốc", async () => {
    await expect(asUser(pool, A1, (c) => c.query("select from_account_id from public.transactions")))
      .rejects.toThrow(/permission denied/);
  });

  it("RLS-08: client không xóa cứng được giao dịch", async () => {
    await expect(asUser(pool, A1, (c) => c.query("delete from public.transactions where family_id=$1", [famA])))
      .rejects.toThrow(/permission denied/);
  });

  it("RLS-09: nhập sai mã mời 5 lần trong 15 phút → lần 6 bị khóa, kể cả mã đúng", async () => {
    const results: string[] = [];
    for (let i = 0; i < 5; i++) {
      results.push(await asUser(pool, B1, async (c) =>
        (await c.query("select public.join_family('ZZZZZZ', 'B') r")).rows[0].r));
    }
    expect(results).toEqual(Array(5).fill("INVALID"));
    const code = await asUser(pool, A1, async (c) =>
      (await c.query("select public.create_invite($1) code", [famA])).rows[0].code);
    const r = await asUser(pool, B1, async (c) =>
      (await c.query("select public.join_family($1, 'B') r", [code])).rows[0].r);
    expect(r).toBe("LOCKED");
  });

  it("RLS-10: client không ghi trực tiếp vào audit_log", async () => {
    await expect(asUser(pool, A1, (c) => c.query(
      "insert into public.audit_log(table_name, action) values ('x','INSERT')")))
      .rejects.toThrow(/permission denied/);
  });

  it("RLS-14: người chưa đăng nhập (anon) không đọc được gì", async () => {
    await expect(asUser(pool, null, (c) => c.query("select * from public.accounts"), { role: "anon" }))
      .rejects.toThrow(/permission denied/);
  });

  it("Audit: dòng liên quan TK riêng của A1 không hiện trong nhật ký của A2", async () => {
    const n = await asUser(pool, A2, async (c) =>
      (await c.query("select count(*)::int n from public.audit_log where private_owner_user_id = $1", [A1])).rows[0].n);
    expect(n).toBe(0);
    const m = await asUser(pool, A1, async (c) =>
      (await c.query("select count(*)::int n from public.audit_log where private_owner_user_id = $1", [A1])).rows[0].n);
    expect(m).toBeGreaterThan(0);
  });
});

describe("Toàn vẹn dữ liệu (ràng buộc trong database)", () => {
  it("DB-01: tổng dòng tách hóa đơn lệch 1 đồng → từ chối", async () => {
    await expect(asUser(pool, A1, (c) => insertTx(c, A1, famA, {
      type: "EXPENSE", amount: 1_000_000, from: vcbShared,
      lines: [{ category: catDiCho, amount: 700_000 }, { category: catDien, amount: 299_999 }] })))
      .rejects.toThrow(/TX_LINES_SUM_MISMATCH/);
  });

  it("TX-17: tách hóa đơn đúng tổng → được lưu", async () => {
    const id = await asUser(pool, A1, (c) => insertTx(c, A1, famA, {
      type: "EXPENSE", amount: 1_000_000, from: vcbShared,
      lines: [{ category: catDiCho, amount: 700_000 }, { category: catDien, amount: 300_000 }] }), { rollback: true });
    expect(id).toBeTruthy();
  });

  it("DB-02 / TX-18: gửi lại cùng client_id → chỉ 1 bản ghi", async () => {
    const clientId = randomUUID();
    const count = await asUser(pool, A1, async (c) => {
      for (let i = 0; i < 2; i++) {
        await c.query(
          `insert into public.transactions(family_id, client_id, tx_type, occurred_on, amount, to_account_id, adjustment_reason, created_by)
           values ($1,$2,'ADJUSTMENT','2026-12-09',1000,$3,'OTHER',$4) on conflict (family_id, client_id) do nothing`,
          [famA, clientId, vcbShared, A1]);
      }
      return (await c.query("select count(*)::int n from public.transactions where client_id=$1", [clientId])).rows[0].n;
    }, { rollback: true });
    expect(count).toBe(1);
  });

  it("DB-03: thẻ tín dụng thiếu hạn mức/ngày sao kê → từ chối", async () => {
    await expect(insertAccount(A1, famA, { name: "Thẻ", account_type: "CREDIT_CARD", location: "Ví" }))
      .rejects.toThrow(/accounts_credit_card_ck/);
  });

  it("DB-04 / EAR-01: VCB 50tr, dành riêng 10tr → số dư 50tr, khả dụng 40tr; vượt số dư → từ chối", async () => {
    const vcb2 = await insertAccount(A1, famA, { name: "VCB 2", account_type: "BANK", location: "VCB" });
    await asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "ADJUSTMENT", amount: 50_000_000, to: vcb2 }));
    const goal = await asUser(pool, A1, async (c) => (await c.query(
      `insert into public.savings_goals(family_id, name, target, starts_on, due_on, hold_method, owner_user_id, created_by)
       values ($1,'Quỹ Tết',20000000,'2026-01-01','2027-01-31','EARMARK',$2,$2) returning id`, [famA, A1])).rows[0].id);
    await asUser(pool, A1, (c) => c.query(
      "insert into public.goal_earmarks(family_id, goal_id, account_id, amount, occurred_on, created_by) values ($1,$2,$3,10000000,'2026-12-09',$4)",
      [famA, goal, vcb2, A1]));
    const bal = await asUser(pool, A1, async (c) =>
      (await c.query("select balance, available from public.v_account_balances where account_id=$1", [vcb2])).rows[0]);
    expect(Number(bal.balance)).toBe(50_000_000);
    expect(Number(bal.available)).toBe(40_000_000);
    await expect(asUser(pool, A1, (c) => c.query(
      "insert into public.goal_earmarks(family_id, goal_id, account_id, amount, occurred_on, created_by) values ($1,$2,$3,45000000,'2026-12-09',$4)",
      [famA, goal, vcb2, A1]))).rejects.toThrow(/EARMARK_EXCEEDS_BALANCE/);
  });

  it("DB-06: xóa mềm giao dịch → số dư hoàn lại, có audit DELETE", async () => {
    const acc = await insertAccount(A1, famA, { name: "Ví tiền mặt", account_type: "CASH", location: "Ví" });
    const id = await asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "ADJUSTMENT", amount: 500_000, to: acc }));
    await asUser(pool, A1, (c) => c.query("update public.transactions set deleted_at=now() where id=$1", [id]));
    await asUser(pool, A1, async (c) => {
      const bal = (await c.query("select balance from public.v_account_balances where account_id=$1", [acc])).rows[0];
      expect(Number(bal.balance)).toBe(0);
      const audit = (await c.query("select action from public.audit_log where row_id=$1 order by id", [id])).rows.map((r) => r.action);
      expect(audit).toEqual(["INSERT", "DELETE"]);
    });
  });

  it("DB-07: gia đình luôn còn ≥ 1 ADMIN", async () => {
    await expect(asUser(pool, A1, (c) => c.query(
      "update public.family_members set role='MEMBER' where family_id=$1 and user_id=$2", [famA, A1])))
      .rejects.toThrow(/FAMILY_NEEDS_ADMIN/);
  });

  it("DB-07b: MEMBER không tự nâng mình lên ADMIN", async () => {
    await expect(asUser(pool, A2, (c) => c.query(
      "update public.family_members set role='ADMIN' where family_id=$1 and user_id=$2", [famA, A2])))
      .rejects.toThrow(/ONLY_ADMIN_CAN_CHANGE_ROLE/);
  });

  it("DB-08: Chi hộ (REIMBURSEMENT) bắt buộc vào Account Phải thu", async () => {
    await expect(asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "REIMBURSEMENT", amount: 500_000, from: vcbShared, to: a1Private })))
      .rejects.toThrow(/TX_REIMBURSEMENT_NEEDS_RECEIVABLE/);
    const id = await asUser(pool, A1, (c) => insertTx(c, A1, famA, { type: "REIMBURSEMENT", amount: 500_000, from: vcbShared, to: receivable }), { rollback: true });
    expect(id).toBeTruthy();
  });

  it("DB-09: số tiền gửi từ API dạng số lẻ (1000.5) bị từ chối, không tự làm tròn", async () => {
    // PostgREST/Supabase gửi giá trị dạng tham số văn bản → mô phỏng bằng tham số $5
    await expect(asUser(pool, A1, (c) => c.query(
      `insert into public.transactions(family_id, client_id, tx_type, occurred_on, amount, to_account_id, adjustment_reason, created_by)
       values ($1,$2,'ADJUSTMENT','2026-12-09',$5,$3,'OTHER',$4)`, [famA, randomUUID(), vcbShared, A1, "1000.5"])))
      .rejects.toThrow(/invalid input syntax for type bigint/);
  });

  it("Không có cột float trong toàn bộ schema", async () => {
    const r = await pool.query(
      "select table_name, column_name from information_schema.columns where table_schema='public' and data_type in ('real','double precision')");
    expect(r.rows).toEqual([]);
  });

  it("RLS bật trên mọi bảng", async () => {
    const r = await pool.query(
      "select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity");
    expect(r.rows).toEqual([]);
  });
});
