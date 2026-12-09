"use client";
import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { formatVnd, formatVndSigned } from "@/lib/core/money";

const Ctx = createContext<{ hidden: boolean; toggle: () => void }>({ hidden: false, toggle: () => {} });
const KEY = "fw.privacy";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const read = () => localStorage.getItem(KEY) === "1";

/** Chế độ riêng tư: ẩn mọi số tiền (PLAN 6.8). Nhớ lựa chọn trên máy. */
export function PrivacyProvider({ children }: { children: ReactNode }) {
  const hidden = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => { localStorage.setItem(KEY, read() ? "0" : "1"); listeners.forEach((l) => l()); }, []);
  return <Ctx.Provider value={{ hidden, toggle }}>{children}</Ctx.Provider>;
}

export const usePrivacy = () => useContext(Ctx);

export function Money({ amount, signed = false, className = "" }: { amount: number; signed?: boolean; className?: string }) {
  const { hidden } = usePrivacy();
  return <span className={`money whitespace-nowrap ${className}`}>{hidden ? "••••••" : signed ? formatVndSigned(amount) : formatVnd(amount)}</span>;
}

export function PrivacyToggle() {
  const { hidden, toggle } = usePrivacy();
  return (
    <button type="button" onClick={toggle} aria-label={hidden ? "Hiện số tiền" : "Ẩn số tiền"} aria-pressed={hidden}
      className="grid size-11 place-items-center rounded-full text-muted active:bg-card">
      {hidden ? <EyeOff size={22} /> : <Eye size={22} />}
    </button>
  );
}
