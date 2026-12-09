/** Ngày dạng chuỗi yyyy-MM-dd, tính thuần theo lịch (không phụ thuộc múi giờ máy). */
export type Ymd = string;

const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidYmd(s: string): boolean {
  const m = RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function toYmd(year: number, month: number, day: number): Ymd {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseYmd(s: Ymd): { y: number; m: number; d: number } {
  const m = RE.exec(s);
  if (!m || !isValidYmd(s)) throw new RangeError(`Ngày không hợp lệ: ${s}`);
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

export function addDays(s: Ymd, n: number): Ymd {
  const { y, m, d } = parseYmd(s);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return toYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Số ngày từ a đến b (b − a). */
export function diffDays(a: Ymd, b: Ymd): number {
  const pa = parseYmd(a), pb = parseYmd(b);
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86_400_000);
}

/** Cộng tháng, ngày vượt quá tháng đích thì lấy ngày cuối tháng (31/01 + 1 → 28/02). */
export function addMonths(s: Ymd, n: number): Ymd {
  const { y, m, d } = parseYmd(s);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12), nm = (idx % 12 + 12) % 12 + 1;
  return toYmd(ny, nm, Math.min(d, daysInMonth(ny, nm)));
}
