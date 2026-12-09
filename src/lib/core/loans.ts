/** Lịch trả nợ (PLAN 6.7; LOAN-01/02, D-72). Tiền nguyên đồng; kỳ cuối bù chênh lệch làm tròn. */
import { allocateLast } from "./loans-util";
import { addMonths, type Ymd } from "./ymd";

export type LoanMethod = "EQUAL_PRINCIPAL" | "ANNUITY" | "OTHER";

export interface LoanRow {
  no: number;
  dueOn: Ymd;
  principal: number;
  interest: number;
  payment: number;
  /** Dư nợ gốc sau kỳ này. */
  balance: number;
}

export interface LoanInput {
  principal: number;
  /** %/năm (numeric(7,4)). */
  annualRatePct: number;
  months: number;
  method: Exclude<LoanMethod, "OTHER">;
  /** Ngày giải ngân; kỳ 1 đến hạn sau 1 tháng. */
  startOn: Ymd;
}

function assertInput(p: LoanInput): void {
  if (!Number.isSafeInteger(p.principal) || p.principal <= 0) throw new RangeError("Số tiền vay phải là số nguyên dương");
  if (!Number.isInteger(p.months) || p.months <= 0) throw new RangeError("Số kỳ phải là số nguyên dương");
  if (!(p.annualRatePct >= 0)) throw new RangeError("Lãi suất không được âm");
}

/** Lịch trả nợ theo gốc đều hoặc niên kim (trả đều). */
export function buildLoanSchedule(p: LoanInput): LoanRow[] {
  assertInput(p);
  const r = p.annualRatePct / 1200;
  const rows: LoanRow[] = [];
  let balance = p.principal;
  let level = 0;
  if (p.method === "ANNUITY" && r > 0) {
    level = Math.round((p.principal * r) / (1 - Math.pow(1 + r, -p.months)));
  }
  const equal = allocateLast(p.principal, p.months);
  for (let i = 1; i <= p.months; i++) {
    const interest = Math.round(balance * r);
    let principal: number;
    if (i === p.months) principal = balance;
    else if (p.method === "ANNUITY" && r > 0) principal = Math.min(Math.max(level - interest, 0), balance);
    else principal = equal[i - 1];
    balance -= principal;
    rows.push({ no: i, dueOn: addMonths(p.startOn, i), principal, interest, payment: principal + interest, balance });
  }
  return rows;
}

/** Lịch nhập tay (D-72 OTHER): tổng gốc phải đúng bằng số vay, kỳ tăng dần. Trả null nếu hợp lệ, hoặc mã lỗi. */
export function validateManualSchedule(rows: readonly Pick<LoanRow, "dueOn" | "principal" | "interest">[], principal: number): "EMPTY" | "NEGATIVE" | "ORDER" | "SUM_MISMATCH" | null {
  if (rows.length === 0) return "EMPTY";
  if (rows.some((r) => r.principal < 0 || r.interest < 0 || !Number.isSafeInteger(r.principal) || !Number.isSafeInteger(r.interest))) return "NEGATIVE";
  for (let i = 1; i < rows.length; i++) if (rows[i].dueOn <= rows[i - 1].dueOn) return "ORDER";
  return rows.reduce((s, r) => s + r.principal, 0) === principal ? null : "SUM_MISMATCH";
}

export interface LoanSummary { totalInterest: number; totalPayment: number; firstPayment: number; lastPayment: number }

export function summarizeLoan(rows: readonly LoanRow[]): LoanSummary {
  return {
    totalInterest: rows.reduce((s, r) => s + r.interest, 0),
    totalPayment: rows.reduce((s, r) => s + r.payment, 0),
    firstPayment: rows[0]?.payment ?? 0,
    lastPayment: rows[rows.length - 1]?.payment ?? 0,
  };
}

/** Kỳ phải trả kế tiếp (chưa trả kỳ nào có số thứ tự > paidThrough). */
export function nextInstallment(rows: readonly LoanRow[], paidThrough: number): LoanRow | null {
  return rows.find((r) => r.no > paidThrough) ?? null;
}

/** Dư nợ gốc còn lại sau khi đã trả đến kỳ `paidThrough`. */
export function remainingPrincipal(rows: readonly LoanRow[], paidThrough: number, principal: number): number {
  if (paidThrough <= 0) return principal;
  return rows.find((r) => r.no === Math.min(paidThrough, rows.length))?.balance ?? 0;
}

/** Tổng tiền trả nợ hằng tháng của khoản đang chạy ở ngày `on` (dùng cho DTI): kỳ gần nhất chưa trả. */
export function monthlyDebtPayment(rows: readonly LoanRow[], paidThrough: number): number {
  return nextInstallment(rows, paidThrough)?.payment ?? 0;
}
