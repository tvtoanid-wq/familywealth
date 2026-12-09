import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { HBars, IncomeExpenseBars, NetWorthLine } from "@/components/app/Charts";
import { JarCard, Progress, SubTabs, fmtDay } from "@/components/app/parts";
import { DEMO_EVENT, DEMO_TXS, buildDemoView } from "@/lib/mock/demo";
import { formatPercent } from "@/lib/core/money";
import { calendarMonth } from "@/lib/core/periods";
import { summarizeFlow } from "@/lib/core/ledger";
import { nameOfCategory } from "@/lib/mock/demo";
import { DEMO_ACCOUNTS } from "@/lib/mock/demo";

const pts = (n: number) => String(n).replace(".", ",");
const TABS = [{ key: "lo", label: "6 Lọ" }, { key: "su-kien", label: "Sự kiện" }, { key: "bao-cao", label: "Báo cáo" }];

export default async function Budget({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams;
  const mine = sp.m === "mine", tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "lo";
  const v = buildDemoView(mine ? "MINE" : "FAMILY");
  const b = v.budget;
  const dec = calendarMonth(2026, 12);
  const byCat = Object.entries(summarizeFlow(DEMO_ACCOUNTS, DEMO_TXS, { from: dec.start, to: dec.end, mode: "FAMILY" }).byCategory)
    .map(([k, value]) => ({ name: nameOfCategory(k), value })).filter((d) => d.value > 0).sort((a, c) => c.value - a.value).slice(0, 6);
  const evSpent = DEMO_TXS.filter((t) => t.eventId === DEMO_EVENT.id).reduce((s, t) => s + t.amount, 0);
  const h = v.health;
  return (
    <>
      <h1 className="text-xl font-semibold">Ngân sách</h1>
      <SubTabs base="/preview/ngan-sach" tabs={TABS} active={tab} mine={mine} />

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

      {tab === "su-kien" && (
        <Card>
          <h2 className="font-semibold">{DEMO_EVENT.name}</h2>
          <p className="mt-1 text-sm text-muted">{fmtDay(DEMO_EVENT.from)}/2027 – {fmtDay(DEMO_EVENT.to)}/2027 · quỹ nguồn: Quỹ Tết</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div><p className="text-muted">Đã dành</p><Money amount={DEMO_EVENT.saved} className="font-semibold" /></div>
            <div><p className="text-muted">Đã chi</p><Money amount={evSpent} className="font-semibold text-expense" /></div>
            <div><p className="text-muted">Còn lại</p><Money amount={DEMO_EVENT.saved - evSpent} className="font-semibold text-income" /></div>
          </div>
          <div className="mt-3"><Progress percent={(evSpent * 100) / DEMO_EVENT.budget} label="Đã chi so với ngân sách sự kiện" /></div>
          <p className="mt-1 text-[13px] text-muted">Ngân sách <Money amount={DEMO_EVENT.budget} /> · đã chi {formatPercent(evSpent / DEMO_EVENT.budget)}</p>
        </Card>
      )}

      {tab === "bao-cao" && (
        <>
          <Card>
            <h2 className="font-semibold">Sức khỏe tài chính</h2>
            {h.total === null ? <p className="mt-2">Chưa có thu nhập tháng này</p> : (
              <>
                <p className="mt-1 text-2xl font-semibold">{h.total.toFixed(1).replace(".", ",")}/100 · {h.gradeLabel}</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="text-muted">Quỹ dự phòng đủ dùng {h.runway === null ? "—" : h.runway.toFixed(1).replace(".", ",")} tháng</dt><dd>{pts(h.points.runway)}/40</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Tỷ lệ tiết kiệm {h.savingRate === null ? "—" : formatPercent(h.savingRate)}</dt><dd>{pts(h.points.savingRate)}/35</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Tỷ lệ trả nợ/thu nhập {h.dti === null ? "—" : formatPercent(h.dti)}</dt><dd>{pts(h.points.dti)}/25</dd></div>
                </dl>
                {h.dtiRed && <p className="mt-2 text-sm text-expense">⚠ Trả nợ đang chiếm hơn 35% thu nhập.</p>}
              </>
            )}
          </Card>
          <Card><h2 className="mb-2 font-semibold">Tài sản ròng theo tháng</h2><NetWorthLine data={v.monthly} /></Card>
          <Card><h2 className="mb-2 font-semibold">Thu và chi 6 tháng gần nhất</h2><IncomeExpenseBars data={v.monthly} /></Card>
          <Card><h2 className="mb-2 font-semibold">Chi nhiều nhất tháng này</h2><HBars data={byCat} label="Cơ cấu chi theo danh mục" /></Card>
          <p className="text-center text-xs text-muted">Số liệu T7–T10 là số giả cố định; T11–T12 tính từ giao dịch mẫu.</p>
        </>
      )}
    </>
  );
}
