import Link from "next/link";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { JarCard, SectionTitle, fmtDay, type Names } from "@/components/app/parts";
import { TxRow } from "@/components/app/TxItem";
import { YearCharts } from "@/components/app/YearChartsLazy";
import { formatPercent } from "@/lib/core/money";
import { diffDays } from "@/lib/core/ymd";
import type { View } from "@/lib/core/view";

export function OverviewView({ v, mine, base, today, names }: { v: View; mine: boolean; base: string; today: string; names: Names }) {
  const pct = v.prevNetWorth > 0 ? v.deltaNw / v.prevNetWorth : null;
  const up = v.deltaNw >= 0;
  const h = v.health;
  const year = Number(today.slice(0, 4));
  const empty = v.recent.length === 0 && v.visible.length === 0;
  return (
    <>
      {empty && (
        <Card className="text-center"><p className="font-medium">Chưa có dữ liệu</p><p className="mt-1 text-sm text-muted">Bấm nút [+] ở giữa để ghi giao dịch đầu tiên, hoặc thêm ví ở Tài sản.</p></Card>
      )}
      <Card className="text-center">
        <p className="text-sm text-muted">Tài sản ròng {mine ? "của tôi" : "của gia đình"}</p>
        <p className="mt-1 text-[34px] font-semibold leading-tight"><Money amount={v.nw.net} /></p>
        <p className={`mt-1 flex flex-wrap items-center justify-center gap-x-2 text-sm font-medium ${up ? "text-income" : "text-expense"}`}>
          <span className="inline-flex items-center gap-1">{up ? <TrendingUp size={16} aria-hidden /> : <TrendingDown size={16} aria-hidden />}
            <Money amount={v.deltaNw} signed />{pct !== null && ` (${up ? "+" : "−"}${formatPercent(Math.abs(pct))})`}</span>
        </p>
        <p className="text-[13px] text-muted">so với cuối tháng trước</p>
      </Card>

      {!mine && (
        <Card>
          <p className="text-sm text-muted">Hôm nay có thể chi</p>
          <p className="mt-1 text-2xl font-semibold"><Money amount={v.budget.canSpend.perDay} /></p>
          <p className="mt-1 text-[13px] text-muted">Còn {v.budget.daysLeft} ngày trong kỳ, đã trừ hóa đơn chưa trả <Money amount={v.budget.unpaidBills} />.</p>
          {v.budget.canSpend.overspent > 0 && <p className="mt-1 text-[13px] text-expense">⚠ Đã vượt ngân sách <Money amount={v.budget.canSpend.overspent} />.</p>}
        </Card>
      )}

      <Card>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div><p className="text-sm text-muted">Thu tháng này</p><p className="text-lg font-semibold text-income"><Money amount={v.flow.income} signed /></p></div>
          <div><p className="text-sm text-muted">Chi tháng này</p><p className="text-lg font-semibold text-expense"><Money amount={-v.flow.expense} signed /></p></div>
        </div>
        <p className="mt-3 border-t border-border pt-3 text-center text-sm text-muted">Còn lại <Money amount={v.flow.saving} signed className="font-semibold text-fg" />
          {v.flow.savingRate !== null && ` · tiết kiệm ${formatPercent(v.flow.savingRate)} thu nhập`}</p>
      </Card>

      {!mine && v.budget.alerts.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle href={`${base}/ngan-sach`}>Lọ cần chú ý</SectionTitle>
          {v.budget.alerts.map((j) => <JarCard key={j.code} j={j} compact />)}
        </section>
      )}

      <YearCharts data={v.year} year={year} showJars={!mine} />

      {v.upcoming.length > 0 && (
        <section>
          <SectionTitle>Sắp đến hạn (7 ngày)</SectionTitle>
          <Card className="mt-1 divide-y divide-border p-0">
            {v.upcoming.map((u) => (
              <div key={u.label + u.dueOn} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
                <span><span className="block font-medium">{u.label}</span><span className="text-[13px] text-muted">{diffDays(today, u.dueOn) === 0 ? "Hôm nay" : `Còn ${diffDays(today, u.dueOn)} ngày`} · {fmtDay(u.dueOn)}</span></span>
                <Money amount={u.amount} className="font-semibold" />
              </div>
            ))}
          </Card>
        </section>
      )}

      {v.recent.length > 0 && (
        <section>
          <SectionTitle href={`${base}/thu-chi`}>Giao dịch gần nhất</SectionTitle>
          <Card className="mt-1 py-1"><ul className="divide-y divide-border">{v.recent.slice(0, 5).map((t) => <TxRow key={t.id} t={t} names={names} />)}</ul></Card>
        </section>
      )}

      <Link href={`${base}/ngan-sach?tab=bao-cao`} className="block active:opacity-90">
        <Card>
          <p className="text-sm text-muted">Sức khỏe tài chính</p>
          {h.total === null ? <p className="mt-1 font-medium">Chưa có thu nhập tháng này</p> : (
            <p className="mt-1 text-lg font-semibold">{h.total.toFixed(1).replace(".", ",")}/100 · {h.gradeLabel}</p>
          )}
          <p className="mt-1 text-[13px] text-muted">
            Quỹ dự phòng đủ dùng {h.runway === null ? "—" : h.runway.toFixed(1).replace(".", ",")} tháng · Tỷ lệ trả nợ/thu nhập {h.dti === null ? "—" : formatPercent(h.dti)}
          </p>
          {h.notes.map((n) => <p key={n} className="mt-1 text-[13px] text-warning">{n}</p>)}
        </Card>
      </Link>
    </>
  );
}
