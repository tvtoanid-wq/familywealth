import { describe, expect, it } from "vitest";
import {
  activeTxs, availableBalance, canEarmark, computeBalances, computeNetWorth, liquidBalance, summarizeFlow, validateTx,
  indexAccounts, visibleAccounts, type LedgerAccount, type LedgerTx,
} from "./ledger";
import { buyAsset, loanPayment, savingsMaturity, savingsRenewal, sellAsset, writeOffReceivable } from "./tx-builders";
import {
  accruedInterest, chiToGram, costOfSold, foreignValue, goldPricePerChi, holdingValue, maturityDate, savingsInterest, toChi,
  unrealizedPnL,
} from "./valuation";

const A = (id: string, type: LedgerAccount["type"], scope: LedgerAccount["scope"] = "SHARED", ownerId?: string): LedgerAccount => ({ id, type, scope, ownerId });
const accs = [
  A("cash", "CASH"), A("vcb", "BANK"), A("card", "CREDIT_CARD"), A("recv", "RECEIVABLE"), A("gold", "GOLD"),
  A("loan", "LOAN"), A("sav", "SAVINGS_DEPOSIT"), A("goal", "BANK"),
];
const open = (id: string, to: string, amount: number): LedgerTx => ({ id, type: "ADJUSTMENT", occurredOn: "2026-12-01", amount, toAccountId: to });
const T = (t: Partial<LedgerTx> & Pick<LedgerTx, "id" | "type" | "amount">): LedgerTx => ({ occurredOn: "2026-12-05", ...t });
const range = { from: "2026-12-01", to: "2026-12-31", mode: "FAMILY" as const };

function snapshot(txs: LedgerTx[], accounts = accs, valuations: Record<string, number> = {}) {
  const b = computeBalances(accounts, txs);
  return { b, nw: computeNetWorth(accounts, b, valuations), flow: summarizeFlow(accounts, txs, range) };
}

describe("TX-01..06: ảnh hưởng số dư, Thu/Chi, TSR", () => {
  it("TX-01 INCOME 30tr vào VCB", () => {
    const { b, nw, flow } = snapshot([T({ id: "1", type: "INCOME", amount: 30e6, toAccountId: "vcb", categoryKey: "luong" })]);
    expect(b.money.vcb).toBe(30e6); expect(flow.income).toBe(30e6); expect(nw.net).toBe(30e6);
  });
  it("TX-02 EXPENSE 250k từ ví tiền mặt", () => {
    const { b, nw, flow } = snapshot([open("o", "cash", 1e6), T({ id: "1", type: "EXPENSE", amount: 250e3, fromAccountId: "cash", categoryKey: "cho" })]);
    expect(b.money.cash).toBe(750e3); expect(flow.expense).toBe(250e3); expect(nw.net).toBe(750e3);
  });
  it("TX-03 EXPENSE 5tr từ thẻ tín dụng → dư nợ +5tr, TSR −5tr", () => {
    const { b, nw, flow } = snapshot([T({ id: "1", type: "EXPENSE", amount: 5e6, fromAccountId: "card", categoryKey: "cho" })]);
    expect(b.money.card).toBe(-5e6); expect(nw.debts).toBe(5e6); expect(nw.net).toBe(-5e6); expect(flow.expense).toBe(5e6);
  });
  it("TX-04 TRANSFER VCB → thẻ: Thu/Chi, TSR không đổi", () => {
    const base = [open("o", "vcb", 20e6), T({ id: "1", type: "EXPENSE", amount: 5e6, fromAccountId: "card", categoryKey: "cho" })];
    const before = snapshot(base);
    const after = snapshot([...base, T({ id: "2", type: "TRANSFER", amount: 5e6, fromAccountId: "vcb", toAccountId: "card" })]);
    expect(after.b.money.vcb).toBe(15e6); expect(after.b.money.card).toBe(0);
    expect(after.flow.income).toBe(before.flow.income); expect(after.flow.expense).toBe(before.flow.expense);
    expect(after.nw.net).toBe(before.nw.net);
  });
  it("TX-05/06 REIMBURSEMENT rồi thu hồi", () => {
    const base = [open("o", "cash", 5e6)];
    const a = snapshot([...base, T({ id: "1", type: "REIMBURSEMENT", amount: 1e6, fromAccountId: "cash", toAccountId: "recv" })]);
    expect(a.b.money.cash).toBe(4e6); expect(a.b.money.recv).toBe(1e6); expect(a.nw.receivable).toBe(1e6);
    expect(a.nw.net).toBe(5e6); expect(a.flow.income + a.flow.expense).toBe(0);
    const b = snapshot([...base, T({ id: "1", type: "REIMBURSEMENT", amount: 1e6, fromAccountId: "cash", toAccountId: "recv" }),
      T({ id: "2", type: "TRANSFER", amount: 1e6, fromAccountId: "recv", toAccountId: "cash" })]);
    expect(b.b.money.recv).toBe(0); expect(b.b.money.cash).toBe(5e6);
  });
  it("TX-07 Xóa nợ → EXPENSE 'Chi hộ không thu hồi', TSR −1tr", () => {
    const base = [open("o", "cash", 5e6), T({ id: "1", type: "REIMBURSEMENT", amount: 1e6, fromAccountId: "cash", toAccountId: "recv" })];
    const wo = writeOffReceivable({ id: "w", receivableId: "recv", amount: 1e6, on: "2026-12-06" });
    expect(wo[0]).toMatchObject({ type: "EXPENSE", categoryKey: "chi-ho", fromAccountId: "recv" });
    const s = snapshot([...base, ...wo]);
    expect(s.b.money.recv).toBe(0); expect(s.flow.expense).toBe(1e6); expect(s.nw.net).toBe(4e6);
  });
});

describe("TX-08..13: hoàn tiền, đối soát, trả nợ, tiết kiệm", () => {
  it("TX-08 REFUND 200k vào VCB, danh mục gốc Mua sắm", () => {
    const base = [T({ id: "e", type: "EXPENSE", amount: 500e3, fromAccountId: "vcb", categoryKey: "quan-ao" })];
    const withRefund = [...base, T({ id: "r", type: "REFUND", amount: 200e3, toAccountId: "vcb", refundOfTxId: "e" })];
    const s = snapshot(withRefund);
    expect(s.b.money.vcb).toBe(-300e3); expect(s.flow.expense).toBe(300e3); expect(s.flow.byCategory["quan-ao"]).toBe(300e3);
    expect(s.nw.net).toBe(-300e3);
  });
  it("TX-09 ADJUSTMENT +500k: đổi số dư, không vào Thu/Chi, có trong đối soát", () => {
    const s = snapshot([T({ id: "a", type: "ADJUSTMENT", amount: 500e3, toAccountId: "cash" })]);
    expect(s.b.money.cash).toBe(500e3); expect(s.flow.income).toBe(0); expect(s.flow.expense).toBe(0); expect(s.flow.adjustments).toBe(500e3);
    const neg = snapshot([T({ id: "a", type: "ADJUSTMENT", amount: 100e3, fromAccountId: "cash" })]);
    expect(neg.flow.adjustments).toBe(-100e3); expect(neg.b.money.cash).toBe(-100e3);
  });
  it("TX-10 Chi tiêu tháng âm vẫn hiển thị", () => {
    const s = snapshot([T({ id: "r", type: "REFUND", amount: 300e3, toAccountId: "vcb", categoryKey: "cho" })]);
    expect(s.flow.expense).toBe(-300e3);
  });
  it("TX-11 trả góp kỳ: gốc 10tr TRANSFER + lãi 1,2tr EXPENSE", () => {
    const txs = loanPayment({ id: "p", walletId: "cash", loanId: "loan", principal: 10e6, interest: 1.2e6, on: "2026-12-10" });
    expect(txs.map((t) => t.type)).toEqual(["TRANSFER", "EXPENSE"]);
    const s = snapshot([open("o", "cash", 20e6), T({ id: "l", type: "ADJUSTMENT", amount: 120e6, fromAccountId: "loan" }), ...txs]);
    expect(s.b.money.loan).toBe(-110e6); expect(s.flow.expense).toBe(1.2e6); expect(s.b.money.cash).toBe(8.8e6);
    expect(loanPayment({ id: "p", walletId: "cash", loanId: "loan", principal: 0, interest: 0, on: "2026-12-10" })).toEqual([]);
  });
  it("TX-12 sổ đáo hạn không tái tục: lãi 5tr là thu nhập, gốc 100tr về ví", () => {
    const txs = savingsMaturity({ id: "m", savingsId: "sav", walletId: "vcb", principal: 100e6, interest: 5e6, on: "2026-12-15" });
    const s = snapshot([open("o", "sav", 100e6), ...txs]);
    expect(s.flow.income).toBe(5e6); expect(s.b.money.sav).toBe(0); expect(s.b.money.vcb).toBe(105e6);
    expect(savingsMaturity({ id: "m", savingsId: "sav", walletId: "vcb", principal: 1, interest: 0, on: "2026-12-15" })).toHaveLength(1);
  });
  it("TX-13 tái tục cộng lãi: sổ cũ về 0, sổ mới 105tr", () => {
    const accounts = [...accs, A("sav2", "SAVINGS_DEPOSIT")];
    const r = savingsRenewal({ id: "r", oldId: "sav", newId: "sav2", principal: 100e6, interest: 5e6, on: "2026-12-15" });
    expect(r.newPrincipal).toBe(105e6);
    const s = snapshot([open("o", "sav", 100e6), ...r.txs], accounts);
    expect(s.b.money.sav).toBe(0); expect(s.b.money.sav2).toBe(105e6);
    expect(savingsRenewal({ id: "r", oldId: "sav", newId: "sav2", principal: 1, interest: 0, on: "2026-12-15" }).txs).toHaveLength(1);
  });
});

describe("TX-14..16, 20: vàng", () => {
  const start = [open("o", "cash", 20e6)];
  const buy = buyAsset({ id: "b", walletId: "cash", assetId: "gold", amount: 8e6, quantity: 1, on: "2026-12-05" });
  it("TX-14 mua 1 chỉ 8tr: quantity +1, TSR không đổi", () => {
    const s = snapshot([...start, ...buy]);
    expect(s.b.quantity.gold).toBe(1); expect(s.b.money.gold).toBe(8e6); expect(s.nw.net).toBe(20e6); expect(s.flow.expense).toBe(0);
  });
  it("TX-15 bán 1 chỉ giá vốn 8tr, giá bán 8,5tr: lãi 500k KHÔNG vào Thu nhập tháng", () => {
    const sell = sellAsset({ id: "s", assetId: "gold", walletId: "cash", costBasis: 8e6, proceeds: 8.5e6, quantity: 1, on: "2026-12-20" });
    const s = snapshot([...start, ...buy, ...sell]);
    expect(s.flow.income).toBe(0); expect(s.flow.investmentIncome).toBe(500e3);
    expect(s.b.money.cash).toBe(20.5e6); expect(s.b.quantity.gold).toBe(0); expect(s.nw.net).toBe(20.5e6);
    const loss = sellAsset({ id: "s", assetId: "gold", walletId: "cash", costBasis: 8e6, proceeds: 7.5e6, quantity: 1, on: "2026-12-20" });
    expect(snapshot([...start, ...buy, ...loss]).flow.investmentExpense).toBe(500e3);
    expect(snapshot([...start, ...buy, ...loss]).flow.expense).toBe(0);
    expect(sellAsset({ id: "s", assetId: "gold", walletId: "cash", costBasis: 8e6, proceeds: 8e6, quantity: 1, on: "2026-12-20" })).toHaveLength(1);
  });
  it("TX-16 định giá 8tr → 8,6tr/chỉ: TSR +600k, không sinh giao dịch", () => {
    const txs = [...start, ...buy];
    const b = computeBalances(accs, txs);
    const value = holdingValue(b.quantity.gold, 8.6e6);
    const nw = computeNetWorth(accs, b, { gold: value });
    expect(nw.net).toBe(20.6e6);
    expect(unrealizedPnL(value, 8e6)).toEqual({ amount: 600e3, percent: 0.075 });
    expect(unrealizedPnL(0, 0).percent).toBeNull();
  });
  it("TX-20 quy đổi 85tr/lượng → 8,5tr/chỉ; 1 chỉ = 3,75 g", () => {
    expect(goldPricePerChi(85e6, "LUONG")).toBe(8.5e6);
    expect(goldPricePerChi(8.5e6, "CHI")).toBe(8.5e6);
    expect(goldPricePerChi(2_266_667, "GRAM")).toBe(8_500_001);
    expect(toChi(1, "LUONG")).toBe(10); expect(toChi(3.75, "GRAM")).toBe(1); expect(toChi(2, "CHI")).toBe(2);
    expect(chiToGram(1)).toBe(3.75);
    expect(() => goldPricePerChi(-1, "CHI")).toThrow();
  });
  it("giá vốn bình quân phần bán, tiết kiệm, ngoại tệ", () => {
    expect(costOfSold(24e6, 3, 1)).toBe(8e6);
    expect(() => costOfSold(24e6, 3, 4)).toThrow(); expect(() => costOfSold(1, 0, 0)).toThrow();
    expect(savingsInterest(100e6, 5, 12)).toBe(5e6);
    expect(accruedInterest(100e6, 5, "2026-01-01", "2026-12-31")).toBe(Math.round((100e6 * 5 * 364) / 36500));
    expect(accruedInterest(100e6, 5, "2026-06-01", "2026-01-01")).toBe(0);
    expect(maturityDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(foreignValue(100, 25_400)).toBe(2_540_000);
  });
});

describe("TX-17..19, kiểm tra hợp lệ", () => {
  const idx = indexAccounts(accs);
  it("TX-17 tách hóa đơn: tổng dòng phải khớp", () => {
    const ok = T({ id: "1", type: "EXPENSE", amount: 1e6, fromAccountId: "cash", splits: [{ categoryKey: "cho", amount: 700e3 }, { categoryKey: "sua-bim", amount: 300e3 }] });
    expect(validateTx(ok, idx)).toEqual([]);
    const s = snapshot([ok]);
    expect(s.flow.byCategory).toEqual({ cho: 700e3, "sua-bim": 300e3 }); expect(s.flow.expense).toBe(1e6);
    const bad = { ...ok, splits: [{ categoryKey: "cho", amount: 700e3 }, { categoryKey: "sua-bim", amount: 299_999 }] };
    expect(validateTx(bad, idx)).toContain("SPLIT_MISMATCH");
    const refundSplit = snapshot([ok, T({ id: "r", type: "REFUND", amount: 100e3, toAccountId: "cash", refundOfTxId: "1", categoryKey: "cho" })]);
    expect(refundSplit.flow.byCategory.cho).toBe(600e3);
  });
  it("TX-18 cùng client_id chỉ 1 bản ghi", () => {
    const t = T({ id: "1", clientId: "c1", type: "INCOME", amount: 1e6, toAccountId: "cash", categoryKey: "luong" });
    expect(activeTxs([t, { ...t, id: "2" }])).toHaveLength(1);
    expect(snapshot([t, { ...t, id: "2" }]).b.money.cash).toBe(1e6);
  });
  it("TX-19 xóa mềm hoàn lại số dư, khôi phục được", () => {
    const t = T({ id: "1", type: "INCOME", amount: 1e6, toAccountId: "cash", categoryKey: "luong" });
    expect(snapshot([{ ...t, deletedAt: "2026-12-06" }]).b.money.cash).toBe(0);
    expect(snapshot([{ ...t, deletedAt: null }]).b.money.cash).toBe(1e6);
  });
  it("các lỗi hợp lệ theo loại", () => {
    const v = (t: Partial<LedgerTx>) => validateTx({ id: "x", type: "EXPENSE", occurredOn: "2026-12-05", amount: 1, ...t }, idx);
    expect(v({ amount: 0 })).toContain("AMOUNT_INVALID");
    expect(v({ amount: 1.5 })).toContain("AMOUNT_INVALID");
    expect(v({ fromAccountId: "cash", categoryKey: "cho", amount: 1e18 })).toContain("AMOUNT_INVALID");
    expect(v({ categoryKey: "cho" })).toContain("FROM_REQUIRED");
    expect(v({ type: "INCOME", categoryKey: "luong" })).toContain("TO_REQUIRED");
    expect(v({ type: "TRANSFER", fromAccountId: "cash", toAccountId: "cash" })).toContain("SAME_ACCOUNT");
    expect(v({ type: "REIMBURSEMENT", fromAccountId: "cash", toAccountId: "vcb" })).toContain("RECEIVABLE_REQUIRED");
    expect(v({ type: "ADJUSTMENT", fromAccountId: "cash", toAccountId: "vcb" })).toContain("ADJUSTMENT_ONE_SIDE");
    expect(v({ type: "ADJUSTMENT" })).toContain("ADJUSTMENT_ONE_SIDE");
    expect(v({ fromAccountId: "cash" })).toContain("CATEGORY_REQUIRED");
    expect(v({ fromAccountId: "nope", categoryKey: "cho" })).toContain("UNKNOWN_ACCOUNT");
    expect(v({ type: "REFUND", toAccountId: "cash" })).toEqual([]);
    expect(v({ type: "TRANSFER", fromAccountId: "cash", toAccountId: "vcb" })).toEqual([]);
  });
});

describe("GOLD-01/02: kịch bản tổng hợp", () => {
  const flow = [
    open("o", "cash", 0),
    T({ id: "1", type: "INCOME", amount: 30e6, toAccountId: "vcb", categoryKey: "luong" }),
    T({ id: "2", type: "EXPENSE", amount: 5e6, fromAccountId: "card", categoryKey: "cho" }),
    T({ id: "3", type: "TRANSFER", amount: 5e6, fromAccountId: "vcb", toAccountId: "card" }),
    T({ id: "5", type: "REIMBURSEMENT", amount: 1e6, fromAccountId: "vcb", toAccountId: "recv" }),
    T({ id: "6", type: "REFUND", amount: 200e3, toAccountId: "vcb", refundOfTxId: "2", categoryKey: "cho" }),
    ...buyAsset({ id: "7", walletId: "vcb", assetId: "gold", amount: 8e6, quantity: 1, on: "2026-12-05" }),
  ];
  it("GOLD-01 nạp mục tiêu cách a (chuyển sang TK riêng)", () => {
    const s = snapshot([...flow, T({ id: "4", type: "TRANSFER", amount: 2e6, fromAccountId: "vcb", toAccountId: "goal" })]);
    expect(s.flow.income).toBe(30e6); expect(s.flow.expense).toBe(4.8e6); expect(s.flow.savingRate).toBeCloseTo(0.84, 10);
    expect(s.nw.net).toBe(25.2e6); expect(s.nw.receivable).toBe(1e6); expect(s.b.money.card).toBe(0);
  });
  it("GOLD-02 nạp mục tiêu cách b (dành riêng): số dư không giảm, khả dụng giảm 2tr", () => {
    const s = snapshot(flow);
    expect(s.flow.income).toBe(30e6); expect(s.flow.expense).toBe(4.8e6); expect(s.nw.net).toBe(25.2e6);
    expect(s.b.money.vcb).toBe(30e6 - 5e6 - 1e6 + 200e3 - 8e6);
    expect(availableBalance(s.b.money.vcb, [2e6])).toBe(s.b.money.vcb - 2e6);
  });
});

describe("EAR-01/02: dành riêng", () => {
  it("EAR-01 VCB 50tr dành 10tr → khả dụng 40tr, TSR không đổi", () => {
    const s = snapshot([open("o", "vcb", 50e6)]);
    expect(availableBalance(s.b.money.vcb, [10e6])).toBe(40e6); expect(s.nw.net).toBe(50e6);
  });
  it("EAR-02 dành riêng vượt số dư bị từ chối", () => {
    expect(canEarmark(50e6, [], 50e6)).toBe(true);
    expect(canEarmark(50e6, [10e6], 40e6 + 1)).toBe(false);
    expect(canEarmark(50e6, [], 0)).toBe(false);
    expect(canEarmark(50e6, [], 1.5)).toBe(false);
  });
});

describe("2 lớp quỹ (L2-01..04)", () => {
  const H = "chong", W = "vo";
  const l2: LedgerAccount[] = [
    A("h-priv", "BANK", "PRIVATE", H), A("w-card", "CREDIT_CARD", "PRIVATE", W), A("w-priv", "BANK", "PRIVATE", W), A("fund", "BANK", "SHARED"),
  ];
  const txs: LedgerTx[] = [
    T({ id: "1", type: "INCOME", amount: 25e6, toAccountId: "h-priv", categoryKey: "luong", memberId: H }),
    T({ id: "2", type: "TRANSFER", amount: 15e6, fromAccountId: "h-priv", toAccountId: "fund", memberId: H }),
    T({ id: "3", type: "INCOME", amount: 12e6, toAccountId: "fund", categoryKey: "luong", memberId: W }),
    T({ id: "4", type: "EXPENSE", amount: 1e6, fromAccountId: "w-card", categoryKey: "dien", isFamilyExpense: true, memberId: W }),
    T({ id: "5", type: "EXPENSE", amount: 8e6, fromAccountId: "fund", categoryKey: "cho", memberId: H }),
  ];
  it("L2-01 Thu GĐ 28tr · Chi GĐ 9tr · Quỹ chung +19tr", () => {
    const f = summarizeFlow(l2, txs, range);
    expect(f.income).toBe(28e6); expect(f.expense).toBe(9e6);
    expect(computeBalances(l2, txs).money.fund).toBe(19e6);
    expect(f.saving).toBe(19e6);
  });
  it("L2-02 chế độ 'Của tôi' của chồng: Thu 25tr, 15tr là chuyển khoản, không thấy TK riêng vợ", () => {
    const f = summarizeFlow(l2, txs, { ...range, mode: "MINE", viewerId: H });
    expect(f.income).toBe(25e6); expect(f.expense).toBe(0); expect(f.contributionTotal).toBe(15e6);
    expect(visibleAccounts(l2, "MINE", H).map((a) => a.id)).toEqual(["h-priv", "fund"]);
    expect(visibleAccounts(l2, "FAMILY", H).map((a) => a.id)).toEqual(["fund"]);
  });
  it("L2-03 rút quỹ chung 3tr: thu nhập ròng −3tr, Chi không đổi", () => {
    const withdraw = [...txs, T({ id: "6", type: "TRANSFER", amount: 3e6, fromAccountId: "fund", toAccountId: "w-priv", memberId: W })];
    const base = summarizeFlow(l2, txs, range), f = summarizeFlow(l2, withdraw, range);
    expect(f.withdrawals).toBe(3e6); expect(f.netIncome).toBe(base.netIncome - 3e6); expect(f.expense).toBe(base.expense);
    const mine = summarizeFlow(l2, withdraw, { ...range, mode: "MINE", viewerId: W });
    expect(mine.withdrawals).toBe(3e6);
  });
  it("L2-04 đóng góp theo thành viên: chồng 15tr · vợ 1tr", () => {
    const f = summarizeFlow(l2, txs, range);
    expect(f.contributions).toEqual({ [H]: 15e6, [W]: 1e6 });
  });
  it("chi riêng không cho cả nhà không vào báo cáo gia đình; hoàn tiền khoản chi hộ cả nhà giảm đóng góp", () => {
    const own = [T({ id: "9", type: "EXPENSE", amount: 2e6, fromAccountId: "w-card", categoryKey: "quan-ao", memberId: W })];
    expect(summarizeFlow(l2, own, range).expense).toBe(0);
    expect(summarizeFlow(l2, own, { ...range, mode: "MINE", viewerId: W }).expense).toBe(2e6);
    const refund = [...txs, T({ id: "7", type: "REFUND", amount: 400e3, toAccountId: "w-card", refundOfTxId: "4", categoryKey: "dien" })];
    const f = summarizeFlow(l2, refund, range);
    expect(f.expense).toBe(9e6 - 400e3); expect(f.contributions[W]).toBe(600e3); expect(f.income).toBe(28e6 - 400e3);
    const refMine = summarizeFlow(l2, [...own, T({ id: "8", type: "REFUND", amount: 500e3, toAccountId: "w-card", categoryKey: "quan-ao" })], { ...range, mode: "MINE", viewerId: W });
    expect(refMine.expense).toBe(1.5e6);
    const refOther = summarizeFlow(l2, [T({ id: "8", type: "REFUND", amount: 500e3, toAccountId: "w-card", categoryKey: "quan-ao" })], range);
    expect(refOther.expense).toBe(0);
  });
  it("thu đầu tư và chi đầu tư không vào Thu/Chi; điều chỉnh chỉ tính TK nhìn thấy", () => {
    const x: LedgerTx[] = [
      T({ id: "1", type: "INCOME", amount: 500e3, toAccountId: "fund", categoryKey: "lai-lo-dau-tu", isInvestment: true }),
      T({ id: "2", type: "EXPENSE", amount: 100e3, fromAccountId: "fund", categoryKey: "phi-dau-tu", isInvestment: true }),
      T({ id: "3", type: "ADJUSTMENT", amount: 70e3, toAccountId: "w-priv" }),
      T({ id: "4", type: "ADJUSTMENT", amount: 30e3, toAccountId: "fund" }),
      T({ id: "5", type: "INCOME", amount: 9e6, toAccountId: "w-priv", categoryKey: "luong", memberId: W }),
      T({ id: "6", type: "EXPENSE", amount: 5e3, fromAccountId: "fund", categoryKey: "cho", occurredOn: "2027-01-01" }),
    ];
    const f = summarizeFlow(l2, x, range);
    expect(f).toMatchObject({ income: 0, expense: 0, investmentIncome: 500e3, investmentExpense: 100e3, adjustments: 30e3 });
    expect(f.savingRate).toBeNull();
    const m = summarizeFlow(l2, x, { ...range, mode: "MINE", viewerId: W });
    expect(m.adjustments).toBe(100e3); expect(m.income).toBe(9e6); expect(m.investmentIncome).toBe(0);
    const refInv = summarizeFlow(l2, [
      T({ id: "a", type: "EXPENSE", amount: 100e3, fromAccountId: "fund", categoryKey: "phi-dau-tu", isInvestment: true }),
      T({ id: "b", type: "REFUND", amount: 100e3, toAccountId: "fund", refundOfTxId: "a" }),
    ], range);
    expect(refInv.expense).toBe(0);
  });
});

describe("Tài sản ròng & thanh khoản", () => {
  it("sổ tiết kiệm chỉ tính gốc dù có định giá; nợ vay tính âm; liquid chỉ ví/ngân hàng", () => {
    const txs = [open("a", "sav", 100e6), open("b", "cash", 3e6), T({ id: "c", type: "ADJUSTMENT", amount: 120e6, fromAccountId: "loan" }),
      T({ id: "d", type: "ADJUSTMENT", amount: 1e6, fromAccountId: "vcb" })];
    const b = computeBalances(accs, txs);
    const nw = computeNetWorth(accs, b, { sav: 999e9 });
    expect(nw.assets).toBe(102e6); expect(nw.debts).toBe(120e6); expect(nw.net).toBe(-18e6);
    expect(nw.byType.SAVINGS_DEPOSIT).toBe(100e6); expect(nw.byType.LOAN).toBe(-120e6);
    expect(liquidBalance(accs, b)).toBe(3e6);
  });
  it("giao dịch với tài khoản lạ bị bỏ qua khi tính số dư", () => {
    const b = computeBalances(accs, [T({ id: "z", type: "INCOME", amount: 5, toAccountId: "ghost", categoryKey: "luong" }),
      T({ id: "y", type: "EXPENSE", amount: 5, fromAccountId: "ghost", categoryKey: "cho", quantityDelta: 1 })]);
    expect(Object.values(b.money).every((v) => v === 0)).toBe(true);
  });
});

import { buildYearSeries } from "./reports";
describe("Chuỗi số liệu theo tháng (biểu đồ Tổng quan)", () => {
  const acc: LedgerAccount[] = [A("fund", "BANK"), A("h", "BANK", "PRIVATE", "chong")];
  const txs: LedgerTx[] = [
    T({ id: "1", type: "INCOME", amount: 12e6, toAccountId: "fund", categoryKey: "luong", occurredOn: "2026-01-10" }),
    T({ id: "2", type: "INCOME", amount: 5e6, toAccountId: "fund", categoryKey: "thuong", occurredOn: "2026-01-12" }),
    T({ id: "3", type: "INCOME", amount: 1e6, toAccountId: "fund", categoryKey: "cashback", occurredOn: "2026-01-13" }),
    T({ id: "4", type: "TRANSFER", amount: 15e6, fromAccountId: "h", toAccountId: "fund", memberId: "chong", occurredOn: "2026-01-14" }),
    T({ id: "5", type: "EXPENSE", amount: 2e6, fromAccountId: "fund", categoryKey: "cho", occurredOn: "2026-02-03" }),
    T({ id: "6", type: "EXPENSE", amount: 1e6, fromAccountId: "h", categoryKey: "dien", isFamilyExpense: true, memberId: "chong", occurredOn: "2026-02-04" }),
    T({ id: "7", type: "REFUND", amount: 1e6, toAccountId: "h", refundOfTxId: "6", occurredOn: "2026-02-05" }),
  ];
  it("12 tháng, chia thu theo loại và chi theo Lọ", () => {
    const y = buildYearSeries(acc, txs, 2026, "FAMILY");
    expect(y).toHaveLength(12);
    expect(y[0]).toMatchObject({ label: "T1", income: 33e6, expense: 0 });
    expect(y[0].incomeByGroup).toEqual({ SALARY: 12e6, BONUS: 5e6, CONTRIB: 15e6, OTHER: 1e6 });
    expect(y[1].expense).toBe(2e6); expect(y[1].byJar.NEC).toBe(2e6);
    expect(y[1].incomeByGroup.CONTRIB).toBe(0); // chi hộ cả nhà đã được hoàn lại
    expect(y[11].income).toBe(0);
  });
  it("chế độ 'Của tôi' không có số liệu Lọ", () => {
    const y = buildYearSeries(acc, txs, 2026, "MINE", "chong");
    expect(y[1].byJar.NEC).toBe(0); expect(y[1].expense).toBe(0);
  });
});
