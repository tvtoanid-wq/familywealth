/**
 * Bộ dựng "bức tranh" cho mọi màn hình (Tổng quan, Thu chi, Tài sản, Ngân sách) từ dữ liệu đã nạp.
 * Dùng chung cho dữ liệu thật (Phase 4b) và dữ liệu mẫu (/preview) — một công thức duy nhất. Thuần, có test.
 */
import { buildBudgetView, type BudgetView } from "./budget-view";
import { computeHealth, type HealthResult } from "./health";
import { buildLoanSchedule, nextInstallment, remainingPrincipal, summarizeLoan, type LoanMethod, type LoanRow } from "./loans";
import {
  computeNetWorth, liquidBalance, summarizeFlow, visibleAccounts,
  type Balances, type FlowSummary, type LedgerAccount, type LedgerTx, type NetWorth, type ViewMode,
} from "./ledger";
import { goalStatus, monthlyNeed, monthsLeft, type GoalStatus } from "./goals";
import { calendarMonth } from "./periods";
import { buildYearSeries, type MonthPoint } from "./reports";
import { DEFAULT_JAR_PERCENTS, type JarPercents, type RecurringBill } from "./jars";
import type { JarCode } from "./quickadd/keywords";
import { addDays, addMonths, parseYmd, toYmd, type Ymd } from "./ymd";

export interface ViewAccount extends LedgerAccount {
  name: string;
  place: string;
  /** Tài khoản giữ chỗ cho TK Riêng của người khác (chỉ để tính chi cả nhà), không hiển thị. */
  hidden?: boolean;
}

export interface GoalInput { id: string; name: string; target: number; current: number; startOn: Ymd; deadline: Ymd; via: string }
export interface EventInput { id: string; name: string; budget: number; from: Ymd; to: Ymd; saved: number }
export interface LoanInput { accountId: string; principal: number; annualRatePct: number; months: number; method: LoanMethod; startOn: Ymd; paidPeriods: number }
export interface UpcomingItem { label: string; dueOn: Ymd; amount: number }

export interface ViewInput {
  today: Ymd;
  mode: ViewMode;
  viewerId: string;
  accounts: ViewAccount[];
  /** Số dư hiện tại (thật: lấy từ v_account_balances; mẫu: tính từ sổ cái). */
  balances: Balances;
  txs: LedgerTx[];
  valuations: Record<string, number>;
  bills: (RecurringBill & { name: string })[];
  goals: GoalInput[];
  events: EventInput[];
  loans: LoanInput[];
  extraUpcoming: UpcomingItem[];
  budgetStartDay: number;
  plannedIncome: number | null;
  jarPercents?: JarPercents;
  rollover?: Partial<Record<JarCode, number>>;
  jarOf?: (categoryKey: string) => JarCode | undefined;
  /** Số tháng đã có dữ liệu (cho điểm sức khỏe). */
  monthsOfData: number;
}

export interface LoanView {
  accountId: string; rows: LoanRow[]; paid: number; left: number; next: LoanRow | null;
  totalInterest: number; principal: number; months: number; annualRatePct: number; method: LoanMethod;
}

export interface View {
  visible: ViewAccount[];
  balances: Balances;
  valuations: Record<string, number>;
  nw: NetWorth;
  flow: FlowSummary;
  prevFlow: FlowSummary;
  prevNetWorth: number;
  deltaNw: number;
  budget: BudgetView;
  health: HealthResult;
  goals: (GoalInput & { status: GoalStatus; need: number; monthsLeft: number })[];
  events: (EventInput & { spent: number })[];
  loans: LoanView[];
  recent: LedgerTx[];
  year: MonthPoint[];
  monthly: { m: string; thu: number; chi: number; ts: number }[];
  upcoming: UpcomingItem[];
}

/** Số dư tại cuối ngày `asOf`: lấy số dư hiện tại rồi gỡ các giao dịch phát sinh sau đó. */
export function balancesAsOf(now: Balances, txs: readonly LedgerTx[], asOf: Ymd, accountIds: ReadonlySet<string>): Balances {
  const money = { ...now.money }, quantity = { ...now.quantity };
  for (const t of txs) {
    if (t.deletedAt || t.occurredOn <= asOf) continue;
    if (t.fromAccountId && accountIds.has(t.fromAccountId)) money[t.fromAccountId] = (money[t.fromAccountId] ?? 0) + t.amount;
    if (t.toAccountId && accountIds.has(t.toAccountId)) money[t.toAccountId] = (money[t.toAccountId] ?? 0) - t.amount;
  }
  return { money, quantity };
}

export function lastDayOfMonthBefore(date: Ymd): Ymd {
  const { y, m } = parseYmd(date);
  return addDays(toYmd(y, m, 1), -1);
}

export function buildView(i: ViewInput): View {
  const { y, m } = parseYmd(i.today);
  const visible = visibleAccounts(i.accounts, i.mode, i.viewerId).filter((a) => !(a as ViewAccount).hidden) as ViewAccount[];
  const ids = new Set(visible.map((a) => a.id));
  const nw = computeNetWorth(visible, i.balances, i.valuations);
  const cur = calendarMonth(y, m);
  const flowOpt = { mode: i.mode, viewerId: i.viewerId };
  const flow = summarizeFlow(i.accounts, i.txs, { from: cur.start, to: cur.end, ...flowOpt });
  const prevEnd = lastDayOfMonthBefore(i.today);
  const { y: py, m: pm } = parseYmd(prevEnd);
  const prev = calendarMonth(py, pm);
  const prevFlow = summarizeFlow(i.accounts, i.txs, { from: prev.start, to: prev.end, ...flowOpt });
  const prevNetWorth = computeNetWorth(visible, balancesAsOf(i.balances, i.txs, prevEnd, ids), i.valuations).net;

  const budget = buildBudgetView(i.accounts, i.txs, i.bills, i.today, i.budgetStartDay, i.plannedIncome ?? 0,
    i.jarPercents ?? DEFAULT_JAR_PERCENTS, i.jarOf, i.rollover ?? {});

  const loans: LoanView[] = i.loans.map((l) => {
    const rows = l.method === "OTHER" ? [] : buildLoanSchedule({ principal: l.principal, annualRatePct: l.annualRatePct, months: l.months, method: l.method, startOn: l.startOn });
    return {
      accountId: l.accountId, rows, paid: l.paidPeriods, principal: l.principal, months: l.months, annualRatePct: l.annualRatePct, method: l.method,
      left: rows.length ? remainingPrincipal(rows, l.paidPeriods, l.principal) : Math.max(-(i.balances.money[l.accountId] ?? 0), 0),
      next: nextInstallment(rows, l.paidPeriods), totalInterest: rows.length ? summarizeLoan(rows).totalInterest : 0,
    };
  });
  const monthlyDebt = loans.reduce((s, l) => s + (l.next?.payment ?? 0), 0);

  // Điểm sức khỏe: chi tiêu trung bình 3 tháng đầy đủ gần nhất (bỏ tháng chưa có chi)
  const past = [1, 2, 3].map((k) => {
    const e = addMonths(toYmd(y, m, 1), -k); const { y: ey, m: em } = parseYmd(e); const r = calendarMonth(ey, em);
    return summarizeFlow(i.accounts, i.txs, { from: r.start, to: r.end, ...flowOpt });
  }).filter((f) => f.expense > 0);
  const avgExpense = past.length ? Math.round(past.reduce((s, f) => s + f.expense, 0) / past.length) : flow.expense;
  const incomeRef = flow.income > 0 ? flow : prevFlow;
  const health = computeHealth({
    liquid: liquidBalance(visible, i.balances), avgMonthlyExpense: avgExpense, income: incomeRef.income, saving: incomeRef.saving,
    monthlyDebtPayment: monthlyDebt, monthsOfData: i.monthsOfData,
  });

  const goals = i.goals.map((g) => ({
    ...g, status: goalStatus({ ...g, today: i.today }), need: monthlyNeed(g.target, g.current, monthsLeft(i.today, g.deadline)), monthsLeft: monthsLeft(i.today, g.deadline),
  }));
  const events = i.events.map((e) => ({ ...e, spent: i.txs.filter((t) => !t.deletedAt && t.eventId === e.id && t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0) }));

  const recent = i.txs.filter((t) => !t.deletedAt && !(t.type === "ADJUSTMENT" && t.categoryKey === "OPENING"))
    .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : a.occurredOn > b.occurredOn ? -1 : b.id.localeCompare(a.id)));

  const year = buildYearSeries(i.accounts, i.txs, y, i.mode, i.viewerId, i.jarOf);
  const monthly = year.filter((p) => p.month <= m && p.month > m - 6).map((p) => {
    const end = p.month === m ? i.today : calendarMonth(y, p.month).end;
    const ts = p.month === m ? nw.net : computeNetWorth(visible, balancesAsOf(i.balances, i.txs, end, ids), i.valuations).net;
    return { m: p.label, thu: p.income, chi: p.expense, ts };
  });

  const upcoming = [
    ...i.bills.filter((b) => !b.paid && b.dueOn >= i.today && b.dueOn <= addDays(i.today, 7)).map((b) => ({ label: b.name, dueOn: b.dueOn, amount: b.amount })),
    ...loans.filter((l) => l.next && l.next.dueOn >= i.today && l.next.dueOn <= addDays(i.today, 7)).map((l) => ({ label: `Trả nợ vay (kỳ ${l.next!.no})`, dueOn: l.next!.dueOn, amount: l.next!.payment })),
    ...i.extraUpcoming.filter((u) => u.dueOn >= i.today && u.dueOn <= addDays(i.today, 7)),
  ].sort((a, b) => (a.dueOn < b.dueOn ? -1 : 1));

  return { visible, balances: i.balances, valuations: i.valuations, nw, flow, prevFlow, prevNetWorth, deltaNw: nw.net - prevNetWorth, budget, health, goals, events, loans, recent, year, monthly, upcoming };
}
