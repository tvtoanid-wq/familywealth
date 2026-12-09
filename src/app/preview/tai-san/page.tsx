import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { HBars } from "@/components/app/Charts";
import { Progress, SectionTitle, SubTabs, fmtDay } from "@/components/app/parts";
import { ACCOUNT_TYPES, type AccountType } from "@/lib/core/accounts";
import { DEMO_LOAN, DEMO_TODAY, buildDemoView, type DemoAccount } from "@/lib/mock/demo";
import { formatPercent } from "@/lib/core/money";
import { nextInstallment, remainingPrincipal, summarizeLoan } from "@/lib/core/loans";
import { unrealizedPnL } from "@/lib/core/valuation";

const TABS = [{ key: "tai-san", label: "Tài sản" }, { key: "muc-tieu", label: "Mục tiêu" }, { key: "cong-no", label: "Công nợ" }];
const STATUS: Record<string, { text: string; cls: string }> = {
  COMPLETED: { text: "✓ Hoàn thành", cls: "text-income" }, ON_TRACK: { text: "Đúng tiến độ", cls: "text-income" },
  BEHIND: { text: "⚠ Chậm tiến độ", cls: "text-warning" }, OVERDUE: { text: "⚠ Quá hạn", cls: "text-expense" },
};

export default async function Assets({ searchParams }: { searchParams: Promise<{ m?: string; tab?: string }> }) {
  const sp = await searchParams;
  const mine = sp.m === "mine", tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "tai-san";
  const v = buildDemoView(mine ? "MINE" : "FAMILY");
  const value = (a: DemoAccount) => v.valuations[a.id as keyof typeof v.valuations] ?? v.balances.money[a.id] ?? 0;
  const groups = new Map<AccountType, DemoAccount[]>();
  for (const a of v.visible) groups.set(a.type, [...(groups.get(a.type) ?? []), a]);
  const assetGroups = [...groups].filter(([t]) => !ACCOUNT_TYPES[t].liability);
  const chart = assetGroups.map(([t, list]) => ({ name: ACCOUNT_TYPES[t].label, value: Math.max(list.reduce((s, a) => s + value(a), 0), 0) })).filter((d) => d.value > 0);
  const sched = summarizeLoan(DEMO_LOAN), next = nextInstallment(DEMO_LOAN, 12)!;
  const left = remainingPrincipal(DEMO_LOAN, 12, 90_000_000);
  return (
    <>
      <h1 className="text-xl font-semibold">Tài sản</h1>
      <SubTabs base="/preview/tai-san" tabs={TABS} active={tab} mine={mine} />

      {tab === "tai-san" && (
        <>
          <Card className="text-center"><p className="text-sm text-muted">Tổng tài sản</p><p className="text-3xl font-semibold"><Money amount={v.nw.assets} /></p>
            <p className="mt-1 text-sm text-muted">Nợ phải trả <Money amount={v.nw.debts} className="font-medium text-expense" /></p></Card>
          <Card><h2 className="mb-2 font-semibold">Cơ cấu tài sản theo loại</h2><HBars data={chart} label="Cơ cấu tài sản theo loại" /></Card>
          {[...groups].map(([t, list]) => (
            <section key={t}>
              <SectionTitle>{ACCOUNT_TYPES[t].label}</SectionTitle>
              <Card className="mt-1 divide-y divide-border py-1">
                {list.map((a) => {
                  const pnl = a.type === "GOLD" ? unrealizedPnL(value(a), v.balances.money[a.id]) : null;
                  return (
                    <div key={a.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                      <span className="min-w-0"><span className="block truncate font-medium">{a.name}</span><span className="block truncate text-[13px] text-muted">{a.place}{a.scope === "PRIVATE" ? " · Riêng" : ""}</span></span>
                      <span className="shrink-0 text-right"><Money amount={value(a)} className={`block font-semibold ${value(a) < 0 ? "text-expense" : ""}`} />
                        {pnl && <span className="text-[13px] text-income">Lãi <Money amount={pnl.amount} signed />{pnl.percent !== null && ` (${formatPercent(pnl.percent)})`}</span>}</span>
                    </div>
                  );
                })}
              </Card>
            </section>
          ))}
          <p className="text-center text-xs text-muted">Sổ tiết kiệm chỉ tính tiền gốc; vàng tính theo giá hiện hành 8.600.000 ₫/chỉ (nhập tay).</p>
        </>
      )}

      {tab === "muc-tieu" && v.goals.map((g) => {
        const st = STATUS[g.status];
        return (
          <Card key={g.id}>
            <div className="flex items-baseline justify-between gap-2"><h2 className="font-semibold">{g.name}</h2><span className={`text-sm font-medium ${st.cls}`}>{st.text}</span></div>
            <p className="mt-1 text-sm text-muted">{g.via} · hạn {fmtDay(g.deadline)}/{g.deadline.slice(0, 4)}</p>
            <div className="mt-3"><Progress percent={(g.current * 100) / g.target} tone="bg-brand" label={`Tiến độ ${g.name}`} /></div>
            <p className="mt-2 text-sm"><Money amount={g.current} className="font-semibold" /> / <Money amount={g.target} /> ({formatPercent(g.current / g.target)})</p>
            {g.status !== "COMPLETED" && <p className="mt-1 text-sm text-muted">Cần góp mỗi tháng <Money amount={g.need} className="font-semibold text-fg" /> trong {g.monthsLeft} tháng còn lại.</p>}
          </Card>
        );
      })}

      {tab === "cong-no" && (
        <>
          <Card>
            <h2 className="font-semibold">Vay mua xe · VPBank</h2>
            <p className="mt-1 text-sm text-muted">Trả đều hằng tháng, 36 kỳ, lãi 9,5%/năm</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted">Dư nợ gốc còn lại</p><Money amount={left} className="text-lg font-semibold text-expense" /></div>
              <div><p className="text-muted">Kỳ tới ({fmtDay(next.dueOn)})</p><Money amount={next.payment} className="text-lg font-semibold" /></div>
              <div><p className="text-muted">Trong đó lãi</p><Money amount={next.interest} /></div>
              <div><p className="text-muted">Tổng lãi cả khoản</p><Money amount={sched.totalInterest} /></div>
            </div>
            <div className="mt-3"><Progress percent={((90_000_000 - left) * 100) / 90_000_000} tone="bg-income" label="Đã trả gốc" /></div>
            <p className="mt-1 text-[13px] text-muted">Đã trả {12}/36 kỳ · hôm nay {fmtDay(DEMO_TODAY)}/12</p>
          </Card>
          <Card>
            <h2 className="font-semibold">Phải thu</h2>
            <div className="mt-2 flex items-center justify-between"><span>anh Nam · ứng hộ sửa xe</span><Money amount={v.balances.money.recv} className="font-semibold text-income" /></div>
            <p className="mt-1 text-[13px] text-muted">Khi anh Nam trả, chạm “Thu hồi”. Nếu không đòi được, chạm “Xóa nợ” (ghi thành khoản chi).</p>
          </Card>
          <Card>
            <h2 className="font-semibold">Thẻ tín dụng</h2>
            <div className="mt-2 flex items-center justify-between"><span>Thẻ của vợ · Techcombank</span><Money amount={-v.balances.money["w-card"]} className="font-semibold text-expense" /></div>
            <p className="mt-1 text-[13px] text-muted">Hạn thanh toán 12/12.</p>
          </Card>
        </>
      )}
    </>
  );
}
