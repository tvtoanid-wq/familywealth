/** Ghép kỳ ngân sách + Lọ + hóa đơn thành một "bức tranh ngân sách" cho màn hình (PLAN 6.3, 6.5). Thuần. */
import { DEFAULT_JAR_PERCENTS, jarBudgets, jarStatuses, jarUsage, todayCanSpendFor, unpaidBills, type JarPercents, type JarStatus, type RecurringBill, type TodayCanSpend } from "./jars";
import type { JarCode } from "./quickadd/keywords";
import { summarizeFlow, type LedgerAccount, type LedgerTx } from "./ledger";
import { budgetPeriodFor, daysLeftInPeriod, type Period } from "./periods";
import type { Ymd } from "./ymd";

export interface BudgetView {
  period: Period;
  plannedIncome: number;
  actualIncome: number;
  jars: JarStatus[];
  /** Tối đa 3 Lọ cảnh báo (vàng/đỏ hoặc tốc độ chi cao), đỏ lên trước. */
  alerts: JarStatus[];
  canSpend: TodayCanSpend;
  unpaidBills: number;
  daysLeft: number;
}

const rank = (j: JarStatus): number => (j.color === "RED" || j.burnLevel === "RED" ? 2 : j.color === "YELLOW" || j.burnLevel === "YELLOW" ? 1 : 0);

export function buildBudgetView(
  accounts: readonly LedgerAccount[], txs: readonly LedgerTx[], bills: readonly RecurringBill[],
  today: Ymd, startDay: number, planned: number, percents: JarPercents = DEFAULT_JAR_PERCENTS,
  jarOf?: (categoryKey: string) => JarCode | undefined, rollover: Partial<Record<JarCode, number>> = {},
): BudgetView {
  const period = budgetPeriodFor(today, startDay);
  const actual = summarizeFlow(accounts, txs, { from: period.start, to: period.end, mode: "FAMILY" }).income;
  const budgets = jarBudgets(planned, actual, percents, rollover);
  const usage = jarUsage(accounts, txs, period, jarOf);
  const jars = jarStatuses(budgets, usage.byJar, period, today);
  const alerts = jars.filter((j) => rank(j) > 0).sort((a, b) => rank(b) - rank(a)).slice(0, 3);
  return {
    period, plannedIncome: planned, actualIncome: actual, jars, alerts,
    canSpend: todayCanSpendFor(jars, bills, period, today), unpaidBills: unpaidBills(bills, period), daysLeft: daysLeftInPeriod(today, period),
  };
}
