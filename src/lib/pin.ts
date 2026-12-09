/** Khóa PIN 4 số (PLAN 6.8): chỉ lưu bản băm PBKDF2 trên thiết bị, không gửi lên máy chủ. Khóa tiện lợi, không thay khóa màn hình. */
export interface PinConfig { hash: string; salt: string; lockAfterMin: number }
export const PIN_KEY = "fw.pin.v1";
export const PIN_RE = /^\d{4}$/;
const ITER = 150_000;

const toHex = (b: ArrayBuffer): string => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(new ArrayBuffer(h.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
};

export async function hashPin(pin: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: ITER }, key, 256));
}
export async function createPinConfig(pin: string, lockAfterMin = 1): Promise<PinConfig> {
  if (!PIN_RE.test(pin)) throw new Error("PIN gồm đúng 4 chữ số");
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  return { salt, hash: await hashPin(pin, salt), lockAfterMin };
}
export async function verifyPin(pin: string, cfg: PinConfig): Promise<boolean> {
  if (!PIN_RE.test(pin)) return false;
  const h = await hashPin(pin, cfg.salt);
  let diff = h.length ^ cfg.hash.length;
  for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (cfg.hash.charCodeAt(i) || 0);
  return diff === 0;
}
export function loadPinConfig(s: Pick<Storage, "getItem">): PinConfig | null {
  try {
    const v = JSON.parse(s.getItem(PIN_KEY) ?? "null");
    return v && typeof v.hash === "string" && typeof v.salt === "string" ? { hash: v.hash, salt: v.salt, lockAfterMin: Number(v.lockAfterMin) || 0 } : null;
  } catch { return null; }
}
/** Có cần khóa lại không: đã rời app ≥ N phút (N=0: khóa ngay mỗi lần quay lại). */
export function shouldRelock(hiddenAt: number | null, now: number, lockAfterMin: number): boolean {
  return hiddenAt !== null && now - hiddenAt >= lockAfterMin * 60_000;
}
/** Số giây phải chờ sau nhiều lần nhập sai (5 lần → 30 giây, 8 lần → 5 phút). */
export function lockoutSeconds(failures: number): number {
  return failures >= 8 ? 300 : failures >= 5 ? 30 : 0;
}
