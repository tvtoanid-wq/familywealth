import { BudgetView } from "@/components/app/views/Budget";
import { buildDemoView, DEMO_ACCOUNTS, DEMO_TXS, demoNames } from "@/lib/mock/demo";
import { summarizeFlow } from "@/lib/core/ledger";
import { calendarMonth } from "@/lib/core/periods";

export default async function Budget({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams, mine = sp.m === "mine";
  const dec = calendarMonth(2026, 12);
  const byCategory = Object.entries(summarizeFlow(DEMO_ACCOUNTS, DEMO_TXS, { from: dec.start, to: dec.end, mode: "FAMILY" }).byCategory)
    .map(([k, value]) => ({ name: demoNames.categories[k] ?? k, value })).filter((d) => d.value > 0).sort((a, c) => c.value - a.value).slice(0, 6);
  return <BudgetView v={buildDemoView(mine ? "MINE" : "FAMILY")} mine={mine} base="/preview" tab={sp.tab} byCategory={byCategory} />;
}
