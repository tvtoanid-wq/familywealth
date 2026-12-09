import { Search } from "lucide-react";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { TxRow } from "@/components/app/parts";
import { buildDemoView } from "@/lib/mock/demo";

const WEEKDAY = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const dayTitle = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
};

export default async function Transactions({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const mine = (await searchParams).m === "mine";
  const v = buildDemoView(mine ? "MINE" : "FAMILY");
  const visibleIds = new Set(v.visible.map((a) => a.id));
  const list = v.recent.filter((t) => t.occurredOn >= "2026-11-01").filter((t) => (t.fromAccountId && visibleIds.has(t.fromAccountId)) || (t.toAccountId && visibleIds.has(t.toAccountId)));
  const groups = new Map<string, typeof list>();
  for (const t of list) groups.set(t.occurredOn, [...(groups.get(t.occurredOn) ?? []), t]);
  return (
    <>
      <h1 className="text-xl font-semibold">Thu chi</h1>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3"><Search size={18} className="text-muted" aria-hidden />
        <input aria-label="Tìm giao dịch" placeholder="Tìm theo ghi chú, danh mục…" className="min-h-11 flex-1 bg-transparent outline-none" /></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Lọc">
        {["Tháng này", "Tất cả ví", "Mọi loại", "Mọi người"].map((c, i) => (
          <button key={c} type="button" aria-pressed={i === 0} className={`min-h-9 shrink-0 rounded-full border px-3 text-sm ${i === 0 ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted"}`}>{c}</button>
        ))}
      </div>
      {[...groups].map(([day, txs]) => {
        const net = txs.reduce((s, t) => s + (t.type === "INCOME" || t.type === "REFUND" ? t.amount : t.type === "EXPENSE" ? -t.amount : 0), 0);
        return (
          <section key={day}>
            <div className="flex items-baseline justify-between px-1 text-sm text-muted"><h2 className="font-medium">{dayTitle(day)}</h2><Money amount={net} signed /></div>
            <Card className="mt-1 py-1"><ul className="divide-y divide-border">{txs.map((t) => <TxRow key={t.id} t={t} />)}</ul></Card>
          </section>
        );
      })}
      <p className="text-center text-xs text-muted">Bản mẫu: tìm kiếm, lọc, sửa và xóa giao dịch sẽ hoạt động ở Phase 4b.</p>
    </>
  );
}
