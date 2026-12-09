import { describe, expect, it } from "vitest";
import { goalCurrent, goalProgressPercent, goalStatus, monthlyNeed, monthsLeft } from "./goals";
import { buildLoanSchedule, monthlyDebtPayment, nextInstallment, remainingPrincipal, summarizeLoan, validateManualSchedule } from "./loans";
import {
  computeHealth, debtToIncome, dtiAlertRed, dtiPoints, gradeOf, runwayMonths, runwayPoints, savingRatePoints,
} from "./health";
import { buildMonthClosing, checkClose, checkMutation, monthKeyOf, needsReconcile, reconcile } from "./closing";
import type { LedgerAccount, LedgerTx } from "./ledger";

describe("GOAL-01..03", () => {
  it("GOAL-01 100tr, đã có 40tr, còn 7 tháng → 8.572.000/tháng", () => {
    expect(monthlyNeed(100e6, 40e6, 7)).toBe(8_572_000);
    expect(monthlyNeed(100e6, 40e6, 6)).toBe(10_000_000);
    expect(monthlyNeed(100e6, 100e6, 6)).toBe(0); expect(monthlyNeed(100e6, 120e6, 6)).toBe(0);
    expect(monthlyNeed(5e6, 0, 0)).toBe(5e6);
  });
  it("số tháng còn lại", () => {
    expect(monthsLeft("2026-12-09", "2027-07-09")).toBe(7); expect(monthsLeft("2026-12-09", "2027-07-08")).toBe(6);
    expect(monthsLeft("2026-12-09", "2026-12-20")).toBe(1); expect(monthsLeft("2026-12-09", "2026-12-08")).toBe(0);
  });
  it("GOAL-02 quá hạn chưa đủ → Quá hạn; đủ → Hoàn thành dù quá hạn", () => {
    const base = { target: 100e6, startOn: "2026-01-01", deadline: "2026-12-31" };
    expect(goalStatus({ ...base, current: 50e6, today: "2027-01-01" })).toBe("OVERDUE");
    expect(goalStatus({ ...base, current: 100e6, today: "2027-01-01" })).toBe("COMPLETED");
  });
  it("GOAL-03 đạt 95% / 94,9% mức lẽ ra phải có", () => {
    // 100 ngày, qua 50 ngày → lẽ ra 50tr; 95% = 47,5tr
    const p = { target: 100e6, startOn: "2026-01-01", deadline: "2026-04-11", today: "2026-02-20" };
    expect(goalStatus({ ...p, current: 47_500_000 })).toBe("ON_TRACK");
    expect(goalStatus({ ...p, current: 47_450_000 })).toBe("BEHIND");
    expect(goalStatus({ ...p, current: 0, today: "2026-01-01" })).toBe("ON_TRACK");
    expect(goalStatus({ ...p, current: 0, today: "2025-12-01" })).toBe("ON_TRACK");
  });
  it("tiến độ % và số đã có (TK riêng + dành riêng)", () => {
    expect(goalProgressPercent(100e6, 40e6)).toBe(40); expect(goalProgressPercent(0, 5)).toBe(0);
    expect(goalCurrent(30e6, 10e6)).toBe(40e6); expect(goalCurrent(-5, -1)).toBe(0);
  });
});

describe("LOAN-01/02", () => {
  const base = { principal: 120e6, annualRatePct: 12, months: 12, startOn: "2026-12-10" };
  it("LOAN-01 gốc đều: gốc 10tr/kỳ, lãi kỳ 1 = 1,2tr, kỳ 12 = 100k", () => {
    const rows = buildLoanSchedule({ ...base, method: "EQUAL_PRINCIPAL" });
    expect(rows).toHaveLength(12);
    expect(rows.every((r) => r.principal === 10e6)).toBe(true);
    expect(rows[0].interest).toBe(1_200_000); expect(rows[11].interest).toBe(100_000);
    expect(rows[0].dueOn).toBe("2027-01-10"); expect(rows[11].balance).toBe(0);
    expect(summarizeLoan(rows)).toEqual({ totalInterest: 7_800_000, totalPayment: 127_800_000, firstPayment: 11_200_000, lastPayment: 10_100_000 });
  });
  it("LOAN-02 niên kim: ≈10.661.855/kỳ, Σ gốc đúng 120.000.000", () => {
    const rows = buildLoanSchedule({ ...base, method: "ANNUITY" });
    expect(rows[0].payment).toBe(10_661_855);
    expect(rows.reduce((s, r) => s + r.principal, 0)).toBe(120e6);
    expect(rows[11].balance).toBe(0); expect(Math.abs(rows[11].payment - 10_661_855)).toBeLessThan(50);
    expect(rows.slice(0, 11).every((r) => r.payment === 10_661_855)).toBe(true);
  });
  it("lãi suất 0%: niên kim = gốc đều; gốc không chia hết thì kỳ cuối bù", () => {
    const rows = buildLoanSchedule({ principal: 10, annualRatePct: 0, months: 3, method: "ANNUITY", startOn: "2026-01-31" });
    expect(rows.map((r) => r.principal)).toEqual([3, 3, 4]); expect(rows.every((r) => r.interest === 0)).toBe(true);
    expect(rows[1].dueOn).toBe("2026-03-31");
    expect(buildLoanSchedule({ principal: 1_000_000, annualRatePct: 12, months: 1, method: "EQUAL_PRINCIPAL", startOn: "2026-01-31" })[0].dueOn).toBe("2026-02-28");
  });
  it("đầu vào sai bị từ chối", () => {
    const m = "EQUAL_PRINCIPAL" as const;
    expect(() => buildLoanSchedule({ ...base, method: m, principal: 0 })).toThrow();
    expect(() => buildLoanSchedule({ ...base, method: m, principal: 1.5 })).toThrow();
    expect(() => buildLoanSchedule({ ...base, method: m, months: 0 })).toThrow();
    expect(() => buildLoanSchedule({ ...base, method: m, annualRatePct: -1 })).toThrow();
  });
  it("lịch nhập tay (OTHER), kỳ kế tiếp, dư nợ còn lại", () => {
    const ok = [{ dueOn: "2027-01-10", principal: 60, interest: 5 }, { dueOn: "2027-02-10", principal: 40, interest: 3 }];
    expect(validateManualSchedule(ok, 100)).toBeNull();
    expect(validateManualSchedule(ok, 99)).toBe("SUM_MISMATCH");
    expect(validateManualSchedule([], 1)).toBe("EMPTY");
    expect(validateManualSchedule([{ dueOn: "2027-01-10", principal: -1, interest: 0 }], 1)).toBe("NEGATIVE");
    expect(validateManualSchedule([ok[1], ok[0]], 100)).toBe("ORDER");
    const rows = buildLoanSchedule({ ...base, method: "EQUAL_PRINCIPAL" });
    expect(nextInstallment(rows, 3)?.no).toBe(4); expect(nextInstallment(rows, 12)).toBeNull();
    expect(remainingPrincipal(rows, 0, 120e6)).toBe(120e6); expect(remainingPrincipal(rows, 3, 120e6)).toBe(90e6);
    expect(remainingPrincipal(rows, 99, 120e6)).toBe(0);
    expect(monthlyDebtPayment(rows, 0)).toBe(11_200_000); expect(monthlyDebtPayment(rows, 12)).toBe(0);
    expect(summarizeLoan([])).toEqual({ totalInterest: 0, totalPayment: 0, firstPayment: 0, lastPayment: 0 });
  });
});

describe("HS-01..06", () => {
  it("HS-01 runway 6/3/0 tháng → 40/20/0", () => {
    expect([6, 3, 0].map(runwayPoints)).toEqual([40, 20, 0]);
    expect(runwayPoints(9)).toBe(40); expect(runwayPoints(null)).toBe(0);
    expect(runwayMonths(30e6, 10e6)).toBe(3); expect(runwayMonths(30e6, 0)).toBeNull(); expect(runwayMonths(-5, 10)).toBe(0);
  });
  it("HS-02 tỷ lệ TK 20% / 10% / −5% → 35 / 17,5 / 0", () => {
    expect([0.2, 0.1, -0.05].map(savingRatePoints)).toEqual([35, 17.5, 0]);
    expect(savingRatePoints(0.5)).toBe(35); expect(savingRatePoints(null)).toBe(0);
  });
  it("HS-03 DTI 20/35/50/60% → 25/12,5/0/0; đỏ chỉ khi > 35%", () => {
    expect([0.2, 0.35, 0.5, 0.6].map(dtiPoints)).toEqual([25, 12.5, 0, 0]);
    expect(dtiPoints(0.1)).toBe(25); expect(dtiPoints(null)).toBe(0);
    expect(dtiAlertRed(350, 1000)).toBe(false); expect(dtiAlertRed(351, 1000)).toBe(true); expect(dtiAlertRed(1, 0)).toBe(false);
    expect(debtToIncome(350, 1000)).toBe(0.35); expect(debtToIncome(1, 0)).toBeNull();
  });
  it("HS-04 phân hạng 80 / 79,9 / 60 / 40 / 39,9", () => {
    expect([80, 79.9, 60, 40, 39.9].map(gradeOf)).toEqual(["HEALTHY", "STABLE", "STABLE", "NEEDS_IMPROVEMENT", "ALARM"]);
    expect(gradeOf(59.9)).toBe("NEEDS_IMPROVEMENT");
  });
  const healthy = { liquid: 60e6, avgMonthlyExpense: 10e6, income: 30e6, saving: 6e6, monthlyDebtPayment: 6e6, monthsOfData: 6 };
  it("tổng điểm đầy đủ", () => {
    const h = computeHealth(healthy);
    expect(h.points).toEqual({ runway: 40, savingRate: 35, dti: 25 }); expect(h.total).toBe(100);
    expect(h.grade).toBe("HEALTHY"); expect(h.gradeLabel).toBe("Khỏe mạnh"); expect(h.dtiRed).toBe(false); expect(h.notes).toEqual([]);
    const bad = computeHealth({ ...healthy, liquid: 0, saving: -1e6, monthlyDebtPayment: 15e6 });
    expect(bad.total).toBe(0); expect(bad.grade).toBe("ALARM"); expect(bad.dtiRed).toBe(true);
  });
  it("HS-05 dữ liệu 2 tháng → có dòng 'Chưa đủ dữ liệu'", () => {
    expect(computeHealth({ ...healthy, monthsOfData: 2 }).notes).toContain("Chưa đủ dữ liệu, kết quả chỉ để tham khảo");
    expect(computeHealth({ ...healthy, monthsOfData: 3 }).notes).toEqual([]);
  });
  it("HS-06 thu nhập = 0 → không chia cho 0, báo 'Chưa có thu nhập tháng này'", () => {
    const h = computeHealth({ ...healthy, income: 0, saving: 0, monthlyDebtPayment: 1e6 });
    expect(h.total).toBeNull(); expect(h.grade).toBeNull(); expect(h.savingRate).toBeNull(); expect(h.dti).toBeNull();
    expect(h.notes).toContain("Chưa có thu nhập tháng này");
    expect(Number.isFinite(h.points.runway)).toBe(true);
  });
});

describe("Chốt tháng, đối soát", () => {
  const accounts: LedgerAccount[] = [{ id: "fund", type: "BANK", scope: "SHARED" }, { id: "gold", type: "GOLD", scope: "SHARED" }];
  const txs: LedgerTx[] = [
    { id: "o", type: "ADJUSTMENT", occurredOn: "2026-11-30", amount: 10e6, toAccountId: "fund" },
    { id: "1", type: "INCOME", occurredOn: "2026-12-05", amount: 30e6, toAccountId: "fund", categoryKey: "luong" },
    { id: "2", type: "EXPENSE", occurredOn: "2026-12-06", amount: 5e6, fromAccountId: "fund", categoryKey: "cho" },
    { id: "3", type: "TRANSFER", occurredOn: "2026-12-07", amount: 8e6, fromAccountId: "fund", toAccountId: "gold", quantityDelta: 1 },
    { id: "4", type: "INCOME", occurredOn: "2027-01-02", amount: 1e6, toAccountId: "fund", categoryKey: "luong" },
  ];
  it("snapshot tháng 12: Thu/Chi + tài sản ròng cuối tháng (không lẫn giao dịch tháng sau)", () => {
    const c = buildMonthClosing(accounts, txs, "2026-12", { gold: 8.6e6 });
    expect(c).toMatchObject({ month: "2026-12", income: 30e6, expense: 5e6, saving: 25e6 });
    expect(c.savingRate).toBeCloseTo(25 / 30, 10);
    expect(c.netWorth.net).toBe(10e6 + 30e6 - 5e6 - 8e6 + 8.6e6); expect(c.balances.fund).toBe(27e6);
  });
  it("khóa sửa tháng đã chốt", () => {
    const closed = new Set(["2026-11"]);
    expect(checkMutation("2026-11-15", closed)).toBe("MONTH_CLOSED"); expect(checkMutation("2026-12-01", closed)).toBeNull();
    expect(monthKeyOf("2026-12-31")).toBe("2026-12");
  });
  it("điều kiện chốt: tháng đã kết thúc, chưa chốt, tháng trước đã chốt", () => {
    const closed = new Set(["2026-10"]);
    expect(checkClose("2026-12", "2026-12-31", closed, "2026-10")).toBe("NOT_ENDED");
    expect(checkClose("2026-10", "2027-01-05", closed, "2026-10")).toBe("ALREADY_CLOSED");
    expect(checkClose("2026-12", "2027-01-01", closed, "2026-10")).toBe("PREVIOUS_OPEN");
    expect(checkClose("2026-11", "2027-01-01", closed, "2026-10")).toBeNull();
    expect(checkClose("2026-10", "2027-01-01", new Set(), "2026-10")).toBeNull();
    expect(checkClose("2027-01", "2027-02-01", new Set(["2026-12"]), "2026-10")).toBeNull();
  });
  it("đối soát: chênh lệch → ADJUSTMENT; khớp → không tạo", () => {
    expect(reconcile("fund", 10e6, 10.5e6, "2026-12-09", "r")).toMatchObject({ diff: 500e3, adjustment: { type: "ADJUSTMENT", amount: 500e3, toAccountId: "fund" } });
    expect(reconcile("fund", 10e6, 9e6, "2026-12-09", "r").adjustment).toMatchObject({ amount: 1e6, fromAccountId: "fund" });
    expect(reconcile("fund", 10e6, 10e6, "2026-12-09", "r").adjustment).toBeNull();
    expect(needsReconcile(null, "2026-12-09")).toBe(true);
    expect(needsReconcile("2026-11-09", "2026-12-09")).toBe(false); expect(needsReconcile("2026-11-08", "2026-12-09")).toBe(true);
  });
});
