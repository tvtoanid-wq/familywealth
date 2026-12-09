import { AssetsView } from "@/components/app/views/Assets";
import { buildDemoView, DEMO_TODAY } from "@/lib/mock/demo";

export default async function Assets({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams, mine = sp.m === "mine";
  return <AssetsView v={buildDemoView(mine ? "MINE" : "FAMILY")} mine={mine} base="/preview" tab={sp.tab} today={DEMO_TODAY} />;
}
