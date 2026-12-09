import { AssetsView } from "@/components/app/views/Assets";
import { getAppData } from "@/lib/data/app-data";

export default async function Assets({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams, mine = sp.m === "mine";
  const { data } = await getAppData();
  return <AssetsView v={data.viewFor(mine ? "MINE" : "FAMILY")} mine={mine} base="" tab={sp.tab} today={data.today} addHref="/tai-khoan/them" />;
}
