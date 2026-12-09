/** Kỳ ngân sách (ngày bắt đầu 1–28) và tháng dương lịch cho báo cáo (PLAN 6.3, PER-01/02). */
import { addDays, addMonths, daysInMonth, diffDays, parseYmd, toYmd, type Ymd } from "./ymd";

export interface Period {
  start: Ymd;
  /** Ngày cuối kỳ (tính cả ngày đó). */
  end: Ymd;
}

export function isValidStartDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= 28;
}

/** Kỳ ngân sách chứa ngày `date`. startDay = 1 → đúng tháng dương lịch. */
export function budgetPeriodFor(date: Ymd, startDay: number): Period {
  if (!isValidStartDay(startDay)) throw new RangeError("Ngày bắt đầu kỳ phải từ 1 đến 28");
  const { y, m, d } = parseYmd(date);
  const startMonthFirst = d >= startDay ? toYmd(y, m, 1) : addMonths(toYmd(y, m, 1), -1);
  const sm = parseYmd(startMonthFirst);
  const start = toYmd(sm.y, sm.m, startDay);
  const end = addDays(addMonths(start, 1), -1);
  return { start, end };
}

/** Kỳ ngay trước/sau một kỳ. */
export function shiftPeriod(p: Period, months: number): Period {
  const start = addMonths(p.start, months);
  return { start, end: addDays(addMonths(start, 1), -1) };
}

/** Tháng dương lịch (báo cáo, snapshot, điểm sức khỏe) — month 1–12. */
export function calendarMonth(year: number, month: number): Period {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError("Tháng phải từ 1 đến 12");
  return { start: toYmd(year, month, 1), end: toYmd(year, month, daysInMonth(year, month)) };
}

export function inPeriod(date: Ymd, p: Period): boolean {
  return date >= p.start && date <= p.end;
}

export function periodDays(p: Period): number {
  return diffDays(p.start, p.end) + 1;
}

/** Ngày thứ mấy của kỳ (1 = ngày đầu), kẹp trong [1, số ngày của kỳ]. */
export function dayOfPeriod(date: Ymd, p: Period): number {
  return Math.min(Math.max(diffDays(p.start, date) + 1, 1), periodDays(p));
}

/** Số ngày còn lại của kỳ, tính cả hôm nay (tối thiểu 1 khi còn trong kỳ; 0 nếu đã qua kỳ). */
export function daysLeftInPeriod(today: Ymd, p: Period): number {
  if (today > p.end) return 0;
  return diffDays(today < p.start ? p.start : today, p.end) + 1;
}

/** Tên kỳ theo tháng kết thúc kỳ (VD: kỳ 10/11–09/12 → "12/2026"). */
export function periodLabel(p: Period): string {
  const { y, m } = parseYmd(p.end);
  return `${String(m).padStart(2, "0")}/${y}`;
}
