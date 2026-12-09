import { BudgetView } from "@/components/app/views/Budget";
import { getAppData } from "@/lib/data/app-data";
import { summarizeFlow } from "@/lib/core/ledger";

export default async function Budget({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams, mine = sp.m === "mine";
  const { data } = await getAppData();
  const v = data.viewFor(mine ? "MINE" : "FAMILY");
  const f = summarizeFlow(data.input.accounts, data.input.txs, { from: v.budget.period.start, to: v.budget.period.end, mode: mine ? "MINE" : "FAMILY", viewerId: data.input.viewerId });
  const byCategory = Object.entries(f.byCategory).map(([k, value]) => ({ name: data.names.categories[k] ?? k, value })).filter((d) => d.value > 0).sort((a, c) => c.value - a.value).slice(0, 6);
  return <BudgetView v={v} mine={mine} base="" tab={sp.tab} byCategory={byCategory} />;
}
