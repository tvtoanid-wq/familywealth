/** Định giá tài sản: quy đổi vàng, lãi/lỗ, lãi tiết kiệm (PLAN 5.4, TX-14..16, TX-20). */
import { addMonths, diffDays, type Ymd } from "./ymd";

export const GRAM_PER_CHI = 3.75;
export const CHI_PER_LUONG = 10;
export type GoldUnit = "CHI" | "LUONG" | "GRAM";

/** Giá 1 chỉ từ giá nhập theo đơn vị bất kỳ (85 triệu/lượng → 8,5 triệu/chỉ). */
export function goldPricePerChi(price: number, unit: GoldUnit): number {
  if (!(price >= 0)) throw new RangeError("Giá phải ≥ 0");
  if (unit === "CHI") return price;
  if (unit === "LUONG") return Math.round(price / CHI_PER_LUONG);
  return Math.round(price * GRAM_PER_CHI);
}

/** Số lượng nhập theo đơn vị bất kỳ → chỉ. */
export function toChi(quantity: number, unit: GoldUnit): number {
  if (unit === "CHI") return quantity;
  if (unit === "LUONG") return quantity * CHI_PER_LUONG;
  return quantity / GRAM_PER_CHI;
}

export function chiToGram(chi: number): number {
  return chi * GRAM_PER_CHI;
}

/** Giá trị khoản nắm giữ = số lượng × đơn giá, làm tròn đồng. */
export function holdingValue(quantity: number, unitPrice: number): number {
  return Math.round(quantity * unitPrice);
}

/** Lãi/lỗ chưa thực hiện = giá trị hiện tại − giá vốn. Định giá lại KHÔNG sinh giao dịch (TX-16). */
export function unrealizedPnL(currentValue: number, costBasis: number): { amount: number; percent: number | null } {
  const amount = currentValue - costBasis;
  return { amount, percent: costBasis > 0 ? amount / costBasis : null };
}

/** Giá vốn bình quân của phần bán ra (bình quân gia quyền). */
export function costOfSold(totalCost: number, totalQuantity: number, soldQuantity: number): number {
  if (totalQuantity <= 0 || soldQuantity < 0 || soldQuantity > totalQuantity) throw new RangeError("Số lượng bán không hợp lệ");
  return Math.round((totalCost * soldQuantity) / totalQuantity);
}

/** Lãi sổ tiết kiệm đơn: gốc × lãi suất/năm × số tháng/12 (làm tròn đồng). */
export function savingsInterest(principal: number, annualRatePct: number, termMonths: number): number {
  return Math.round((principal * annualRatePct * termMonths) / 1200);
}

/** Lãi dồn tích tạm tính theo ngày (ACT/365) — chỉ để hiển thị, KHÔNG tính vào tổng tài sản (D-06). */
export function accruedInterest(principal: number, annualRatePct: number, openedOn: Ymd, asOf: Ymd): number {
  const days = Math.max(diffDays(openedOn, asOf), 0);
  return Math.round((principal * annualRatePct * days) / 36500);
}

export function maturityDate(openedOn: Ymd, termMonths: number): Ymd {
  return addMonths(openedOn, termMonths);
}

/** Ngoại tệ: số lượng × tỷ giá. */
export function foreignValue(quantity: number, rate: number): number {
  return Math.round(quantity * rate);
}
