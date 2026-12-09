/** Báo cáo "Chi theo từng loại so với ngân sách": theo nhóm danh mục, tách theo người chi. Thuần, có test. */
import type { LedgerAccount, LedgerTx, ViewMode } from "./ledger";
import { CATEGORY_GROUPS, OTHER_GROUP } from "./category-groups";
import type { Ymd } from "./ymd";

export interface GroupRow {
  key: string; name: string; color: string;
  budget: number | null;
  byPerson: Record<string, number>;
  total: number;
  /** null khi chưa đặt ngân sách. Âm = vượt. */
  remaining: number | null;
}
export interface GroupReport { rows: GroupRow[]; totals: { budget: number; spent: number; byPerson: Record<string, number> }; unassigned: number }

export function buildGroupReport(p: {
  accounts: readonly LedgerAccount[]; txs: readonly LedgerTx[]; from: Ymd; to: Ymd; mode: ViewMode; viewerId: string;
  groupOfCategory: Record<string, string>; budgets: Record<string, number>;
}): GroupReport {
  const acc = new Map(p.accounts.map((a) => [a.id, a]));
  const rows = new Map<string, GroupRow>(CATEGORY_GROUPS.map((g) => [g.key, {
    ...g, budget: p.budgets[g.key] ?? null, byPerson: {}, total: 0, remaining: null,
  }]));
  let unassigned = 0;
  for (const t of p.txs) {
    if (t.deletedAt || t.type !== "EXPENSE" || t.occurredOn < p.from || t.occurredOn > p.to) continue;
    const from = t.fromAccountId ? acc.get(t.fromAccountId) : undefined;
    // FAMILY: chi từ Quỹ chung hoặc chi cho cả nhà từ TK Riêng; MINE: chi từ TK Riêng của chính mình (D-103)
    const counts = p.mode === "FAMILY" ? from?.scope === "SHARED" || !!t.isFamilyExpense : from?.scope === "PRIVATE" && from.ownerId === p.viewerId;
    if (!counts) continue;
    const who = t.paidById ?? t.memberId ?? "unknown";
    const parts = t.splits?.length ? t.splits : [{ categoryKey: t.categoryKey ?? "", amount: t.amount }];
    for (const s of parts) {
      const g = p.groupOfCategory[s.categoryKey];
      if (!g) unassigned += s.amount;
      const row = rows.get(g ?? OTHER_GROUP)!;
      row.byPerson[who] = (row.byPerson[who] ?? 0) + s.amount;
      row.total += s.amount;
    }
  }
  const list = [...rows.values()].map((r) => ({ ...r, remaining: r.budget === null ? null : r.budget - r.total }));
  const byPerson: Record<string, number> = {};
  for (const r of list) for (const [k, v] of Object.entries(r.byPerson)) byPerson[k] = (byPerson[k] ?? 0) + v;
  return { rows: list, unassigned, totals: { budget: list.reduce((s, r) => s + (r.budget ?? 0), 0), spent: list.reduce((s, r) => s + r.total, 0), byPerson } };
}
