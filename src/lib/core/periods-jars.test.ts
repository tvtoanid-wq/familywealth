import { describe, expect, it } from "vitest";
import {
  budgetPeriodFor, calendarMonth, dayOfPeriod, daysLeftInPeriod, inPeriod, isValidStartDay, periodDays, periodLabel, shiftPeriod,
} from "./periods";
import {
  burnLevel, burnRate, DEFAULT_JAR_PERCENTS, jarBudgets, jarColor, jarColorFromPercent, jarStatuses, jarUsage, percentsForModel,
  plannedIncome, RULE_50_30_20_PERCENTS, todayCanSpend, todayCanSpendFor, unpaidBills, validateJarPercents, JAR_CODES,
} from "./jars";
import { allocate, ceilDiv, ceilTo, roundVnd } from "./rounding";
import { addDays, addMonths, diffDays, isValidYmd, parseYmd } from "./ymd";
import type { LedgerAccount, LedgerTx } from "./ledger";

describe("PER-01/02: kỳ ngân sách", () => {
  it("PER-01 ngày bắt đầu 10: 09/12 thuộc 10/11–09/12; 10/12 thuộc kỳ mới", () => {
    expect(budgetPeriodFor("2026-12-09", 10)).toEqual({ start: "2026-11-10", end: "2026-12-09" });
    expect(budgetPeriodFor("2026-12-10", 10)).toEqual({ start: "2026-12-10", end: "2027-01-09" });
    const dec = calendarMonth(2026, 12);
    expect(inPeriod("2026-12-09", dec) && inPeriod("2026-12-10", dec)).toBe(true);
  });
  it("PER-02 ngày bắt đầu 28, tháng 2 hợp lệ", () => {
    expect(budgetPeriodFor("2027-02-15", 28)).toEqual({ start: "2027-01-28", end: "2027-02-27" });
    expect(budgetPeriodFor("2027-02-28", 28)).toEqual({ start: "2027-02-28", end: "2027-03-27" });
    expect(budgetPeriodFor("2026-01-05", 28)).toEqual({ start: "2025-12-28", end: "2026-01-27" });
  });
  it("ngày bắt đầu 1 = tháng dương lịch; ngoài 1–28 bị từ chối", () => {
    expect(budgetPeriodFor("2028-02-29", 1)).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(() => budgetPeriodFor("2026-12-09", 29)).toThrow(); expect(() => budgetPeriodFor("2026-12-09", 0)).toThrow();
    expect(isValidStartDay(28)).toBe(true); expect(isValidStartDay(1.5)).toBe(false);
    expect(() => calendarMonth(2026, 13)).toThrow();
  });
  it("ngày thứ mấy, số ngày còn lại, nhãn kỳ, dịch kỳ", () => {
    const p = budgetPeriodFor("2026-12-09", 10);
    expect(periodDays(p)).toBe(30);
    expect(dayOfPeriod("2026-11-10", p)).toBe(1); expect(dayOfPeriod("2026-12-09", p)).toBe(30);
    expect(dayOfPeriod("2026-10-01", p)).toBe(1); expect(dayOfPeriod("2027-02-01", p)).toBe(30);
    expect(daysLeftInPeriod("2026-12-09", p)).toBe(1); expect(daysLeftInPeriod("2026-11-10", p)).toBe(30);
    expect(daysLeftInPeriod("2026-12-10", p)).toBe(0); expect(daysLeftInPeriod("2026-11-01", p)).toBe(30);
    expect(periodLabel(p)).toBe("12/2026");
    expect(shiftPeriod(p, -1)).toEqual({ start: "2026-10-10", end: "2026-11-09" });
  });
  it("tiện ích ngày", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01"); expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(addMonths("2026-01-15", -2)).toBe("2025-11-15"); expect(diffDays("2026-12-01", "2026-12-09")).toBe(8);
    expect(isValidYmd("2026-02-29")).toBe(false); expect(isValidYmd("2028-02-29")).toBe(true); expect(isValidYmd("abc")).toBe(false);
    expect(() => parseYmd("2026-13-01")).toThrow();
  });
});

describe("RND-01..03 & làm tròn", () => {
  it("RND-01 10.000.003 chia 55/10/10/10/10/5 → tổng đúng", () => {
    const parts = allocate(10_000_003, [55, 10, 10, 10, 10, 5]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(10_000_003);
    expect(parts).toEqual([5_500_002, 1_000_001, 1_000_000, 1_000_000, 1_000_000, 500_000]);
  });
  it("RND-02 1₫ chia 6 Lọ → đúng 1 Lọ nhận 1₫", () => {
    const parts = allocate(1, [55, 10, 10, 10, 10, 5]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1); expect(parts.filter((x) => x === 1)).toHaveLength(1); expect(parts[0]).toBe(1);
  });
  it("RND-03 cấu hình tổng 99% bị từ chối", () => {
    expect(validateJarPercents({ ...DEFAULT_JAR_PERCENTS, PLAY: 9 })).toBe(false);
    expect(validateJarPercents(DEFAULT_JAR_PERCENTS)).toBe(true);
    expect(validateJarPercents({ ...DEFAULT_JAR_PERCENTS, NEC: -5, PLAY: 70 })).toBe(false);
    expect(validateJarPercents(RULE_50_30_20_PERCENTS)).toBe(true);
    expect(() => jarBudgets(1e6, 0, { ...DEFAULT_JAR_PERCENTS, PLAY: 9 })).toThrow();
  });
  it("allocate: số rất lớn, 0, tie ưu tiên phần đứng trước, đầu vào sai", () => {
    expect(allocate(999_999_999_999_999, [1, 1, 1]).reduce((a, b) => a + b, 0)).toBe(999_999_999_999_999);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
    expect(allocate(2, [1, 1, 1])).toEqual([1, 1, 0]);
    expect(allocate(10, [0, 1])).toEqual([0, 10]);
    expect(() => allocate(-1, [1])).toThrow(); expect(() => allocate(1, [])).toThrow();
    expect(() => allocate(1, [0, 0])).toThrow(); expect(() => allocate(1, [-1, 2])).toThrow(); expect(() => allocate(1.5, [1])).toThrow();
  });
  it("ceilTo / ceilDiv / roundVnd", () => {
    expect(ceilTo(8_571_428.57)).toBe(8_572_000); expect(ceilTo(8_000_000)).toBe(8_000_000); expect(() => ceilTo(1, 0)).toThrow();
    expect(ceilDiv(10, 3)).toBe(4); expect(ceilDiv(9, 3)).toBe(3); expect(() => ceilDiv(1, 0)).toThrow();
    expect(roundVnd(2.5)).toBe(3); expect(roundVnd(-2.5)).toBe(-3);
  });
});

describe("JAR-01..05: ngân sách, màu, tốc độ chi", () => {
  it("JAR-01 kỳ đầu, kế hoạch nhập tay 30tr → Thiết yếu 16,5tr", () => {
    expect(plannedIncome(30e6, [])).toBe(30e6);
    expect(jarBudgets(30e6, 0, DEFAULT_JAR_PERCENTS).NEC).toBe(16.5e6);
    expect(plannedIncome(null, [])).toBeNull();
  });
  it("kế hoạch = trung bình tối đa 3 kỳ gần nhất; nhập tay thắng", () => {
    expect(plannedIncome(undefined, [10e6, 20e6, 30e6, 40e6])).toBe(30e6);
    expect(plannedIncome(null, [10e6, 15e6])).toBe(12.5e6);
    expect(plannedIncome(5e6, [10e6])).toBe(5e6);
  });
  it("JAR-02 thu thực 35tr > kế hoạch 30tr → tính trên 35tr; tổng 6 Lọ khớp", () => {
    const b = jarBudgets(30e6, 35e6, DEFAULT_JAR_PERCENTS);
    expect(b.NEC).toBe(19.25e6); expect(JAR_CODES.reduce((s, c) => s + b[c], 0)).toBe(35e6);
    expect(jarBudgets(35e6, 30e6, DEFAULT_JAR_PERCENTS).NEC).toBe(19.25e6);
  });
  it("chuyển phần dư sang tháng sau (chỉ Lọ bật, không âm)", () => {
    const b = jarBudgets(10e6, 0, DEFAULT_JAR_PERCENTS, { NEC: 1e6, PLAY: -5 });
    expect(b.NEC).toBe(6.5e6); expect(b.PLAY).toBe(1e6);
  });
  it("mô hình ngân sách", () => {
    expect(percentsForModel("JARS")).toEqual(DEFAULT_JAR_PERCENTS);
    expect(percentsForModel("RULE_50_30_20").NEC).toBe(50);
    expect(percentsForModel("CUSTOM", { ...DEFAULT_JAR_PERCENTS, NEC: 50, PLAY: 15 }).PLAY).toBe(15);
    expect(() => percentsForModel("CUSTOM")).toThrow(); expect(() => percentsForModel("CUSTOM", { ...DEFAULT_JAR_PERCENTS, NEC: 1 })).toThrow();
  });
  it("JAR-03 ngưỡng màu 74,9 / 75 / 95 / 95,1", () => {
    expect([74.9, 75, 95, 95.1].map(jarColorFromPercent)).toEqual(["GREEN", "YELLOW", "YELLOW", "RED"]);
    expect([749, 750, 950, 951].map((u) => jarColor(u, 1000))).toEqual(["GREEN", "YELLOW", "YELLOW", "RED"]);
    expect(jarColor(0, 0)).toBe("GREEN"); expect(jarColor(1, 0)).toBe("RED");
  });
  it("JAR-04 ngày 4 không hiển thị tốc độ chi; ngày 5 có", () => {
    expect(burnRate(500, 1000, 4, 30)).toBeNull(); expect(burnRate(500, 1000, 5, 30)).not.toBeNull();
    expect(burnRate(500, 0, 10, 30)).toBeNull();
  });
  it("JAR-05 1,15 / 1,16 / 1,30 / 1,31", () => {
    expect([1.15, 1.16, 1.3, 1.31].map(burnLevel)).toEqual(["NORMAL", "YELLOW", "YELLOW", "RED"]);
    expect(burnRate(500, 1000, 15, 30)).toBe(1); // 50% đã dùng / 50% ngày
  });
});

describe("JAR-06 & tổng hợp trạng thái Lọ", () => {
  const accounts: LedgerAccount[] = [{ id: "fund", type: "BANK", scope: "SHARED" }, { id: "w", type: "BANK", scope: "PRIVATE", ownerId: "vo" }];
  const period = { start: "2026-12-01", end: "2026-12-31" };
  const E = (id: string, amount: number, categoryKey: string, extra: Partial<LedgerTx> = {}): LedgerTx =>
    ({ id, type: "EXPENSE", occurredOn: "2026-12-10", amount, fromAccountId: "fund", categoryKey, ...extra });
  it("chi gắn Sự kiện Tết 5tr không tính vào Lọ", () => {
    const txs = [E("1", 2e6, "cho"), E("2", 5e6, "du-lich", { eventId: "tet" }), E("3", 1e6, "an-ngoai"),
      { id: "4", type: "REFUND", occurredOn: "2026-12-11", amount: 200e3, toAccountId: "fund", categoryKey: "an-ngoai" } as LedgerTx,
      E("5", 300e3, "khong-ro"), E("6", 99, "cho", { occurredOn: "2027-02-01" })];
    const u = jarUsage(accounts, txs, period);
    expect(u.byJar).toMatchObject({ NEC: 2e6, PLAY: 800e3, EDU: 0 }); expect(u.unassigned).toBe(300e3);
    expect(jarUsage(accounts, txs, period, (k) => (k === "cho" ? "GIVE" : undefined)).byJar.GIVE).toBe(2e6);
  });
  it("trạng thái Lọ: còn lại, %, màu, tốc độ chi", () => {
    const budgets = jarBudgets(10e6, 0, DEFAULT_JAR_PERCENTS);
    const used = { NEC: 4.4e6, FFA: 0, LTSS: 0, EDU: 0, PLAY: 0, GIVE: 0 };
    const st = jarStatuses(budgets, used, period, "2026-12-10"); // ngày 10/31
    const nec = st.find((s) => s.code === "NEC")!;
    expect(nec).toMatchObject({ budget: 5.5e6, remaining: 1.1e6, color: "YELLOW", name: "Thiết yếu" });
    expect(nec.percentUsed).toBe(80); expect(nec.burnLevel).toBe("RED"); expect(nec.burnRate).toBeCloseTo((0.8 * 31) / 10, 10);
    expect(jarStatuses(budgets, used, period, "2026-12-03")[0].burnLevel).toBeNull();
    expect(jarStatuses({ ...budgets, GIVE: 0 }, used, period, "2026-12-10").find((s) => s.code === "GIVE")!.percentUsed).toBeNull();
  });
  it("Hôm nay có thể chi", () => {
    expect(todayCanSpend(5e6, 2e6, 1e6, 10)).toEqual({ perDay: 600_000, overspent: 0, daysLeft: 10, pool: 6e6 });
    expect(todayCanSpend(1e6, 0, 3e6, 10)).toMatchObject({ perDay: 0, overspent: 2e6 });
    expect(todayCanSpend(100, 0, 0, 0).perDay).toBe(100);
    expect(todayCanSpend(10, 0, 0, 3).perDay).toBe(3);
  });
  it("hóa đơn chưa trả trong kỳ & tính trực tiếp từ trạng thái Lọ", () => {
    const bills = [{ dueOn: "2026-12-15", amount: 800e3, paid: false }, { dueOn: "2026-12-05", amount: 500e3, paid: true },
      { dueOn: "2027-01-05", amount: 999, paid: false }, { dueOn: "2026-11-30", amount: 7, paid: false }];
    expect(unpaidBills(bills, period)).toBe(800e3);
    const budgets = jarBudgets(10e6, 0, DEFAULT_JAR_PERCENTS);
    const st = jarStatuses(budgets, { NEC: 1.5e6, FFA: 0, LTSS: 0, EDU: 0, PLAY: 0, GIVE: 0 }, period, "2026-12-22");
    // còn lại NEC 4tr + PLAY 1tr − hóa đơn 0,8tr = 4,2tr; còn 10 ngày (22→31)
    expect(todayCanSpendFor(st, bills, period, "2026-12-22")).toMatchObject({ perDay: 420_000, daysLeft: 10 });
    expect(todayCanSpendFor([], [], period, "2026-12-22").perDay).toBe(0);
  });
});

import { buildBudgetView } from "./budget-view";
describe("Bức tranh ngân sách (màn Tổng quan)", () => {
  const accs: LedgerAccount[] = [{ id: "fund", type: "BANK", scope: "SHARED" }];
  const tx = (id: string, amount: number, cat: string): LedgerTx => ({ id, type: "EXPENSE", occurredOn: "2026-12-08", amount, fromAccountId: "fund", categoryKey: cat });
  it("cảnh báo Lọ vượt ngưỡng, tối đa 3, đỏ trước; hôm nay có thể chi", () => {
    const txs = [{ id: "i", type: "INCOME", occurredOn: "2026-12-01", amount: 10e6, toAccountId: "fund", categoryKey: "luong" } as LedgerTx,
      tx("1", 5.4e6, "cho"), tx("2", 0.9e6, "an-ngoai"), tx("3", 0.52e6, "sach"), tx("4", 0.3e6, "qua"), tx("5", 0.3e6, "xang")];
    const v = buildBudgetView(accs, txs, [{ dueOn: "2026-12-15", amount: 500_000, paid: false }], "2026-12-09", 1, 8e6);
    expect(v.period).toEqual({ start: "2026-12-01", end: "2026-12-31" });
    expect(v.plannedIncome).toBe(8e6); expect(v.actualIncome).toBe(10e6);
    expect(v.alerts.length).toBeLessThanOrEqual(3); expect(v.alerts[0].code).toBe("NEC");
    expect(v.unpaidBills).toBe(500_000); expect(v.daysLeft).toBe(23);
    expect(v.canSpend.pool).toBe(v.jars.find((j) => j.code === "NEC")!.remaining + v.jars.find((j) => j.code === "PLAY")!.remaining - 500_000);
  });
});
