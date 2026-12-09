/** Tiền VNĐ: số nguyên đồng, không dùng số thực (D-02). */
export const MAX_VND = 999_999_999_999_999; // < Number.MAX_SAFE_INTEGER, đủ cho tài sản gia đình

/**
 * Đọc số tiền từ ô nhập dạng "1.250.000", "1 250 000", "1250000".
 * Trả về null nếu rỗng/không hợp lệ/có phần lẻ. (Cách gõ "1tr25" thuộc Quick Add — Phase 3.)
 */
export function parseVndInput(input: string): number | null {
  const s = input.trim().replace(/[\s.,_]|₫|đ|vnd/gi, "");
  if (s === "" || !/^\d+$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n > MAX_VND) return null;
  return n;
}

/** 1250000 → "1.250.000 ₫" (dấu chấm ngăn cách hàng nghìn). */
export function formatVnd(amount: number, opts: { symbol?: boolean } = {}): string {
  const sign = amount < 0 ? "−" : "";
  const digits = Math.abs(Math.trunc(amount)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}${digits}${opts.symbol === false ? "" : " ₫"}`;
}

/** Định dạng lại khi đang gõ: "1250000" → "1.250.000". */
export function formatVndTyping(input: string): string {
  const n = parseVndInput(input);
  return n === null ? input.replace(/[^\d]/g, "") : formatVnd(n, { symbol: false });
}

/** Số tiền có dấu rõ ràng (PLAN 7.4): +1.250.000 ₫ / −250.000 ₫; 0 không dấu. */
export function formatVndSigned(amount: number): string {
  return amount > 0 ? `+${formatVnd(amount)}` : formatVnd(amount);
}

/** Tỷ lệ → "84,5%" (tối đa 1 chữ số thập phân, dấu phẩy kiểu Việt Nam). */
export function formatPercent(ratio: number): string {
  const v = Math.round(ratio * 1000) / 10;
  return `${String(v).replace(".", ",")}%`;
}
