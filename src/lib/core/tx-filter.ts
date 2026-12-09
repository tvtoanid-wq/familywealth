/** Tìm kiếm & lọc danh sách giao dịch (PLAN 6.2/7). Thuần, có test. */
import type { LedgerTx, TxType } from "./ledger";
import { fold } from "./quickadd/keywords";

export interface TxFilter {
  q: string;
  /** "month" = tháng của `today`; "all" = tất cả. */
  period: "month" | "all";
  type: "ALL" | TxType;
  accountId: string | "ALL";
}
export const DEFAULT_FILTER: TxFilter = { q: "", period: "month", type: "ALL", accountId: "ALL" };

export function filterTxs(txs: readonly LedgerTx[], f: TxFilter, today: string, names: { accounts: Record<string, string>; categories: Record<string, string> }): LedgerTx[] {
  const month = today.slice(0, 7);
  const q = fold(f.q.trim());
  return txs.filter((t) => {
    if (f.period === "month" && !t.occurredOn.startsWith(month)) return false;
    if (f.type !== "ALL" && t.type !== f.type) return false;
    if (f.accountId !== "ALL" && t.fromAccountId !== f.accountId && t.toAccountId !== f.accountId) return false;
    if (!q) return true;
    const hay = fold([t.note ?? "", t.categoryKey ? names.categories[t.categoryKey] ?? "" : "", t.fromAccountId ? names.accounts[t.fromAccountId] ?? "" : "",
      t.toAccountId ? names.accounts[t.toAccountId] ?? "" : "", String(t.amount)].join(" "));
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
}
