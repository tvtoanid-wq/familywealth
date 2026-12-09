import { TransactionsView } from "@/components/app/views/Transactions";
import { buildDemoView, demoNames } from "@/lib/mock/demo";

export default async function Transactions({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const v = buildDemoView(mine ? "MINE" : "FAMILY");
  const ids = new Set(v.visible.map((a) => a.id));
  const txs = v.recent.filter((t) => t.occurredOn >= "2026-11-01" && ((t.fromAccountId && ids.has(t.fromAccountId)) || (t.toAccountId && ids.has(t.toAccountId))));
  return <TransactionsView txs={txs} names={demoNames} editable={false} note="Bản mẫu: tìm kiếm, lọc, sửa và xóa chỉ hoạt động trên dữ liệu thật." />;
}
