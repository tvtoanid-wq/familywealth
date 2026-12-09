import { TransactionsList } from "@/components/app/views/TransactionsList";
import { buildDemoView, DEMO_TODAY, demoNames } from "@/lib/mock/demo";

export default async function Transactions({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const v = buildDemoView(mine ? "MINE" : "FAMILY");
  const ids = new Set(v.visible.map((a) => a.id));
  const txs = v.recent.filter((t) => ((t.fromAccountId && ids.has(t.fromAccountId)) || (t.toAccountId && ids.has(t.toAccountId))));
  return <TransactionsList txs={txs} names={demoNames} today={DEMO_TODAY} editable={false} note="Bản mẫu: sửa và xóa chỉ hoạt động trên dữ liệu thật." />;
}
