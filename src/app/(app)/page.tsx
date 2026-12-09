import { OverviewView } from "@/components/app/views/Overview";
import { getAppData } from "@/lib/data/app-data";

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const { data } = await getAppData();
  return <OverviewView v={data.viewFor(mine ? "MINE" : "FAMILY")} mine={mine} base="" today={data.today} names={data.names} />;
}
