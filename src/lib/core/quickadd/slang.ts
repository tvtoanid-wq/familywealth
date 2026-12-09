/** Từ lóng số tiền của Quick Add (docs/04 mục D). Khóa đã bỏ dấu, viết thường. */
export const UNIT_VALUES: Record<string, number> = {
  k: 1_000, nghin: 1_000, ngan: 1_000, ng: 1_000,
  tr: 1_000_000, trieu: 1_000_000, cu: 1_000_000, m: 1_000_000,
  xi: 100_000, lit: 100_000,
  ty: 1_000_000_000, ti: 1_000_000_000,
};

/** Đơn vị dễ nhầm với từ thường khi bỏ dấu: chỉ nhận khi người dùng gõ đúng có dấu ("tỉ", "xị"). */
export const NEEDS_DIACRITIC: Record<string, string> = { ti: "ỉ", xi: "ị" };

export const UNIT_PATTERN = Object.keys(UNIT_VALUES).sort((a, b) => b.length - a.length).join("|");
