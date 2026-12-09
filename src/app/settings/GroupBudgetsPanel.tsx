"use client";
import { useState, useTransition } from "react";
import { Card, Button } from "@/components/ui";
import { CATEGORY_GROUPS } from "@/lib/core/category-groups";
import { formatVndTyping, parseVndInput } from "@/lib/core/money";
import { saveGroupBudgetsAction } from "./group-budget-actions";

/** Ngân sách tháng theo nhóm danh mục (chỉ người quản lý). Để trống = không đặt ngân sách. */
export function GroupBudgetsPanel({ initial }: { initial: Record<string, number> }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(CATEGORY_GROUPS.map((g) => [g.key, initial[g.key] ? formatVndTyping(String(initial[g.key])) : ""])));
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function save() {
    const out: Record<string, number | null> = {};
    for (const g of CATEGORY_GROUPS) {
      const t = v[g.key].trim();
      if (!t) { out[g.key] = null; continue; }
      const n = parseVndInput(t);
      if (n === null) { setMsg(`“${g.name}”: số tiền chưa hợp lệ`); return; }
      out[g.key] = n;
    }
    start(async () => { const r = await saveGroupBudgetsAction(out); setMsg(r.ok ? "Đã lưu ngân sách." : r.error ?? "Chưa lưu được"); });
  }
  return (
    <section id="ngan-sach-nhom" className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Ngân sách theo nhóm (mỗi tháng)</h2>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted">Dùng cho báo cáo “Chi theo từng loại so với ngân sách”. Để trống nếu không đặt.</p>
        {CATEGORY_GROUPS.map((g) => (
          <label key={g.key} className="block text-sm">
            <span className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: g.color }} aria-hidden />{g.name}</span>
            <input inputMode="numeric" placeholder="Không đặt" value={v[g.key]} onChange={(e) => setV((s) => ({ ...s, [g.key]: formatVndTyping(e.target.value) }))}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-right text-[15px] outline-none focus:border-brand" />
          </label>
        ))}
        <Button disabled={pending} onClick={save}>{pending ? "Đang lưu…" : "Lưu ngân sách"}</Button>
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
      </Card>
    </section>
  );
}
