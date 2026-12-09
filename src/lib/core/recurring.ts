/** Hóa đơn & thu nhập định kỳ — tính ngày đến hạn kế tiếp (thuần, test độc lập). */
import { addMonths, format, getDaysInMonth, parseISO } from "date-fns";

export type Frequency = "MONTHLY" | "QUARTERLY" | "YEARLY";

/** Ngày `day` trong tháng của `base`; tháng ngắn hơn thì lấy ngày cuối tháng (VD: 31 → 28/2). */
function clampDay(base: Date, day: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), Math.min(day, getDaysInMonth(base)));
  return d;
}

/**
 * Ngày đến hạn đầu tiên ≥ hôm nay.
 * MONTHLY: tháng này nếu chưa qua ngày, không thì tháng sau.
 * QUARTERLY: như MONTHLY nhưng bước 3 tháng tính từ tháng `monthOfYear` (mặc định tháng hiện tại).
 * YEARLY: ngày `day` của tháng `monthOfYear`.
 */
export function nextDueOn(today: string, day: number, frequency: Frequency = "MONTHLY", monthOfYear?: number): string {
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new RangeError("day phải từ 1 đến 31");
  const t = parseISO(today);
  const step = frequency === "MONTHLY" ? 1 : frequency === "QUARTERLY" ? 3 : 12;
  const anchorMonth = (monthOfYear ?? t.getMonth() + 1) - 1;
  let candidate = clampDay(new Date(t.getFullYear(), anchorMonth, 1), day);
  // lùi về trước hôm nay rồi tiến dần theo bước để tìm lần đầu ≥ hôm nay
  while (candidate > t) candidate = clampDay(addMonths(new Date(candidate.getFullYear(), candidate.getMonth(), 1), -step), day);
  while (format(candidate, "yyyy-MM-dd") < today) {
    candidate = clampDay(addMonths(new Date(candidate.getFullYear(), candidate.getMonth(), 1), step), day);
  }
  return format(candidate, "yyyy-MM-dd");
}
