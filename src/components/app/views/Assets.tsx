import Link from "next/link";
import { Card } from "@/components/ui";
import { Money } from "@/components/app/Privacy";
import { HBars } from "@/components/app/Charts";
import { Progress, SectionTitle, SubTabs, fmtDay } from "@/components/app/parts";
import { ACCOUNT_TYPES, type AccountType } from "@/lib/core/accounts";
import { formatPercent } from "@/lib/core/money";
import { unrealizedPnL } from "@/lib/core/valuation";
import type { View, ViewAccount } from "@/lib/core/view";

const TABS = [{ key: "tai-san", label: "Tài sản" }, { key: "muc-tieu", label: "Mục tiêu" }, { key: "cong-no", label: "Công nợ" }];
const STATUS: Record<string, { text: string; cls: string }> = {
  COMPLETED: { text: "✓ Hoàn thành", cls: "text-income" }, ON_TRACK: { text: "Đúng tiến độ", cls: "text-income" },
  BEHIND: { text: "⚠ Chậm tiến độ", cls: "text-warning" }, OVERDUE: { text: "⚠ Quá hạn", cls: "text-expense" },
};

export function AssetsView({ v, mine, base, tab: rawTab, today, addHref }: { v: View; mine: boolean; base: string; tab?: string; today: string; addHref?: string }) {
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : "tai-san";
  const value = (a: ViewAccount) => v.valuations[a.id] ?? v.balances.money[a.id] ?? 0;
  const groups = new Map<AccountType, ViewAccount[]>();
  for (const a of v.visible) groups.set(a.type, [...(groups.get(a.type) ?? []), a]);
  const assetGroups = [...groups].filter(([t]) => !ACCOUNT_TYPES[t].liability);
  const chart = assetGroups.map(([t, list]) => ({ name: ACCOUNT_TYPES[t].label, value: Math.max(list.reduce((s, a) => s + value(a), 0), 0) })).filter((d) => d.value > 0);
  const receivables = v.visible.filter((a) => a.type === "RECEIVABLE");
  const cards = v.visible.filter((a) => a.type === "CREDIT_CARD");
  const nameOf = (id: string) => v.visible.find((a) => a.id === id);
  return (
    <>
      <h1 className="text-xl font-semibold">Tài sản</h1>
      <SubTabs base={`${base}/tai-san`} tabs={TABS} active={tab} mine={mine} />

      {tab === "tai-san" && (
        <>
          <Card className="text-center"><p className="text-sm text-muted">Tổng tài sản</p><p className="text-3xl font-semibold"><Money amount={v.nw.assets} /></p>
            <p className="mt-1 text-sm text-muted">Nợ phải trả <Money amount={v.nw.debts} className="font-medium text-expense" /></p></Card>
          {chart.length > 0 && <Card><h2 className="mb-2 font-semibold">Cơ cấu tài sản theo loại</h2><HBars data={chart} label="Cơ cấu tài sản theo loại" /></Card>}
          {v.visible.length === 0 && <Card className="text-center"><p className="font-medium">Chưa có tài khoản</p><p className="mt-1 text-sm text-muted">Thêm ví, tài khoản ngân hàng, sổ tiết kiệm… để bắt đầu.</p></Card>}
          {[...groups].map(([t, list]) => (
            <section key={t}>
              <SectionTitle>{ACCOUNT_TYPES[t].label}</SectionTitle>
              <Card className="mt-1 divide-y divide-border py-1">
                {list.map((a) => {
                  const cost = v.balances.money[a.id] ?? 0;
                  const pnl = v.valuations[a.id] !== undefined && cost > 0 ? unrealizedPnL(value(a), cost) : null;
                  return (
                    <div key={a.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                      <span className="min-w-0"><span className="block truncate font-medium">{a.name}</span><span className="block truncate text-[13px] text-muted">{a.place}{a.scope === "PRIVATE" ? " · Riêng" : ""}</span></span>
                      <span className="shrink-0 text-right"><Money amount={value(a)} className={`block font-semibold ${value(a) < 0 ? "text-expense" : ""}`} />
                        {pnl && <span className={`text-[13px] ${pnl.amount >= 0 ? "text-income" : "text-expense"}`}>{pnl.amount >= 0 ? "Lãi" : "Lỗ"} <Money amount={pnl.amount} signed />{pnl.percent !== null && ` (${formatPercent(Math.abs(pnl.percent))})`}</span>}</span>
                    </div>
                  );
                })}
              </Card>
            </section>
          ))}
          {addHref && <Link href={addHref} className="grid min-h-11 place-items-center rounded-xl border border-dashed border-border text-sm font-medium text-brand">+ Thêm tài khoản</Link>}
          <p className="text-center text-xs text-muted">Sổ tiết kiệm chỉ tính tiền gốc. Tài sản có định giá (vàng, cổ phiếu…) tính theo giá hiện hành bạn nhập.</p>
        </>
      )}

      {tab === "muc-tieu" && (
        <>
          {v.goals.length === 0 && <Card className="text-center"><p className="font-medium">Chưa có mục tiêu</p><p className="mt-1 text-sm text-muted">Ví dụ “Quỹ Tết”, “Du lịch hè”. Tính năng tạo mục tiêu sẽ có ở bản sau.</p></Card>}
          {v.goals.map((g) => {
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
        </>
      )}

      {tab === "cong-no" && (
        <>
          {v.loans.length === 0 && receivables.length === 0 && cards.length === 0 && <Card className="text-center"><p className="font-medium">Không có công nợ</p></Card>}
          {v.loans.map((l) => {
            const a = nameOf(l.accountId);
            return (
              <Card key={l.accountId}>
                <h2 className="font-semibold">{a?.name ?? "Khoản vay"}</h2>
                <p className="mt-1 text-sm text-muted">{l.method === "ANNUITY" ? "Trả đều hằng tháng" : l.method === "EQUAL_PRINCIPAL" ? "Gốc đều" : "Lịch tự nhập"} · {l.months} kỳ · lãi {String(l.annualRatePct).replace(".", ",")}%/năm</p>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted">Dư nợ gốc còn lại</p><Money amount={l.left} className="text-lg font-semibold text-expense" /></div>
                  {l.next && <div><p className="text-muted">Kỳ tới ({fmtDay(l.next.dueOn)})</p><Money amount={l.next.payment} className="text-lg font-semibold" /></div>}
                  {l.next && <div><p className="text-muted">Trong đó lãi</p><Money amount={l.next.interest} /></div>}
                  {l.rows.length > 0 && <div><p className="text-muted">Tổng lãi cả khoản</p><Money amount={l.totalInterest} /></div>}
                </div>
                {l.principal > 0 && <div className="mt-3"><Progress percent={((l.principal - l.left) * 100) / l.principal} tone="bg-income" label="Đã trả gốc" /></div>}
                <p className="mt-1 text-[13px] text-muted">Đã trả {l.paid}/{l.months} kỳ · hôm nay {fmtDay(today)}/{today.slice(5, 7)}</p>
              </Card>
            );
          })}
          {receivables.map((a) => (
            <Card key={a.id}>
              <h2 className="font-semibold">Phải thu</h2>
              <div className="mt-2 flex items-center justify-between gap-3"><span className="min-w-0 truncate">{a.name} · {a.place}</span><Money amount={v.balances.money[a.id] ?? 0} className="font-semibold text-income" /></div>
            </Card>
          ))}
          {cards.map((a) => (
            <Card key={a.id}>
              <h2 className="font-semibold">Thẻ tín dụng</h2>
              <div className="mt-2 flex items-center justify-between gap-3"><span className="min-w-0 truncate">{a.name} · {a.place}</span><Money amount={-(v.balances.money[a.id] ?? 0)} className="font-semibold text-expense" /></div>
            </Card>
          ))}
        </>
      )}
    </>
  );
}
