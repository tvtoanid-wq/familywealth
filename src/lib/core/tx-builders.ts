/**
 * Dựng bộ giao dịch cho các nghiệp vụ gồm nhiều bút toán (PLAN 5.3, TX-07, 11–15). Thuần — chỉ trả dữ liệu, không lưu.
 */
import type { LedgerTx } from "./ledger";
import type { Ymd } from "./ymd";

/** Danh mục hệ thống dùng chung với seed DB. */
export const SYSTEM_CATEGORY = {
  loanInterest: "lai-vay",
  writeOff: "chi-ho",
  savingsInterest: "lai-tiet-kiem",
  investmentPnL: "lai-lo-dau-tu",
} as const;

/** "Xóa nợ" khoản phải thu không thu hồi được (TX-07): ghi nhận thành khoản chi. */
export function writeOffReceivable(p: { id: string; receivableId: string; amount: number; on: Ymd }): LedgerTx[] {
  return [{ id: p.id, type: "EXPENSE", occurredOn: p.on, amount: p.amount, fromAccountId: p.receivableId, categoryKey: SYSTEM_CATEGORY.writeOff }];
}

/** Trả nợ một kỳ (TX-11): gốc là TRANSFER giảm nợ, lãi là EXPENSE. */
export function loanPayment(p: { id: string; walletId: string; loanId: string; principal: number; interest: number; on: Ymd }): LedgerTx[] {
  const out: LedgerTx[] = [];
  if (p.principal > 0) out.push({ id: `${p.id}-principal`, type: "TRANSFER", occurredOn: p.on, amount: p.principal, fromAccountId: p.walletId, toAccountId: p.loanId });
  if (p.interest > 0) out.push({ id: `${p.id}-interest`, type: "EXPENSE", occurredOn: p.on, amount: p.interest, fromAccountId: p.walletId, categoryKey: SYSTEM_CATEGORY.loanInterest });
  return out;
}

/** Sổ tiết kiệm đáo hạn không tái tục (TX-12): lãi là thu nhập, gốc chuyển về ví. */
export function savingsMaturity(p: { id: string; savingsId: string; walletId: string; principal: number; interest: number; on: Ymd }): LedgerTx[] {
  const out: LedgerTx[] = [];
  if (p.interest > 0) out.push({ id: `${p.id}-interest`, type: "INCOME", occurredOn: p.on, amount: p.interest, toAccountId: p.walletId, categoryKey: SYSTEM_CATEGORY.savingsInterest });
  out.push({ id: `${p.id}-principal`, type: "TRANSFER", occurredOn: p.on, amount: p.principal, fromAccountId: p.savingsId, toAccountId: p.walletId });
  return out;
}

/**
 * Tái tục cộng lãi (TX-13): sổ cũ nhận lãi rồi chuyển toàn bộ (gốc + lãi) sang sổ mới → sổ cũ về 0.
 * Trả thêm `newPrincipal` để mở sổ mới.
 */
export function savingsRenewal(p: { id: string; oldId: string; newId: string; principal: number; interest: number; on: Ymd }): { txs: LedgerTx[]; newPrincipal: number } {
  const newPrincipal = p.principal + p.interest;
  const txs: LedgerTx[] = [];
  if (p.interest > 0) txs.push({ id: `${p.id}-interest`, type: "INCOME", occurredOn: p.on, amount: p.interest, toAccountId: p.oldId, categoryKey: SYSTEM_CATEGORY.savingsInterest });
  txs.push({ id: `${p.id}-roll`, type: "TRANSFER", occurredOn: p.on, amount: newPrincipal, fromAccountId: p.oldId, toAccountId: p.newId });
  return { txs, newPrincipal };
}

/** Mua tài sản có số lượng (TX-14): TRANSFER theo giá vốn, TSR chưa đổi trước khi định giá. */
export function buyAsset(p: { id: string; walletId: string; assetId: string; amount: number; quantity: number; on: Ymd }): LedgerTx[] {
  return [{ id: p.id, type: "TRANSFER", occurredOn: p.on, amount: p.amount, fromAccountId: p.walletId, toAccountId: p.assetId, quantityDelta: p.quantity }];
}

/**
 * Bán tài sản (TX-15): trả giá vốn về ví bằng TRANSFER, phần lãi/lỗ ghi INCOME/EXPENSE có cờ is_investment
 * (không tính vào Thu nhập/Chi tiêu tháng).
 */
export function sellAsset(p: { id: string; assetId: string; walletId: string; costBasis: number; proceeds: number; quantity: number; on: Ymd }): LedgerTx[] {
  const txs: LedgerTx[] = [
    { id: `${p.id}-cost`, type: "TRANSFER", occurredOn: p.on, amount: p.costBasis, fromAccountId: p.assetId, toAccountId: p.walletId, quantityDelta: -p.quantity },
  ];
  const diff = p.proceeds - p.costBasis;
  if (diff > 0) txs.push({ id: `${p.id}-gain`, type: "INCOME", occurredOn: p.on, amount: diff, toAccountId: p.walletId, categoryKey: SYSTEM_CATEGORY.investmentPnL, isInvestment: true });
  else if (diff < 0) txs.push({ id: `${p.id}-loss`, type: "EXPENSE", occurredOn: p.on, amount: -diff, fromAccountId: p.walletId, categoryKey: SYSTEM_CATEGORY.investmentPnL, isInvestment: true });
  return txs;
}
