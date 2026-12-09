import { OverviewView } from "@/components/app/views/Overview";
import Link from "next/link";
import { getAppData } from "@/lib/data/app-data";
import { remindersFor } from "@/lib/data/reminders";

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const { data } = await getAppData();
  const closing = remindersFor(data).find((r) => r.kind === "CLOSING");
  return (
    <>
      {closing && <Link href="/chot-so" className="block rounded-2xl border border-warning/50 bg-warning/10 px-4 py-3 text-sm"><b>{closing.title}</b> — {closing.body} <span className="font-medium text-brand">Mở chốt sổ</span></Link>}
      <OverviewView v={data.viewFor(mine ? "MINE" : "FAMILY")} mine={mine} base="" today={data.today} names={data.names} />
    </>
  );
}
