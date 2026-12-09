"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Delete, Lock } from "lucide-react";
import { loadPinConfig, lockoutSeconds, shouldRelock, verifyPin, type PinConfig } from "@/lib/pin";

/** Màn khóa PIN: khóa khi mở app và khi quay lại sau N phút. Nội dung không render khi đang khóa. */
export function PinGate({ children }: { children: ReactNode }) {
  const [cfg, setCfg] = useState<PinConfig | null | undefined>(undefined);
  const [locked, setLocked] = useState(true);
  const [digits, setDigits] = useState("");
  const [fails, setFails] = useState(0);
  const [wait, setWait] = useState(0);
  const [err, setErr] = useState(false);
  const hiddenAt = useRef<number | null>(null);

  useEffect(() => {
    const c = loadPinConfig(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc cấu hình từ localStorage sau khi mount
    setCfg(c); setLocked(!!c);
    const onVis = () => {
      const c2 = loadPinConfig(localStorage);
      if (document.visibilityState === "hidden") hiddenAt.current = Date.now();
      else if (c2 && shouldRelock(hiddenAt.current, Date.now(), c2.lockAfterMin)) { setCfg(c2); setLocked(true); setDigits(""); }
      else if (!c2) { setCfg(null); setLocked(false); }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const press = useCallback(async (d: string) => {
    if (!cfg || wait > 0) return;
    const next = (digits + d).slice(0, 4);
    setDigits(next); setErr(false);
    if (next.length < 4) return;
    if (await verifyPin(next, cfg)) { setLocked(false); setFails(0); setDigits(""); return; }
    const f = fails + 1;
    setFails(f); setErr(true); setDigits(""); setWait(lockoutSeconds(f));
  }, [cfg, digits, fails, wait]);

  if (cfg === undefined) return <div className="min-h-dvh" aria-busy="true" />;
  if (!cfg || !locked) return <>{children}</>;
  return (
    <div className="mx-auto flex min-h-dvh max-w-xs flex-col items-center justify-center gap-6 px-6" role="dialog" aria-label="Nhập PIN để mở">
      <Lock size={36} className="text-brand" aria-hidden />
      <h1 className="text-lg font-semibold">Nhập PIN để mở</h1>
      <div className="flex gap-3" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={`size-4 rounded-full border-2 border-brand ${i < digits.length ? "bg-brand" : ""}`} />)}</div>
      <p className="min-h-5 text-sm text-expense" role="status">{wait > 0 ? `Sai nhiều lần — thử lại sau ${wait} giây` : err ? "PIN chưa đúng" : ""}</p>
      <div className="grid w-full grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => press(d)} className="min-h-14 rounded-2xl bg-card text-2xl font-medium active:bg-border">{d}</button>)}
        <span />
        <button type="button" onClick={() => press("0")} className="min-h-14 rounded-2xl bg-card text-2xl font-medium active:bg-border">0</button>
        <button type="button" aria-label="Xóa số cuối" onClick={() => setDigits((x) => x.slice(0, -1))} className="grid min-h-14 place-items-center rounded-2xl text-muted active:bg-card"><Delete size={24} /></button>
      </div>
      <p className="text-center text-xs text-muted">Khóa PIN chỉ là khóa tiện lợi, không thay thế khóa màn hình điện thoại.</p>
    </div>
  );
}
