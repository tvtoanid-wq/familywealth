import Link from "next/link";
import { Card } from "@/components/ui";
import { Money } from "./Privacy";
import type { JarColor, JarStatus } from "@/lib/core/jars";

export const fmtDay = (ymd: string) => ymd.slice(8) + "/" + ymd.slice(5, 7);

export function SectionTitle({ children, href, action }: { children: React.ReactNode; href?: string; action?: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="text-base font-semibold">{children}</h2>
      {href && <Link href={href} className="min-h-11 content-center text-sm text-brand">{action ?? "Xem tất cả"}</Link>}
    </div>
  );
}

export type { TxNames as Names } from "./TxItem";

export { TxRow } from "./TxItem";

const JAR_TONE: Record<JarColor, { bar: string; label: string }> = {
  GREEN: { bar: "bg-income", label: "Ổn" },
  YELLOW: { bar: "bg-warning", label: "Gần hết" },
  RED: { bar: "bg-expense", label: "Vượt mức" },
};

export function JarCard({ j, compact = false }: { j: JarStatus; compact?: boolean }) {
  const noBudget = j.budget === 0;
  const tone = noBudget ? { bar: "bg-border", label: "Chưa có ngân sách" } : JAR_TONE[j.color];
  const pct = j.percentUsed === null ? 0 : Math.min(j.percentUsed, 100);
  const fast = !noBudget && j.color === "GREEN" && j.burnLevel !== null && j.burnLevel !== "NORMAL";
  const burn = noBudget ? null : j.burnLevel === "RED" ? "Tốc độ chi tiêu: rất nhanh" : j.burnLevel === "YELLOW" ? "Tốc độ chi tiêu: hơi nhanh" : null;
  return (
    <Card className={compact ? "p-3" : ""}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-medium">{j.name}</h3>
        <span className="text-sm font-medium">{j.percentUsed === null ? "—" : `${Math.round(j.percentUsed)}%`} · {fast ? "Chi nhanh" : tone.label}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`Đã dùng ${j.name}`}>
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">Còn <Money amount={j.remaining} className="font-medium text-fg" /> / <Money amount={j.budget} /></p>
      {burn && <p className="mt-1 text-[13px] text-warning">⚠ {burn}</p>}
    </Card>
  );
}

export function SubTabs({ base, tabs, active, mine }: { base: string; tabs: { key: string; label: string }[]; active: string; mine: boolean }) {
  return (
    <div role="tablist" className="flex rounded-xl border border-border bg-card p-1">
      {tabs.map((t) => (
        <Link key={t.key} role="tab" aria-selected={active === t.key} href={`${base}?tab=${t.key}${mine ? "&m=mine" : ""}`}
          className={`flex min-h-10 flex-1 items-center justify-center rounded-lg text-sm font-medium ${active === t.key ? "bg-brand text-white" : "text-muted"}`}>{t.label}</Link>
      ))}
    </div>
  );
}

export function Progress({ percent, tone = "bg-brand", label }: { percent: number; tone?: string; label: string }) {
  const p = Math.min(Math.max(percent, 0), 100);
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${p}%` }} />
    </div>
  );
}
