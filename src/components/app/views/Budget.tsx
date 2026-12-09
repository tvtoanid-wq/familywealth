import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { HBars, IncomeExpenseBars, NetWorthLine } from "@/components/app/Charts";
import { JarCard, Progress, SubTabs, fmtDay } from "@/components/app/parts";
import { formatPercent } from "@/lib/core/money";
import type { View } from "@/lib/core/view";
import type { GroupReport } from "@/lib/core/group-report";
import { GroupReportView } from "./GroupReportView";

const TABS = [{ key: "lo", label: "6 Lọ" }, { key: "su-kien", label: "Sự kiện" }, { key: "nhom", label: "Theo nhóm" }, { key: "bao-cao", label: "Báo cáo" }];
const pts = (n: number) => String(n).replace(".", ",");

export function BudgetView({ v, mine, base, tab: rawTab, byCategory, groups }: { v: View; mine: boolean; base: string; tab?: string; byCategory: { name: string; value: number }[]; groups?: { report: GroupReport; members: { id: string; name: string }[]; isAdmin: boolean } }) {
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : "lo";
  const b = v.budget, h = v.health;
  return (
    <>
      <h1 className="text-xl font-semibold">Ngân sách</h1>
      <SubTabs base={`${base}/ngan-sach`} tabs={TABS} active={tab} mine={mine} />

      {tab === "lo" && (
        <>
          <Card>
            <p className="text-sm text-muted">Kỳ {fmtDay(b.period.start)} – {fmtDay(b.period.end)} · còn {b.daysLeft} ngày</p>
            <p className="mt-1 text-sm">Thu nhập dùng để chia Lọ: <Money amount={Math.max(b.plannedIncome, b.actualIncome)} className="font-semibold" /></p>
            <p className="text-[13px] text-muted">Kế hoạch <Money amount={b.plannedIncome} /> · đã nhận <Money amount={b.actualIncome} /> (lấy số lớn hơn)</p>
          </Card>
          {b.jars.map((j) => <JarCard key={j.code} j={j} />)}
          <p className="text-center text-xs text-muted">Chi gắn với Sự kiện không tính vào Lọ.</p>
        </>
      )}

      {tab === "nhom" && (groups
        ? <GroupReportView r={groups.report} members={groups.members} isAdmin={groups.isAdmin} />
        : <Card className="text-center text-sm text-muted">Báo cáo theo nhóm có khi dùng dữ liệu thật của gia đình.</Card>)}

      {tab === "su-kien" && (
        <>
          {v.events.length === 0 && <Card className="text-center"><p className="font-medium">Chưa có sự kiện</p><p className="mt-1 text-sm text-muted">Ví dụ Tết, du lịch, sửa nhà. Tính năng tạo sự kiện sẽ có ở bản sau.</p></Card>}
          {v.events.map((e) => (
            <Card key={e.id}>
              <h2 className="font-semibold">{e.name}</h2>
              <p className="mt-1 text-sm text-muted">{fmtDay(e.from)}/{e.from.slice(0, 4)} – {fmtDay(e.to)}/{e.to.slice(0, 4)}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div><p className="text-muted">Đã dành</p><Money amount={e.saved} className="font-semibold" /></div>
                <div><p className="text-muted">Đã chi</p><Money amount={e.spent} className="font-semibold text-expense" /></div>
                <div><p className="text-muted">Còn lại</p><Money amount={e.saved - e.spent} className="font-semibold text-income" /></div>
              </div>
              <div className="mt-3"><Progress percent={e.budget > 0 ? (e.spent * 100) / e.budget : 0} label="Đã chi so với ngân sách sự kiện" /></div>
              <p className="mt-1 text-[13px] text-muted">Ngân sách <Money amount={e.budget} /> · đã chi {e.budget > 0 ? formatPercent(e.spent / e.budget) : "—"}</p>
            </Card>
          ))}
        </>
      )}

      {tab === "bao-cao" && (
        <>
          <Card>
            <h2 className="font-semibold">Sức khỏe tài chính</h2>
            {h.total === null ? <p className="mt-2">Chưa có thu nhập tháng này</p> : (
              <>
                <p className="mt-1 text-2xl font-semibold">{pts(Number(h.total.toFixed(1)))}/100 · {h.gradeLabel}</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="text-muted">Quỹ dự phòng đủ dùng {h.runway === null ? "—" : pts(Number(h.runway.toFixed(1)))} tháng</dt><dd>{pts(h.points.runway)}/40</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Tỷ lệ tiết kiệm {h.savingRate === null ? "—" : formatPercent(h.savingRate)}</dt><dd>{pts(h.points.savingRate)}/35</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Tỷ lệ trả nợ/thu nhập {h.dti === null ? "—" : formatPercent(h.dti)}</dt><dd>{pts(h.points.dti)}/25</dd></div>
                </dl>
                {h.dtiRed && <p className="mt-2 text-sm text-expense">⚠ Trả nợ đang chiếm hơn 35% thu nhập.</p>}
              </>
            )}
            {h.notes.map((n) => <p key={n} className="mt-2 text-sm text-warning">{n}</p>)}
          </Card>
          <Card><h2 className="mb-2 font-semibold">Tài sản ròng theo tháng</h2><NetWorthLine data={v.monthly} /></Card>
          <Card><h2 className="mb-2 font-semibold">Thu và chi 6 tháng gần nhất</h2><IncomeExpenseBars data={v.monthly} /></Card>
          {byCategory.length > 0 && <Card><h2 className="mb-2 font-semibold">Chi nhiều nhất tháng này</h2><HBars data={byCategory} label="Cơ cấu chi theo danh mục" /></Card>}
        </>
      )}
    </>
  );
}
