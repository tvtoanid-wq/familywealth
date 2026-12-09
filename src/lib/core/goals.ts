/** Mục tiêu tích lũy: cần góp/tháng, trạng thái tiến độ (PLAN 6.6; GOAL-01..03). */
import { ceilDiv } from "./rounding";
import { addMonths, diffDays, type Ymd } from "./ymd";

export type GoalStatus = "COMPLETED" | "ON_TRACK" | "BEHIND" | "OVERDUE";
export const GOAL_ON_TRACK_PERCENT = 95; // [Giả định D-62]

/** Số tháng còn lại tới hạn (nguyên tháng; còn ngày lẻ vẫn tính tối thiểu 1; quá hạn = 0). */
export function monthsLeft(today: Ymd, deadline: Ymd): number {
  if (deadline < today) return 0;
  let n = 0;
  while (addMonths(today, n + 1) <= deadline) n++;
  return Math.max(n, 1);
}

/** Cần góp mỗi tháng = phần còn thiếu ÷ số tháng còn lại, làm tròn LÊN 1.000đ (GOAL-01). Quá hạn: góp hết trong 1 tháng. */
export function monthlyNeed(target: number, current: number, months: number): number {
  const remaining = Math.max(target - current, 0);
  if (remaining === 0) return 0;
  return ceilDiv(remaining, Math.max(months, 1) * 1000) * 1000;
}

export function goalProgressPercent(target: number, current: number): number {
  return target > 0 ? (current * 100) / target : 0;
}

/**
 * Trạng thái: Hoàn thành (≥100%) · Quá hạn (hết hạn chưa đủ) · Đúng tiến độ (đạt ≥ 95% mức lẽ ra phải có theo đường thẳng
 * từ ngày bắt đầu đến hạn) · Chậm tiến độ.
 */
export function goalStatus(p: { target: number; current: number; startOn: Ymd; deadline: Ymd; today: Ymd }): GoalStatus {
  if (p.current >= p.target) return "COMPLETED";
  if (p.today > p.deadline) return "OVERDUE";
  const total = Math.max(diffDays(p.startOn, p.deadline), 1);
  const elapsed = Math.min(Math.max(diffDays(p.startOn, p.today), 0), total);
  // current ≥ 95% × target × elapsed / total, so sánh bằng BigInt để không sai số
  const lhs = BigInt(p.current) * BigInt(total) * BigInt(100);
  const rhs = BigInt(GOAL_ON_TRACK_PERCENT) * BigInt(p.target) * BigInt(elapsed);
  return lhs >= rhs ? "ON_TRACK" : "BEHIND";
}

/** Số đã có của mục tiêu: nạp thẳng vào TK riêng (ACCOUNT) + dành riêng (EARMARK) — cộng cả hai cách. */
export function goalCurrent(accountBalance: number, earmarked: number): number {
  return Math.max(accountBalance, 0) + Math.max(earmarked, 0);
}
