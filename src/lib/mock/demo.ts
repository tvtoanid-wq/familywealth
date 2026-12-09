/**
 * DỮ LIỆU GIẢ cho Phase 4a — chỉ để Anh Toàn duyệt giao diện. Không đọc/ghi CSDL.
 * Mọi con số hiển thị đều tính bằng chính logic lõi của Phase 3 (không gõ tay), nên màn hình phản ánh đúng công thức.
 */
import { computeBalances, computeNetWorth, liquidBalance, summarizeFlow, visibleAccounts, type LedgerAccount, type LedgerTx, type ViewMode } from "@/lib/core/ledger";
import { buildBudgetView } from "@/lib/core/budget-view";
import { holdingValue } from "@/lib/core/valuation";
import { computeHealth } from "@/lib/core/health";
import { buildMonthClosing } from "@/lib/core/closing";
import { calendarMonth } from "@/lib/core/periods";
import { goalStatus, monthlyNeed, monthsLeft } from "@/lib/core/goals";
import { buildLoanSchedule, nextInstallment } from "@/lib/core/loans";
import { addDays } from "@/lib/core/ymd";
import { DEFAULT_CATEGORIES } from "@/lib/core/quickadd/keywords";
import type { QuickAddAccount } from "@/lib/core/quickadd/parser";

export const DEMO_TODAY = "2026-12-09";
export const DEMO_ME = "toan";
export const DEMO_SPOUSE = "vo";

export interface DemoAccount extends LedgerAccount { name: string; place: string; aliases?: string[] }

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { id: "cash", name: "Ví tiền mặt", place: "Ở nhà", type: "CASH", scope: "SHARED", aliases: ["tien mat"] },
  { id: "fund", name: "Quỹ chung (Vietcombank)", place: "Vietcombank", type: "BANK", scope: "SHARED", aliases: ["quy chung", "vcb"] },
  { id: "momo", name: "MoMo", place: "Điện thoại", type: "EWALLET", scope: "SHARED", aliases: ["momo"] },
  { id: "h-bank", name: "VCB lương của Toàn", place: "Vietcombank", type: "BANK", scope: "PRIVATE", ownerId: DEMO_ME, aliases: ["vcb luong"] },
  { id: "w-card", name: "Thẻ tín dụng của vợ", place: "Techcombank", type: "CREDIT_CARD", scope: "PRIVATE", ownerId: DEMO_SPOUSE, aliases: ["the tin dung", "the"] },
  { id: "sav", name: "Sổ tiết kiệm 12 tháng", place: "Techcombank · 5,5%/năm · đáo hạn 20/03/2027", type: "SAVINGS_DEPOSIT", scope: "SHARED" },
  { id: "gold", name: "Vàng nhẫn 9999", place: "Tiệm vàng · 3 chỉ", type: "GOLD", scope: "SHARED" },
  { id: "recv", name: "Phải thu: anh Nam", place: "Ứng hộ tiền sửa xe", type: "RECEIVABLE", scope: "SHARED" },
  { id: "loan", name: "Vay mua xe", place: "VPBank · trả đều 36 tháng", type: "LOAN", scope: "SHARED" },
];

const A = (id: string, to: string, amount: number, on = "2026-10-01"): LedgerTx => ({ id, type: "ADJUSTMENT", occurredOn: on, amount, toAccountId: to });
const I = (id: string, on: string, amount: number, to: string, cat: string, who = DEMO_ME, extra: Partial<LedgerTx> = {}): LedgerTx =>
  ({ id, type: "INCOME", occurredOn: on, amount, toAccountId: to, categoryKey: cat, memberId: who, ...extra });
const E = (id: string, on: string, amount: number, from: string, cat: string, who = DEMO_ME, extra: Partial<LedgerTx> = {}): LedgerTx =>
  ({ id, type: "EXPENSE", occurredOn: on, amount, fromAccountId: from, categoryKey: cat, memberId: who, ...extra });

export const DEMO_TXS: LedgerTx[] = [
  A("o1", "cash", 2_000_000), A("o2", "fund", 30_000_000), A("o3", "momo", 800_000), A("o4", "h-bank", 6_000_000),
  A("o5", "sav", 100_000_000), A("o6", "gold", 24_000_000), { id: "o7", type: "ADJUSTMENT", occurredOn: "2026-10-01", amount: 90_000_000, fromAccountId: "loan" },
  { ...A("o8", "recv", 1_000_000), type: "REIMBURSEMENT", fromAccountId: "cash" } as LedgerTx,
  // Tháng 11
  I("n1", "2026-11-05", 25_000_000, "h-bank", "luong"),
  { id: "n2", type: "TRANSFER", occurredOn: "2026-11-06", amount: 15_000_000, fromAccountId: "h-bank", toAccountId: "fund", memberId: DEMO_ME },
  I("n3", "2026-11-10", 12_000_000, "fund", "luong", DEMO_SPOUSE),
  E("n4", "2026-11-12", 7_800_000, "fund", "cho"), E("n5", "2026-11-15", 850_000, "fund", "dien"),
  E("n6", "2026-11-20", 3_000_000, "fund", "hoc-phi", DEMO_SPOUSE), E("n7", "2026-11-22", 1_900_000, "fund", "an-ngoai"),
  E("n8", "2026-11-28", 2_300_000, "w-card", "quan-ao", DEMO_SPOUSE),
  // Tháng 12 (đến 09/12)
  I("d1", "2026-12-05", 25_000_000, "h-bank", "luong"),
  { id: "d2", type: "TRANSFER", occurredOn: "2026-12-06", amount: 15_000_000, fromAccountId: "h-bank", toAccountId: "fund", memberId: DEMO_ME },
  I("d3", "2026-12-08", 12_000_000, "fund", "luong", DEMO_SPOUSE),
  E("d4", "2026-12-02", 260_000, "cash", "cho"), E("d5", "2026-12-03", 4_800_000, "fund", "cho"),
  E("d6", "2026-12-04", 3_000_000, "w-card", "dien", DEMO_SPOUSE, { isFamilyExpense: true }),
  { id: "d7", type: "TRANSFER", occurredOn: "2026-12-05", amount: 2_500_000, fromAccountId: "fund", toAccountId: "loan", memberId: DEMO_ME },
  E("d8", "2026-12-05", 700_000, "fund", "lai-vay"),
  E("d9", "2026-12-07", 520_000, "momo", "an-ngoai", DEMO_SPOUSE), E("d10", "2026-12-08", 1_600_000, "fund", "xang"),
  E("d11", "2026-12-08", 1_200_000, "fund", "qua", DEMO_ME, { eventId: "tet" }),
  E("d12", "2026-12-09", 95_000, "cash", "an-ngoai"), E("d13", "2026-12-09", 640_000, "fund", "gas"),
  { id: "d14", type: "REFUND", occurredOn: "2026-12-09", amount: 200_000, toAccountId: "w-card", categoryKey: "quan-ao", memberId: DEMO_SPOUSE },
];

export const DEMO_GOLD_PRICE_PER_CHI = 8_600_000;

export const DEMO_GOALS = [
  { id: "g1", name: "Quỹ Tết 2027", target: 30_000_000, current: 21_000_000, startOn: "2026-06-01", deadline: "2027-01-20", via: "Dành riêng trên Quỹ chung" },
  { id: "g2", name: "Du lịch hè 2027", target: 40_000_000, current: 10_000_000, startOn: "2026-10-01", deadline: "2027-06-30", via: "Tài khoản riêng cho mục tiêu" },
  { id: "g3", name: "Quỹ khẩn cấp 6 tháng", target: 90_000_000, current: 90_000_000, startOn: "2026-01-01", deadline: "2026-12-31", via: "Sổ tiết kiệm" },
];

export const DEMO_EVENT = { id: "tet", name: "Tết Đinh Mùi 2027", budget: 30_000_000, saved: 21_000_000, from: "2027-01-15", to: "2027-02-20" };

export const DEMO_BILLS = [
  { id: "b1", name: "Tiền điện", dueOn: "2026-12-15", amount: 850_000, paid: false },
  { id: "b2", name: "Internet", dueOn: "2026-12-20", amount: 280_000, paid: false },
  { id: "b3", name: "Học phí con", dueOn: "2026-12-25", amount: 3_000_000, paid: false },
  { id: "b4", name: "Bảo hiểm nhân thọ", dueOn: "2026-12-05", amount: 1_500_000, paid: true },
];

export const DEMO_UPCOMING = [
  { label: "Thanh toán thẻ tín dụng", dueOn: "2026-12-12", amount: 3_100_000 },
  { label: "Trả nợ vay mua xe (kỳ 13)", dueOn: "2026-12-13", amount: 3_200_000 },
  { label: "Tiền điện", dueOn: "2026-12-15", amount: 850_000 },
];

export const DEMO_LOAN = buildLoanSchedule({ principal: 90_000_000, annualRatePct: 9.5, months: 36, method: "ANNUITY", startOn: "2025-11-13" });

/** Số liệu 6 tháng, tháng 7–10 là số giả cố định (chưa có giao dịch thật trong bản mẫu). */
export const DEMO_MONTHLY = [
  { m: "T7", thu: 36_000_000, chi: 27_500_000, ts: 62_000_000 },
  { m: "T8", thu: 37_000_000, chi: 26_000_000, ts: 66_000_000 },
  { m: "T9", thu: 37_000_000, chi: 29_400_000, ts: 70_500_000 },
  { m: "T10", thu: 37_500_000, chi: 25_800_000, ts: 74_500_000 },
];

export function nameOfCategory(key?: string | null): string {
  if (!key) return "Chưa phân loại";
  const extra: Record<string, string> = { "lai-lo-dau-tu": "Lãi/lỗ đầu tư", "chenh-lech-doi-soat": "Chênh lệch đối soát" };
  return DEFAULT_CATEGORIES.find((c) => c.key === key)?.name ?? extra[key] ?? key;
}

export function quickAddAccounts(): QuickAddAccount[] {
  return DEMO_ACCOUNTS.map((a) => ({ id: a.id, name: a.name, aliases: a.aliases, type: a.type }));
}

export function buildDemoView(mode: ViewMode) {
  const visible = visibleAccounts(DEMO_ACCOUNTS, mode, DEMO_ME) as DemoAccount[];
  const balances = computeBalances(DEMO_ACCOUNTS, DEMO_TXS);
  const goldValue = holdingValue(balances.quantity.gold || 3, DEMO_GOLD_PRICE_PER_CHI);
  const valuations = { gold: goldValue };
  const nw = computeNetWorth(visible, balances, valuations);
  const decNow = calendarMonth(2026, 12);
  const flow = summarizeFlow(DEMO_ACCOUNTS, DEMO_TXS, { from: decNow.start, to: decNow.end, mode, viewerId: DEMO_ME });
  const nov = buildMonthClosing(visible, DEMO_TXS, "2026-11", valuations);
  const novM = calendarMonth(2026, 11);
  const novFlow = summarizeFlow(DEMO_ACCOUNTS, DEMO_TXS, { from: novM.start, to: novM.end, mode, viewerId: DEMO_ME });
  const budget = buildBudgetView(DEMO_ACCOUNTS, DEMO_TXS, DEMO_BILLS, DEMO_TODAY, 1, mode === "FAMILY" ? 37_000_000 : 37_000_000);
  const health = computeHealth({
    liquid: liquidBalance(visible, balances), avgMonthlyExpense: Math.max(novFlow.expense, 1), income: flow.income || novFlow.income,
    saving: flow.saving || novFlow.saving, monthlyDebtPayment: nextInstallment(DEMO_LOAN, 12)?.payment ?? 0, monthsOfData: 4,
  });
  const goals = DEMO_GOALS.map((g) => ({
    ...g, status: goalStatus({ ...g, today: DEMO_TODAY }), need: monthlyNeed(g.target, g.current, monthsLeft(DEMO_TODAY, g.deadline)),
    monthsLeft: monthsLeft(DEMO_TODAY, g.deadline),
  }));
  const recent = [...DEMO_TXS].filter((t) => t.type !== "ADJUSTMENT" && !t.id.startsWith("o")).sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : a.occurredOn > b.occurredOn ? -1 : b.id.localeCompare(a.id)));
  const monthly = [...DEMO_MONTHLY, { m: "T11", thu: novFlow.income, chi: novFlow.expense, ts: nov.netWorth.net }, { m: "T12", thu: flow.income, chi: flow.expense, ts: nw.net }];
  return { visible, balances, valuations, nw, flow, novFlow, nov, budget, health, goals, recent, monthly, deltaNw: nw.net - nov.netWorth.net, upcoming: DEMO_UPCOMING.filter((u) => u.dueOn <= addDays(DEMO_TODAY, 7)) };
}
