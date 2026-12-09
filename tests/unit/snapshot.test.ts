import { describe, expect, it } from "vitest";
import { buildClosingSnapshot } from "@/lib/core/snapshot";
import type { LedgerAccount, LedgerTx } from "@/lib/core/ledger";

const accounts: LedgerAccount[] = [
  { id: "fund", type: "BANK", scope: "SHARED", ownerId: "a" },
  { id: "mine", type: "BANK", scope: "PRIVATE", ownerId: "a" },
  { id: "card", type: "CREDIT_CARD", scope: "SHARED", ownerId: "a" },
];
const tx = (o: Partial<LedgerTx> & { id: string }): LedgerTx => ({ type: "EXPENSE", occurredOn: "2026-11-10", amount: 100_000, categoryKey: "c", ...o });
// số dư hiện tại: quỹ 9.000.000 (đã trừ 1tr chi tháng 11 và 500k chi tháng 12), thẻ nợ 300.000
const now = { money: { fund: 8_500_000, mine: 2_000_000, card: -300_000 }, quantity: {} };
const txs = [tx({ id: "1", fromAccountId: "fund", amount: 1_000_000 }), tx({ id: "2", fromAccountId: "fund", occurredOn: "2026-12-03", amount: 500_000 }),
  tx({ id: "3", type: "INCOME", toAccountId: "fund", amount: 4_000_000, occurredOn: "2026-11-05" }), tx({ id: "4", fromAccountId: "mine", amount: 50_000 })];
const snap = (scope: "SHARED" | "PRIVATE") => buildClosingSnapshot({ month: "2026-11", scope, viewerId: "a", today: "2026-12-09", accounts, balancesNow: now, txs, valuations: {} });

describe("snapshot chốt sổ (SNAP-*)", () => {
  it("SNAP-01: số dư cuối tháng = hiện tại gỡ giao dịch sau cuối tháng; có nợ thẻ", () => {
    const s = snap("SHARED");
    expect(s.total_assets).toBe(9_000_000);       // 8.5tr + 0,5tr chi tháng 12 được gỡ
    expect(s.total_liabilities).toBe(300_000);
    expect(s.net_worth).toBe(8_700_000);
  });
  it("SNAP-02: thu/chi của chính tháng đó (Chung)", () => {
    const s = snap("SHARED");
    expect([s.income, s.expense]).toEqual([4_000_000, 1_000_000]);
  });
  it("SNAP-03: phần Riêng chỉ gồm TK riêng của mình, không lẫn quỹ chung", () => {
    const s = snap("PRIVATE");
    expect(s.total_assets).toBe(2_000_000);
    expect(s.expense).toBe(50_000);
  });
});

import { nextMonthToClose } from "@/lib/core/closing";
describe("tháng cần chốt (CLOSE-NEXT-*)", () => {
  it("lấy tháng đã kết thúc sớm nhất chưa chốt, bỏ qua tháng đang chạy", () => {
    expect(nextMonthToClose("2026-12-09", new Set(["2026-09"]), "2026-09")).toBe("2026-10");
    expect(nextMonthToClose("2026-12-09", new Set(["2026-09", "2026-10", "2026-11"]), "2026-09")).toBeNull();
    expect(nextMonthToClose("2026-01-05", new Set(), "2025-11")).toBe("2025-11");
    expect(nextMonthToClose("2026-12-09", new Set(), "2026-12")).toBeNull();
  });
});
