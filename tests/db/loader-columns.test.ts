import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { asUser, createTestDatabase, createUser, dropTestDatabase } from "./helpers";

/** Bảo đảm mọi cột mà bộ nạp dữ liệu (src/lib/data/load-view.ts) chọn đều tồn tại — lỗi cột sẽ làm màn hình trống. */
let pool: Pool; let u: string; let fam: string;
beforeAll(async () => {
  pool = await createTestDatabase(); u = await createUser(pool, "loader@example.test");
  fam = (await asUser(pool, u, async (c) => (await c.query("select public.create_family('Nhà', 'Toàn') as id")).rows[0].id as string));
});
afterAll(async () => { if (pool) await dropTestDatabase(pool); });

const QUERIES: Record<string, string> = {
  families: "select budget_start_day from public.families where id = $1",
  v_account_balances: "select account_id,name,account_type,visibility,owner_user_id,balance,quantity from public.v_account_balances where family_id = $1",
  accounts: "select id,location,loan_principal,interest_rate,term_months,opened_on,repay_method,archived from public.accounts where family_id = $1",
  v_transactions: "select * from public.v_transactions where family_id = $1",
  categories: "select id,name,kind,jar_code,system_key from public.categories where family_id = $1",
  savings_goals: "select id,name,target,starts_on,due_on,hold_method,account_id from public.savings_goals where family_id = $1",
  goal_earmarks: "select goal_id,amount from public.goal_earmarks where family_id = $1",
  events: "select id,name,budget,starts_on,ends_on from public.events where family_id = $1",
  recurring_rules: "select id,kind,name,amount,next_due_on from public.recurring_rules where family_id = $1",
  asset_valuations: "select account_id,estimated_value,valued_on from public.asset_valuations where family_id = $1",
  loan_schedules: "select loan_account_id,status from public.loan_schedules where family_id = $1",
  jars_config: "select * from public.jars_config where family_id = $1",
  quick_add_memory: "select keyword,category_id,account_id,user_id from public.quick_add_memory where family_id = $1",
  transaction_lines: "select transaction_id,category_id,amount from public.transaction_lines where family_id = $1",
};
describe("bộ nạp dữ liệu: cột tồn tại", () => {
  for (const [name, sql] of Object.entries(QUERIES)) {
    it(name, async () => {
      const rows = await asUser(pool, u, async (c) => (await c.query(sql, [fam])).rows);
      expect(Array.isArray(rows)).toBe(true);
    });
  }
  it("danh mục mặc định được tạo cho gia đình mới", async () => {
    const rows = await asUser(pool, u, async (c) => (await c.query(QUERIES.categories, [fam])).rows);
    expect(rows.length).toBeGreaterThan(10);
  });
});
