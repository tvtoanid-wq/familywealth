/** Chuỗi số liệu theo tháng trong năm cho biểu đồ Tổng quan/Báo cáo (PLAN 7.3). Thuần. Báo cáo luôn theo tháng dương lịch (6.3). */
import { jarUsage, JAR_CODES } from "./jars";
import { summarizeFlow, type LedgerAccount, type LedgerTx, type ViewMode } from "./ledger";
import { calendarMonth } from "./periods";
import type { JarCode } from "./quickadd/keywords";

export type IncomeGroup = "SALARY" | "BONUS" | "CONTRIB" | "OTHER";
export const INCOME_GROUP_LABEL: Record<IncomeGroup, string> = { SALARY: "Lương", BONUS: "Thưởng", CONTRIB: "Đóng góp quỹ chung", OTHER: "Thu khác" };

export interface MonthPoint {
  month: number;
  label: string;
  income: number;
  expense: number;
  byJar: Record<JarCode, number>;
  incomeByGroup: Record<IncomeGroup, number>;
}

const groupOf = (key: string): IncomeGroup => (key === "luong" ? "SALARY" : key === "thuong" ? "BONUS" : key === "dong-gop" ? "CONTRIB" : "OTHER");

/** 12 điểm (T1…T12) của một năm. Chế độ "Của tôi" chỉ gồm TK Riêng của người xem; Lọ chỉ có ý nghĩa ở chế độ Gia đình. */
export function buildYearSeries(
  accounts: readonly LedgerAccount[], txs: readonly LedgerTx[], year: number, mode: ViewMode, viewerId?: string,
  jarOf?: (categoryKey: string) => JarCode | undefined,
): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let month = 1; month <= 12; month++) {
    const { start, end } = calendarMonth(year, month);
    const flow = summarizeFlow(accounts, txs, { from: start, to: end, mode, viewerId });
    const incomeByGroup: Record<IncomeGroup, number> = { SALARY: 0, BONUS: 0, CONTRIB: 0, OTHER: 0 };
    for (const [k, v] of Object.entries(flow.incomeByCategory)) incomeByGroup[groupOf(k)] += v;
    const byJar = (mode === "FAMILY" ? jarUsage(accounts, txs, { start, end }, jarOf).byJar : Object.fromEntries(JAR_CODES.map((c) => [c, 0]))) as Record<JarCode, number>;
    out.push({ month, label: `T${month}`, income: flow.income, expense: flow.expense, byJar, incomeByGroup });
  }
  return out;
}
