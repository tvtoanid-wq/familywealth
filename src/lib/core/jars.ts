/** Ngân sách 6 Chiếc lọ, tốc độ chi, "Hôm nay có thể chi" (PLAN 6.3, 6.5; JAR-01..06). */
import { DEFAULT_CATEGORIES, type JarCode } from "./quickadd/keywords";
import { allocate } from "./rounding";
import { summarizeFlow, type LedgerAccount, type LedgerTx } from "./ledger";
import { daysLeftInPeriod, dayOfPeriod, periodDays, type Period } from "./periods";
import type { Ymd } from "./ymd";

export const JAR_CODES: JarCode[] = ["NEC", "FFA", "LTSS", "EDU", "PLAY", "GIVE"];
export type JarPercents = Record<JarCode, number>;
export type BudgetModel = "JARS" | "RULE_50_30_20" | "CUSTOM";

export const JAR_NAMES: Record<JarCode, string> = {
  NEC: "Thiết yếu", FFA: "Tự do tài chính", LTSS: "Tiết kiệm dài hạn", EDU: "Giáo dục", PLAY: "Hưởng thụ", GIVE: "Cho đi",
};

export const DEFAULT_JAR_PERCENTS: JarPercents = { NEC: 55, FFA: 10, LTSS: 10, EDU: 10, PLAY: 10, GIVE: 5 };
/** 50/30/20 quy về 6 Lọ [Giả định D-102]: Cần 50 = NEC; Muốn 30 = PLAY 20 + GIVE 5 + EDU 5; Tiết kiệm 20 = LTSS 10 + FFA 10. */
export const RULE_50_30_20_PERCENTS: JarPercents = { NEC: 50, FFA: 10, LTSS: 10, EDU: 5, PLAY: 20, GIVE: 5 };

/** RND-03: tổng phải đúng 100 và mỗi Lọ ≥ 0. */
export function validateJarPercents(p: Readonly<Record<string, number>>): boolean {
  const vals = JAR_CODES.map((c) => p[c]);
  return vals.every((v) => Number.isFinite(v) && v >= 0) && Math.round(vals.reduce((a, b) => a + b, 0) * 1e6) === 100 * 1e6;
}

export function percentsForModel(model: BudgetModel, custom?: JarPercents): JarPercents {
  if (model === "JARS") return { ...DEFAULT_JAR_PERCENTS };
  if (model === "RULE_50_30_20") return { ...RULE_50_30_20_PERCENTS };
  if (!custom || !validateJarPercents(custom)) throw new RangeError("Cấu hình tự đặt phải có tổng 100%");
  return { ...custom };
}

/**
 * Thu nhập kế hoạch của kỳ: nhập tay thắng; không thì trung bình tối đa 3 kỳ gần nhất (làm tròn đồng);
 * chưa có dữ liệu → null (bắt buộc người dùng nhập — JAR-01).
 */
export function plannedIncome(manual: number | null | undefined, previousIncomes: readonly number[]): number | null {
  if (manual !== null && manual !== undefined) return manual;
  const last = previousIncomes.slice(-3);
  if (last.length === 0) return null;
  return Math.round(last.reduce((a, b) => a + b, 0) / last.length);
}

/**
 * Ngân sách từng Lọ = max(kế hoạch, thực nhận) × %, chia theo phần dư lớn nhất để tổng khớp (5.1).
 * Phần dư kỳ trước chỉ cộng khi Lọ bật "chuyển sang tháng sau".
 */
export function jarBudgets(
  planned: number, actual: number, percents: JarPercents,
  rollover: Partial<Record<JarCode, number>> = {},
): Record<JarCode, number> {
  if (!validateJarPercents(percents)) throw new RangeError("Tổng các Lọ phải bằng 100%");
  const base = Math.max(planned, actual, 0);
  const parts = allocate(base, JAR_CODES.map((c) => Math.round(percents[c] * 1000)));
  const out = {} as Record<JarCode, number>;
  JAR_CODES.forEach((c, i) => { out[c] = parts[i] + Math.max(rollover[c] ?? 0, 0); });
  return out;
}

export type JarColor = "GREEN" | "YELLOW" | "RED";

/** JAR-03: < 75% xanh · 75–95% vàng (cả hai mốc) · > 95% đỏ. */
export function jarColorFromPercent(percentUsed: number): JarColor {
  if (percentUsed < 75) return "GREEN";
  if (percentUsed <= 95) return "YELLOW";
  return "RED";
}

/** Màu theo số tiền (so nguyên, không sai số thực). Ngân sách 0 mà đã chi → đỏ. */
export function jarColor(used: number, budget: number): JarColor {
  if (budget <= 0) return used > 0 ? "RED" : "GREEN";
  const u = used * 100;
  if (u < 75 * budget) return "GREEN";
  if (u <= 95 * budget) return "YELLOW";
  return "RED";
}

export type BurnLevel = "NORMAL" | "YELLOW" | "RED";

export const BURN_MIN_DAY = 5;

/** Tốc độ chi = %ngân sách đã dùng ÷ %ngày đã qua. Null nếu chưa đến ngày thứ 5 của kỳ hoặc ngân sách ≤ 0 (JAR-04). */
export function burnRate(used: number, budget: number, dayIndex: number, totalDays: number): number | null {
  if (dayIndex < BURN_MIN_DAY || budget <= 0 || totalDays <= 0) return null;
  return (used * totalDays) / (budget * dayIndex);
}

/** JAR-05: > 1,15 vàng; > 1,30 đỏ (đúng 1,15 và 1,30 chưa vượt). */
export function burnLevel(rate: number): BurnLevel {
  const eps = 1e-9;
  if (rate > 1.3 + eps) return "RED";
  if (rate > 1.15 + eps) return "YELLOW";
  return "NORMAL";
}

export interface JarStatus {
  code: JarCode;
  name: string;
  budget: number;
  used: number;
  remaining: number;
  percentUsed: number | null;
  color: JarColor;
  burnRate: number | null;
  burnLevel: BurnLevel | null;
}

export interface JarUsageResult {
  byJar: Record<JarCode, number>;
  /** Chi chưa gán Lọ (danh mục không thuộc Lọ nào). */
  unassigned: number;
}

const DEFAULT_JAR_OF = (key: string): JarCode | undefined => DEFAULT_CATEGORIES.find((c) => c.key === key)?.jar;

/**
 * Đã dùng của từng Lọ trong kỳ — chỉ chi của Quỹ chung (chế độ Gia đình). Hoàn tiền trừ vào Lọ của khoản gốc;
 * chi gắn Sự kiện KHÔNG tính vào Lọ (JAR-06); chi đầu tư bị loại.
 */
export function jarUsage(
  accounts: readonly LedgerAccount[], txs: readonly LedgerTx[], period: Period,
  jarOf: (categoryKey: string) => JarCode | undefined = DEFAULT_JAR_OF,
): JarUsageResult {
  const nonEvent = txs.filter((t) => !t.eventId);
  const flow = summarizeFlow(accounts, nonEvent, { from: period.start, to: period.end, mode: "FAMILY" });
  const byJar = Object.fromEntries(JAR_CODES.map((c) => [c, 0])) as Record<JarCode, number>;
  let unassigned = 0;
  for (const [cat, amount] of Object.entries(flow.byCategory)) {
    const jar = jarOf(cat);
    if (jar) byJar[jar] += amount; else unassigned += amount;
  }
  return { byJar, unassigned };
}

export function jarStatuses(
  budgets: Record<JarCode, number>, used: Record<JarCode, number>, period: Period, today: Ymd,
): JarStatus[] {
  const day = dayOfPeriod(today, period), total = periodDays(period);
  return JAR_CODES.map((code) => {
    const b = budgets[code], u = used[code];
    const rate = burnRate(u, b, day, total);
    return {
      code, name: JAR_NAMES[code], budget: b, used: u, remaining: b - u,
      percentUsed: b > 0 ? (u * 100) / b : null,
      color: jarColor(u, b), burnRate: rate, burnLevel: rate === null ? null : burnLevel(rate),
    };
  });
}

export interface RecurringBill { dueOn: Ymd; amount: number; paid: boolean }

/** Tổng hóa đơn định kỳ chưa trả có hạn trong kỳ (kể cả quá hạn trong kỳ). */
export function unpaidBills(bills: readonly RecurringBill[], period: Period): number {
  return bills.filter((b) => !b.paid && b.dueOn >= period.start && b.dueOn <= period.end).reduce((s, b) => s + b.amount, 0);
}

export interface TodayCanSpend {
  /** Số tiền có thể chi mỗi ngày (≥ 0, làm tròn xuống đồng). */
  perDay: number;
  /** Phần đã vượt (nếu ngân sách còn lại − hóa đơn < 0). */
  overspent: number;
  daysLeft: number;
  pool: number;
}

/** "Hôm nay có thể chi" = (còn lại Thiết yếu + Hưởng thụ − hóa đơn chưa trả) ÷ số ngày còn lại (PLAN 6.5 [Giả định]). */
export function todayCanSpend(necRemaining: number, playRemaining: number, unpaidBillsTotal: number, daysLeft: number): TodayCanSpend {
  const pool = necRemaining + playRemaining - unpaidBillsTotal;
  const days = Math.max(daysLeft, 1);
  return { perDay: pool > 0 ? Math.floor(pool / days) : 0, overspent: pool < 0 ? -pool : 0, daysLeft, pool };
}

/** Tiện ích kết hợp: tính trực tiếp từ kỳ và trạng thái Lọ. */
export function todayCanSpendFor(statuses: readonly JarStatus[], bills: readonly RecurringBill[], period: Period, today: Ymd): TodayCanSpend {
  const rem = (c: JarCode) => statuses.find((s) => s.code === c)?.remaining ?? 0;
  return todayCanSpend(rem("NEC"), rem("PLAY"), unpaidBills(bills, period), daysLeftInPeriod(today, period));
}
