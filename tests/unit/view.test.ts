import { describe, expect, it } from "vitest";
import { buildView, balancesAsOf, lastDayOfMonthBefore, type ViewAccount, type ViewInput } from "@/lib/core/view";
import type { LedgerTx } from "@/lib/core/ledger";

const accs: ViewAccount[] = [
  { id: "fund", type: "BANK", scope: "SHARED", ownerId: "u1", name: "Quỹ chung", place: "VCB" },
  { id: "mine", type: "BANK", scope: "PRIVATE", ownerId: "u1", name: "Của chồng", place: "TCB" },
  { id: "hidden:Vợ", type: "BANK", scope: "PRIVATE", ownerId: "other:Vợ", name: "TK riêng", place: "", hidden: true },
];
const tx = (o: Partial<LedgerTx> & { id: string }): LedgerTx => ({ type: "EXPENSE", occurredOn: "2026-12-05", amount: 100_000, ...o });
const base = (txs: LedgerTx[], mode: "FAMILY" | "MINE"): ViewInput => ({
  today: "2026-12-09", mode, viewerId: "u1", accounts: accs,
  balances: { money: { fund: 10_000_000, mine: 3_000_000 }, quantity: {} }, txs, valuations: {}, bills: [], goals: [], events: [], loans: [], extraUpcoming: [],
  budgetStartDay: 1, plannedIncome: 20_000_000, monthsOfData: 3,
});

describe("buildView (VIEW-01..)", () => {
  it("VIEW-01: TK giữ chỗ ẩn không hiện trong danh sách và không vào tài sản ròng", () => {
    const v = buildView(base([], "FAMILY"));
    expect(v.visible.map((a) => a.id)).toEqual(["fund"]);
    expect(v.nw.net).toBe(10_000_000);
    const m = buildView(base([], "MINE"));
    expect(m.visible.map((a) => a.id)).toEqual(["fund", "mine"]);
    expect(m.nw.net).toBe(13_000_000);
  });
  it("VIEW-02: chi từ TK riêng của vợ nhưng cho cả nhà vẫn tính vào chi cả nhà, không vào 'Của tôi'", () => {
    const t = [tx({ id: "a", fromAccountId: "hidden:Vợ", isFamilyExpense: true, categoryKey: "c1", amount: 400_000 })];
    expect(buildView(base(t, "FAMILY")).flow.expense).toBe(400_000);
    expect(buildView(base(t, "MINE")).flow.expense).toBe(0);
  });
  it("VIEW-03: số dư cuối tháng trước = số dư hiện tại gỡ giao dịch phát sinh sau đó", () => {
    expect(lastDayOfMonthBefore("2026-12-09")).toBe("2026-11-30");
    const b = balancesAsOf({ money: { fund: 900_000 }, quantity: {} }, [tx({ id: "x", fromAccountId: "fund", amount: 100_000 })], "2026-11-30", new Set(["fund"]));
    expect(b.money.fund).toBe(1_000_000);
  });
  it("VIEW-04: số dư đầu kỳ (OPENING) không hiện ở danh sách gần đây", () => {
    const t = [tx({ id: "o", type: "ADJUSTMENT", categoryKey: "OPENING", toAccountId: "fund", amount: 5_000_000 }), tx({ id: "e", fromAccountId: "fund" })];
    expect(buildView(base(t, "FAMILY")).recent.map((r) => r.id)).toEqual(["e"]);
  });
  it("VIEW-05: giao dịch đã xóa mềm không được tính", () => {
    const t = [tx({ id: "d", fromAccountId: "fund", deletedAt: "2026-12-06T00:00:00Z" })];
    expect(buildView(base(t, "FAMILY")).flow.expense).toBe(0);
  });
  it("VIEW-06: chuỗi năm có 12 tháng", () => {
    expect(buildView(base([], "FAMILY")).year).toHaveLength(12);
  });
});
