import Link from "next/link";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import type { GroupReport } from "@/lib/core/group-report";

/** "Chi theo từng loại so với ngân sách": mỗi nhóm một thẻ — Ngân sách · từng người chi · Tổng đã chi · Còn lại. */
export function GroupReportView({ r, members, isAdmin }: { r: GroupReport; members: { id: string; name: string }[]; isAdmin: boolean }) {
  const shown = r.rows.filter((x) => x.total > 0 || x.budget !== null);
  return (
    <>
      <Card>
        <h2 className="font-semibold">Chi theo từng loại so với ngân sách</h2>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <div><p className="text-muted">Tổng ngân sách</p><Money amount={r.totals.budget} className="font-semibold" /></div>
          <div><p className="text-muted">Tổng đã chi</p><Money amount={r.totals.spent} className="font-semibold text-expense" /></div>
          {members.map((m) => <div key={m.id}><p className="text-muted">{m.name} chi</p><Money amount={r.totals.byPerson[m.id] ?? 0} className="font-semibold" /></div>)}
        </div>
        {isAdmin ? <Link href="/settings#ngan-sach-nhom" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brand">Đặt ngân sách từng nhóm</Link>
          : <p className="mt-2 text-xs text-muted">Người quản lý đặt ngân sách từng nhóm trong Cài đặt.</p>}
      </Card>
      {shown.length === 0 && <Card className="text-center text-sm text-muted">Tháng này chưa có khoản chi nào.</Card>}
      {shown.map((g) => {
        const pct = g.budget ? Math.min(100, Math.round((g.total / g.budget) * 100)) : null;
        const over = g.remaining !== null && g.remaining < 0;
        return (
          <Card key={g.key}>
            <h3 className="flex items-center gap-2 font-semibold"><span className="size-3 rounded-full" style={{ background: g.color }} aria-hidden />{g.name}</h3>
            <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-2 text-sm">
              <div><p className="text-muted">Ngân sách</p>{g.budget === null ? <span className="text-muted">—</span> : <Money amount={g.budget} className="font-semibold" />}</div>
              {members.map((m) => <div key={m.id}><p className="text-muted">{m.name} chi</p><Money amount={g.byPerson[m.id] ?? 0} className="font-semibold" /></div>)}
              <div><p className="text-muted">Tổng đã chi</p><Money amount={g.total} className="font-semibold" /></div>
              <div><p className="text-muted">{over ? "Vượt" : "Còn lại"}</p>
                {g.remaining === null ? <span className="text-muted">—</span> : <Money amount={Math.abs(g.remaining)} className={`font-semibold ${over ? "text-expense" : "text-income"}`} />}</div>
            </div>
            {pct !== null && (
              <div className="mt-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Đã dùng ${pct}%`}>
                <div className="h-2 overflow-hidden rounded-full bg-border"><div className={`h-full ${over ? "bg-expense" : "bg-brand"}`} style={{ width: `${pct}%` }} /></div>
                <p className="mt-1 text-xs text-muted">{over ? "Vượt ngân sách · " : ""}{pct}% đã dùng</p>
              </div>
            )}
          </Card>
        );
      })}
    </>
  );
}
