import { OverviewView } from "@/components/app/views/Overview";
import { buildDemoView, DEMO_TODAY, demoNames } from "@/lib/mock/demo";

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  return <OverviewView v={buildDemoView(mine ? "MINE" : "FAMILY")} mine={mine} base="/preview" today={DEMO_TODAY} names={demoNames} />;
}
