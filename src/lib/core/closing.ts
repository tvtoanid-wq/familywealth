/** Chốt sổ tháng, ảnh chụp tài sản, đối soát số dư (PLAN 6.10, 5.3). Thuần. */
import { computeBalances, computeNetWorth, summarizeFlow, type LedgerAccount, type LedgerTx, type NetWorth } from "./ledger";
import { calendarMonth } from "./periods";
import { type Ymd } from "./ymd";

export type MonthKey = string; // "2026-12"

export const monthKeyOf = (date: Ymd): MonthKey => date.slice(0, 7);

export type MutationBlock = "MONTH_CLOSED" | null;

/** Giao dịch rơi vào tháng đã chốt chỉ được sửa/xóa khi tháng được mở lại (D-… audit `in_closed_month`). */
export function checkMutation(txDate: Ymd, closed: ReadonlySet<MonthKey>): MutationBlock {
  return closed.has(monthKeyOf(txDate)) ? "MONTH_CLOSED" : null;
}

export type CloseBlock = "NOT_ENDED" | "ALREADY_CLOSED" | "PREVIOUS_OPEN" | null;

/** Chỉ chốt tháng đã kết thúc, chưa chốt, và các tháng trước (từ tháng đầu tiên có dữ liệu) đã chốt. */
export function checkClose(month: MonthKey, today: Ymd, closed: ReadonlySet<MonthKey>, firstMonth: MonthKey): CloseBlock {
  if (closed.has(month)) return "ALREADY_CLOSED";
  const [y, m] = month.split("-").map(Number);
  if (today <= calendarMonth(y, m).end) return "NOT_ENDED";
  let py = y, pm = m - 1;
  if (pm === 0) { py -= 1; pm = 12; }
  const prev = `${py}-${String(pm).padStart(2, "0")}`;
  if (prev >= firstMonth && !closed.has(prev)) return "PREVIOUS_OPEN";
  return null;
}

export interface MonthClosing {
  month: MonthKey;
  income: number;
  expense: number;
  saving: number;
  savingRate: number | null;
  netWorth: NetWorth;
  balances: Record<string, number>;
}

/** Dữ liệu chốt tháng: Thu/Chi (chế độ Gia đình, tháng dương lịch) + ảnh chụp tài sản ròng cuối tháng. */
export function buildMonthClosing(
  accounts: readonly LedgerAccount[], txs: readonly LedgerTx[], month: MonthKey, valuations: Readonly<Record<string, number>> = {},
): MonthClosing {
  const [y, m] = month.split("-").map(Number);
  const { start, end } = calendarMonth(y, m);
  const flow = summarizeFlow(accounts, txs, { from: start, to: end, mode: "FAMILY" });
  const upTo = txs.filter((t) => t.occurredOn <= end);
  const balances = computeBalances(accounts, upTo);
  return {
    month, income: flow.income, expense: flow.expense, saving: flow.saving, savingRate: flow.savingRate,
    netWorth: computeNetWorth(accounts, balances, valuations), balances: balances.money,
  };
}

/** Đối soát: nhập số dư thực tế → chênh lệch và giao dịch ADJUSTMENT dự kiến (null nếu khớp). */
export function reconcile(accountId: string, bookBalance: number, actualBalance: number, on: Ymd, id: string): { diff: number; adjustment: LedgerTx | null } {
  const diff = actualBalance - bookBalance;
  if (diff === 0) return { diff, adjustment: null };
  const adjustment: LedgerTx = diff > 0
    ? { id, type: "ADJUSTMENT", occurredOn: on, amount: diff, toAccountId: accountId, categoryKey: "chenh-lech-doi-soat" }
    : { id, type: "ADJUSTMENT", occurredOn: on, amount: -diff, fromAccountId: accountId, categoryKey: "chenh-lech-doi-soat" };
  return { diff, adjustment };
}

/** Ví quá `days` ngày chưa đối soát (mặc định 30) cần nhắc. */
export function needsReconcile(lastReconciledOn: Ymd | null, today: Ymd, days = 30): boolean {
  if (!lastReconciledOn) return true;
  const a = new Date(lastReconciledOn + "T00:00:00Z").getTime(), b = new Date(today + "T00:00:00Z").getTime();
  return Math.round((b - a) / 86_400_000) > days;
}

/** Tháng cần chốt kế tiếp: tháng đã kết thúc sớm nhất (từ tháng đầu có dữ liệu) chưa chốt; null nếu đã chốt hết. */
export function nextMonthToClose(today: Ymd, closed: ReadonlySet<MonthKey>, firstMonth: MonthKey): MonthKey | null {
  const [ty, tm] = today.split("-").map(Number);
  let [y, m] = firstMonth.split("-").map(Number);
  while (y < ty || (y === ty && m < tm)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    if (!closed.has(key)) return key;
    if (++m > 12) { m = 1; y++; }
  }
  return null;
}
