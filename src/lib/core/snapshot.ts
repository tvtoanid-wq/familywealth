/** Ảnh chụp chốt sổ cuối tháng: tài sản ròng tại cuối tháng + thu/chi của tháng, theo phạm vi Chung / Riêng. Thuần. */
import { computeNetWorth, summarizeFlow, type LedgerAccount, type LedgerTx } from "./ledger";
import { calendarMonth } from "./periods";
import { balancesAsOf } from "./view";
import type { Balances } from "./ledger";

export interface ClosingSnapshot {
  month: string; scope: "SHARED" | "PRIVATE";
  total_assets: number; total_liabilities: number; net_worth: number; income: number; expense: number;
  breakdown: { byType: Record<string, number>; receivable: number };
  prices_as_of: string;
}

export function buildClosingSnapshot(p: {
  month: string; scope: "SHARED" | "PRIVATE"; viewerId: string; today: string;
  accounts: readonly (LedgerAccount & { hidden?: boolean })[]; balancesNow: Balances; txs: readonly LedgerTx[]; valuations: Readonly<Record<string, number>>;
}): ClosingSnapshot {
  const [y, m] = p.month.split("-").map(Number);
  const { start, end } = calendarMonth(y, m);
  const mine = p.accounts.filter((a) => !a.hidden && (p.scope === "SHARED" ? a.scope === "SHARED" : a.scope === "PRIVATE" && a.ownerId === p.viewerId));
  const bal = balancesAsOf(p.balancesNow, p.txs, end, new Set(mine.map((a) => a.id)));
  const nw = computeNetWorth(mine, bal, p.valuations);
  const flow = summarizeFlow(p.accounts, p.txs, { from: start, to: end, mode: p.scope === "SHARED" ? "FAMILY" : "MINE", viewerId: p.viewerId });
  return {
    month: p.month, scope: p.scope, total_assets: nw.assets, total_liabilities: nw.debts, net_worth: nw.net, income: flow.income, expense: flow.expense,
    breakdown: { byType: Object.fromEntries(Object.entries(nw.byType).map(([k, v]) => [k, v ?? 0])), receivable: nw.receivable }, prices_as_of: p.today,
  };
}
