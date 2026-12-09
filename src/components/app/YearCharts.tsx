"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import { usePrivacy } from "./Privacy";
import { formatVnd } from "@/lib/core/money";
import { INCOME_GROUP_LABEL, type IncomeGroup, type MonthPoint } from "@/lib/core/reports";
import { JAR_CODES, JAR_NAMES } from "@/lib/core/jars";

const JAR_COLORS = ["#4F46E5", "#059669", "#D97706", "#0891B2", "#DB2777", "#7C3AED"];
const INCOME_COLORS: Record<IncomeGroup, string> = { SALARY: "#059669", BONUS: "#D97706", CONTRIB: "#4F46E5", OTHER: "#64748B" };
const GROUPS: IncomeGroup[] = ["SALARY", "BONUS", "CONTRIB", "OTHER"];
const TABS = [{ key: "tc", label: "Thu và chi" }, { key: "chi", label: "Chi theo nhóm" }, { key: "thu", label: "Thu theo loại" }] as const;
type Tab = (typeof TABS)[number]["key"];

const short = (v: number) => (Math.abs(v) >= 1e6 ? `${Math.round(v / 1e6)} tr` : `${Math.round(v / 1e3)} k`);
const axis = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;

export function YearCharts({ data, year, showJars }: { data: MonthPoint[]; year: number; showJars: boolean }) {
  const [tab, setTab] = useState<Tab>("tc");
  const { hidden } = usePrivacy();
  const tabs = showJars ? TABS : TABS.filter((t) => t.key !== "chi");
  const rows = data.map((p) => ({
    m: p.label, Thu: p.income, Chi: p.expense,
    ...Object.fromEntries(JAR_CODES.map((c) => [JAR_NAMES[c], p.byJar[c]])),
    ...Object.fromEntries(GROUPS.map((g) => [INCOME_GROUP_LABEL[g], p.incomeByGroup[g]])),
  }));
  const series: { key: string; color: string; stack?: string }[] =
    tab === "tc" ? [{ key: "Thu", color: "var(--income)" }, { key: "Chi", color: "var(--expense)" }]
    : tab === "chi" ? JAR_CODES.map((c, i) => ({ key: JAR_NAMES[c], color: JAR_COLORS[i], stack: "a" }))
    : GROUPS.map((g) => ({ key: INCOME_GROUP_LABEL[g], color: INCOME_COLORS[g], stack: "a" }));
  const total = data.reduce((s, p) => s + (tab === "thu" ? p.income : p.expense), 0);
  const totalIncome = data.reduce((s, p) => s + p.income, 0), totalExpense = data.reduce((s, p) => s + p.expense, 0);

  return (
    <Card>
      <div className="flex items-baseline justify-between"><h2 className="font-semibold">Thu chi năm {year}</h2>
        <span className="text-[13px] text-muted">{tab === "tc" ? "Thu − Chi" : tab === "chi" ? "Tổng chi" : "Tổng thu"}: {hidden ? "••••••" : formatVnd(tab === "tc" ? totalIncome - totalExpense : total)}</span></div>
      <div role="tablist" className="mt-2 flex rounded-xl bg-bg p-1">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={`min-h-10 flex-1 rounded-lg px-1 text-[13px] font-medium ${tab === t.key ? "bg-brand text-white" : "text-muted"}`}>{t.label}</button>
        ))}
      </div>
      <div role="img" aria-label={`Biểu đồ ${tabs.find((t) => t.key === tab)?.label} theo tháng năm ${year}`} className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: 0, right: 4, top: 4 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="m" {...axis} interval={0} tick={{ fontSize: 11 }} />
            <YAxis width={44} tickFormatter={(v) => (hidden ? "" : short(Number(v)))} {...axis} />
            <Tooltip formatter={(v) => (hidden ? "••••••" : formatVnd(Number(v)))} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
            {series.map((s) => <Bar key={s.key} dataKey={s.key} stackId={s.stack} fill={s.color} radius={s.stack ? 0 : [3, 3, 0, 0]} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
        {series.map((s) => <li key={s.key} className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: s.color }} aria-hidden />{s.key}</li>)}
      </ul>
    </Card>
  );
}
