/** Điểm sức khỏe tài chính 100 điểm: Runway 40 + Tỷ lệ tiết kiệm 35 + Nợ/Thu nhập 25 (PLAN 6.9; HS-01..06). */

export type HealthGrade = "HEALTHY" | "STABLE" | "NEEDS_IMPROVEMENT" | "ALARM";
export const GRADE_LABEL: Record<HealthGrade, string> = {
  HEALTHY: "Khỏe mạnh", STABLE: "Ổn định", NEEDS_IMPROVEMENT: "Cần cải thiện", ALARM: "Báo động",
};

const r2 = (x: number) => Math.round(x * 100) / 100;
const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

/** Runway (tháng) = tiền thanh khoản ÷ chi tiêu trung bình tháng; null nếu chưa có chi tiêu. */
export function runwayMonths(liquid: number, avgMonthlyExpense: number): number | null {
  return avgMonthlyExpense > 0 ? Math.max(liquid, 0) / avgMonthlyExpense : null;
}

export const runwayPoints = (months: number | null): number => (months === null ? 0 : r2(clamp01(months / 6) * 40));
export const savingRatePoints = (rate: number | null): number => (rate === null ? 0 : r2(clamp01(Math.max(rate, 0) / 0.2) * 35));
/** 25 điểm nếu DTI ≤ 20%, giảm tuyến tính về 0 tại 50%. */
export const dtiPoints = (dti: number | null): number => (dti === null ? 0 : r2(25 * clamp01((0.5 - dti) / 0.3)));

/** DTI = tổng trả nợ hằng tháng ÷ thu nhập tháng; null nếu thu nhập = 0. */
export function debtToIncome(monthlyDebtPayment: number, income: number): number | null {
  return income > 0 ? monthlyDebtPayment / income : null;
}

/** Cảnh báo đỏ khi DTI > 35% (35,0% chưa đỏ) — so sánh số nguyên để không sai số thực. */
export function dtiAlertRed(monthlyDebtPayment: number, income: number): boolean {
  return income > 0 && monthlyDebtPayment * 100 > 35 * income;
}

export function gradeOf(total: number): HealthGrade {
  if (total >= 80) return "HEALTHY";
  if (total >= 60) return "STABLE";
  if (total >= 40) return "NEEDS_IMPROVEMENT";
  return "ALARM";
}

export interface HealthInput {
  liquid: number;
  avgMonthlyExpense: number;
  income: number;
  saving: number;
  monthlyDebtPayment: number;
  monthsOfData: number;
}

export interface HealthResult {
  runway: number | null;
  savingRate: number | null;
  dti: number | null;
  points: { runway: number; savingRate: number; dti: number };
  /** Null khi chưa có thu nhập tháng (HS-06). */
  total: number | null;
  grade: HealthGrade | null;
  gradeLabel: string | null;
  dtiRed: boolean;
  notes: string[];
}

export function computeHealth(i: HealthInput): HealthResult {
  const runway = runwayMonths(i.liquid, i.avgMonthlyExpense);
  const savingRate = i.income > 0 ? i.saving / i.income : null;
  const dti = debtToIncome(i.monthlyDebtPayment, i.income);
  const points = { runway: runwayPoints(runway), savingRate: savingRatePoints(savingRate), dti: dtiPoints(dti) };
  const notes: string[] = [];
  if (i.monthsOfData < 3) notes.push("Chưa đủ dữ liệu, kết quả chỉ để tham khảo");
  if (i.income <= 0) {
    notes.push("Chưa có thu nhập tháng này");
    return { runway, savingRate, dti, points, total: null, grade: null, gradeLabel: null, dtiRed: false, notes };
  }
  const total = r2(points.runway + points.savingRate + points.dti);
  const grade = gradeOf(total);
  return { runway, savingRate, dti, points, total, grade, gradeLabel: GRADE_LABEL[grade], dtiRed: dtiAlertRed(i.monthlyDebtPayment, i.income), notes };
}
