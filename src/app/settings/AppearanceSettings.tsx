"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui";

type Theme = "system" | "light" | "dark";
function applyAttr(name: "theme" | "text", value: string | null) {
  const el = document.documentElement;
  if (value) el.setAttribute(`data-${name}`, value); else el.removeAttribute(`data-${name}`);
}
const THEMES: { v: Theme; t: string }[] = [{ v: "system", t: "Theo máy" }, { v: "light", t: "Sáng" }, { v: "dark", t: "Tối" }];

/** Giao diện Sáng/Tối/Theo máy và Chữ lớn; lưu trên từng máy. */
export function AppearanceSettings() {
  const [theme, setTheme] = useState<Theme>("system");
  const [large, setLarge] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi mount
  useEffect(() => { const t = localStorage.getItem("fw.theme"); setTheme(t === "light" || t === "dark" ? t : "system"); setLarge(localStorage.getItem("fw.text") === "large"); }, []);

  const pickTheme = (v: Theme) => {
    setTheme(v);
    if (v === "system") { localStorage.removeItem("fw.theme"); applyAttr("theme", null); }
    else { localStorage.setItem("fw.theme", v); applyAttr("theme", v); }
  };
  const toggleLarge = (on: boolean) => {
    setLarge(on);
    if (on) { localStorage.setItem("fw.text", "large"); applyAttr("text", "large"); }
    else { localStorage.removeItem("fw.text"); applyAttr("text", null); }
  };
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Giao diện (máy này)</h2>
      <Card className="flex flex-col gap-3">
        <div role="group" aria-label="Chủ đề" className="flex gap-2">
          {THEMES.map((x) => (
            <button key={x.v} type="button" aria-pressed={theme === x.v} onClick={() => pickTheme(x.v)}
              className={`min-h-11 flex-1 rounded-xl border text-[15px] ${theme === x.v ? "border-brand bg-brand/10 font-medium text-brand" : "border-border bg-card text-muted"}`}>{x.t}</button>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" className="size-5" checked={large} onChange={(e) => toggleLarge(e.target.checked)} />Chữ lớn (dễ đọc hơn)</label>
      </Card>
    </section>
  );
}
