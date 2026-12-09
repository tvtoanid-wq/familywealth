"use client";
import { useEffect, useState } from "react";
import { Card, Button } from "@/components/ui";
import { createPinConfig, loadPinConfig, PIN_KEY, PIN_RE, verifyPin, type PinConfig } from "@/lib/pin";

const AFTER = [{ v: 0, t: "Mỗi lần mở lại" }, { v: 1, t: "Sau 1 phút" }, { v: 5, t: "Sau 5 phút" }, { v: 15, t: "Sau 15 phút" }];
const inp = "min-h-11 w-full rounded-xl border border-border bg-card px-3 text-center text-xl tracking-[0.5em] outline-none focus:border-brand";

/** Bật/tắt khóa PIN 4 số. PIN chỉ lưu dạng băm trên máy này; mỗi thiết bị tự đặt PIN riêng. */
export function PinSettings() {
  const [cfg, setCfg] = useState<PinConfig | null>(null);
  const [ready, setReady] = useState(false);
  const [pin, setPin] = useState(""); const [pin2, setPin2] = useState(""); const [cur, setCur] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi mount
  useEffect(() => { setCfg(loadPinConfig(localStorage)); setReady(true); }, []);
  const save = (c: PinConfig | null) => { if (c) localStorage.setItem(PIN_KEY, JSON.stringify(c)); else localStorage.removeItem(PIN_KEY); setCfg(c); };

  async function enable() {
    if (!PIN_RE.test(pin)) return setMsg("PIN gồm đúng 4 chữ số");
    if (pin !== pin2) return setMsg("Hai lần nhập PIN chưa giống nhau");
    save(await createPinConfig(pin, 1)); setPin(""); setPin2(""); setMsg("Đã bật khóa PIN trên máy này.");
  }
  async function disable() {
    if (!cfg || !(await verifyPin(cur, cfg))) return setMsg("PIN hiện tại chưa đúng");
    save(null); setCur(""); setMsg("Đã tắt khóa PIN.");
  }
  async function changeAfter(v: number) { if (cfg) save({ ...cfg, lockAfterMin: v }); }

  if (!ready) return null;
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Khóa PIN (máy này)</h2>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted">PIN chỉ lưu trên máy này (dạng băm), không gửi đi đâu. Đây là khóa tiện lợi, không thay thế khóa màn hình điện thoại.</p>
        {cfg ? (
          <>
            <label className="text-sm text-muted">Khóa lại
              <select className="mt-1 min-h-11 w-full rounded-xl border border-border bg-card px-2 text-[15px]" value={cfg.lockAfterMin} onChange={(e) => void changeAfter(Number(e.target.value))}>
                {AFTER.map((a) => <option key={a.v} value={a.v}>{a.t}</option>)}
              </select>
            </label>
            <input aria-label="PIN hiện tại" inputMode="numeric" maxLength={4} type="password" placeholder="PIN hiện tại" className={inp} value={cur} onChange={(e) => setCur(e.target.value.replace(/\D/g, ""))} />
            <Button variant="danger" onClick={() => void disable()}>Tắt khóa PIN</Button>
          </>
        ) : (
          <>
            <input aria-label="PIN mới" inputMode="numeric" maxLength={4} type="password" placeholder="PIN mới" className={inp} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            <input aria-label="Nhập lại PIN" inputMode="numeric" maxLength={4} type="password" placeholder="Nhập lại" className={inp} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} />
            <Button onClick={() => void enable()}>Bật khóa PIN</Button>
          </>
        )}
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
      </Card>
    </section>
  );
}
