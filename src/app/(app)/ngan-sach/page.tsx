import { BudgetView } from "@/components/app/views/Budget";
import { getAppData } from "@/lib/data/app-data";
import { summarizeFlow } from "@/lib/core/ledger";
import { buildGroupReport } from "@/lib/core/group-report";

export default async function Budget({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams, mine = sp.m === "mine";
  const { data, m } = await getAppData();
  const v = data.viewFor(mine ? "MINE" : "FAMILY");
  const f = summarizeFlow(data.input.accounts, data.input.txs, { from: v.budget.period.start, to: v.budget.period.end, mode: mine ? "MINE" : "FAMILY", viewerId: data.input.viewerId });
  const byCategory = Object.entries(f.byCategory).map(([k, value]) => ({ name: data.names.categories[k] ?? k, value })).filter((d) => d.value > 0).sort((a, c) => c.value - a.value).slice(0, 6);
  const report = buildGroupReport({
    accounts: data.input.accounts, txs: data.input.txs, from: v.budget.period.start, to: v.budget.period.end, mode: mine ? "MINE" : "FAMILY",
    viewerId: data.input.viewerId, groupOfCategory: data.groupOfCategory, budgets: data.groupBudgets,
  });
  const members = mine ? data.members.filter((x) => x.id === data.input.viewerId) : data.members;
  return <BudgetView v={v} mine={mine} base="" tab={sp.tab} byCategory={byCategory} groups={{ report, members, isAdmin: m.role === "ADMIN" }} />;
}
