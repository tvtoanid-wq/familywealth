"use client";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePrivacy } from "./Privacy";
import { formatVnd } from "@/lib/core/money";

const short = (v: number) => (Math.abs(v) >= 1e9 ? `${(v / 1e9).toFixed(1)} tỷ` : Math.abs(v) < 1e6 ? `${Math.round(v / 1e3)} k` : `${Math.round(v / 1e6)} tr`).replace(".", ",");

function useFmt() {
  const { hidden } = usePrivacy();
  return { hidden, tick: (v: number) => (hidden ? "" : short(v)), tip: (v: unknown) => (hidden ? "••••••" : formatVnd(Number(v))) };
}

const axis = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;

export function NetWorthLine({ data }: { data: { m: string; ts: number }[] }) {
  const f = useFmt();
  return (
    <div role="img" aria-label="Biểu đồ tài sản ròng theo tháng" className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="m" {...axis} /><YAxis width={52} tickFormatter={f.tick} {...axis} domain={["auto", "auto"]} />
          <Tooltip formatter={(v) => f.tip(v)} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
          <Line type="monotone" dataKey="ts" name="Tài sản ròng" stroke="var(--brand)" strokeWidth={3} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncomeExpenseBars({ data }: { data: { m: string; thu: number; chi: number }[] }) {
  const f = useFmt();
  return (
    <div role="img" aria-label="Biểu đồ thu và chi 6 tháng gần nhất" className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="m" {...axis} /><YAxis width={44} tickFormatter={f.tick} {...axis} />
          <Tooltip formatter={(v) => f.tip(v)} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
          <Bar dataKey="thu" name="Thu" fill="var(--income)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="chi" name="Chi" fill="var(--expense)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Cột ngang (cơ cấu chi theo Lọ, cơ cấu tài sản). */
export function HBars({ data, label }: { data: { name: string; value: number; color?: string }[]; label: string }) {
  const f = useFmt();
  return (
    <div role="img" aria-label={label} style={{ height: Math.max(data.length * 40 + 16, 80) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 48 }}>
          <XAxis type="number" hide domain={[0, "dataMax"]} /><YAxis type="category" dataKey="name" width={118} {...axis} />
          <Tooltip formatter={(v) => f.tip(v)} cursor={{ fill: "var(--border)", opacity: 0.4 }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
          <Bar dataKey="value" name="Số tiền" radius={4} barSize={18}>
            {data.map((d) => <Cell key={d.name} fill={d.color ?? "var(--brand)"} />)}
            <LabelList dataKey="value" position="right" formatter={(v) => (f.hidden ? "" : short(Number(v)))} fill="var(--fg)" fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
