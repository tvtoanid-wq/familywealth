import { describe, expect, it } from "vitest";
import { buildGroupReport } from "@/lib/core/group-report";
import { groupOfCategoryName, CATEGORY_GROUPS } from "@/lib/core/category-groups";
import type { LedgerAccount, LedgerTx } from "@/lib/core/ledger";

const accs: LedgerAccount[] = [
  { id: "fund", type: "BANK", scope: "SHARED", ownerId: "toan" },
  { id: "mine", type: "BANK", scope: "PRIVATE", ownerId: "toan" },
  { id: "hid", type: "BANK", scope: "PRIVATE", ownerId: "other:My" },
];
const tx = (o: Partial<LedgerTx> & { id: string }): LedgerTx => ({ type: "EXPENSE", occurredOn: "2026-12-05", amount: 100_000, fromAccountId: "fund", categoryKey: "c1", paidById: "toan", ...o });
const run = (txs: LedgerTx[], mode: "FAMILY" | "MINE" = "FAMILY", budgets: Record<string, number> = {}) =>
  buildGroupReport({ accounts: accs, txs, from: "2026-12-01", to: "2026-12-31", mode, viewerId: "toan", groupOfCategory: { c1: "an-uong", c2: "hoc-phi" }, budgets });
const row = (r: ReturnType<typeof run>, k: string) => r.rows.find((x) => x.key === k)!;

describe("nhóm danh mục (GRP-*)", () => {
  it("GRP-01: 10 nhóm, tên mặc định ánh xạ đúng, danh mục lạ → Chi phí khác", () => {
    expect(CATEGORY_GROUPS).toHaveLength(10);
    expect(groupOfCategoryName("Đi chợ")).toBe("an-uong");
    expect(groupOfCategoryName("điện")).toBe("nha-cua");
    expect(groupOfCategoryName("Nuôi mèo")).toBe("khac");
  });
});
describe("báo cáo chi theo nhóm (RPT-*)", () => {
  it("RPT-01: tách Toàn chi / My chi, tổng, còn lại theo ngân sách", () => {
    const r = run([tx({ id: "a" }), tx({ id: "b", amount: 50_000, paidById: "my" })], "FAMILY", { "an-uong": 1_000_000 });
    expect(row(r, "an-uong")).toMatchObject({ byPerson: { toan: 100_000, my: 50_000 }, total: 150_000, budget: 1_000_000, remaining: 850_000 });
    expect(row(r, "hoc-phi").remaining).toBeNull();
    expect(r.totals.spent).toBe(150_000);
  });
  it("RPT-02: vượt ngân sách → còn lại âm", () => {
    expect(row(run([tx({ id: "a", amount: 700_000 })], "FAMILY", { "an-uong": 500_000 }), "an-uong").remaining).toBe(-200_000);
  });
  it("RPT-03: chi từ TK riêng chỉ tính khi đánh dấu cho cả nhà; chế độ Của tôi chỉ TK riêng của mình", () => {
    const t = [tx({ id: "p", fromAccountId: "mine" }), tx({ id: "q", fromAccountId: "mine", isFamilyExpense: true }), tx({ id: "o", fromAccountId: "hid", isFamilyExpense: true, paidById: "my" })];
    expect(run(t, "FAMILY").totals.spent).toBe(200_000);
    expect(run(t, "MINE").totals.spent).toBe(200_000);
    expect(run([tx({ id: "z", fromAccountId: "hid", isFamilyExpense: true })], "MINE").totals.spent).toBe(0);
  });
  it("RPT-04: hóa đơn tách nhiều danh mục chia vào đúng nhóm; ngoài kỳ & đã xóa bị bỏ", () => {
    const t = [tx({ id: "s", amount: 300_000, splits: [{ categoryKey: "c1", amount: 100_000 }, { categoryKey: "c2", amount: 200_000 }] }),
      tx({ id: "old", occurredOn: "2026-11-30" }), tx({ id: "del", deletedAt: "2026-12-06T00:00:00Z" })];
    const r = run(t);
    expect(row(r, "an-uong").total).toBe(100_000); expect(row(r, "hoc-phi").total).toBe(200_000);
  });
  it("RPT-05: thiếu người chi → dùng người nhập", () => {
    expect(row(run([tx({ id: "m", paidById: null, memberId: "my" })]), "an-uong").byPerson).toEqual({ my: 100_000 });
  });
});
