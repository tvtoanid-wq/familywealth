/** Chia tiền nguyên đồng theo trọng số — phương pháp phần dư lớn nhất (PLAN 5.1, D-02). Tổng luôn khớp tuyệt đối. */

/**
 * Chia `total` (đồng, số nguyên ≥ 0) theo `weights` (số nguyên ≥ 0, VD: 55,10,10,10,10,5).
 * Mỗi phần = floor(total × w / Σw); số đồng còn lại phát cho các phần có phần dư lớn nhất
 * (bằng nhau thì ưu tiên phần đứng trước). Dùng BigInt để không tràn số.
 */
export function allocate(total: number, weights: readonly number[]): number[] {
  if (!Number.isSafeInteger(total) || total < 0) throw new RangeError("Số tiền phải là số nguyên không âm");
  if (weights.length === 0) throw new RangeError("Cần ít nhất một trọng số");
  if (weights.some((w) => !Number.isSafeInteger(w) || w < 0)) throw new RangeError("Trọng số phải là số nguyên không âm");
  const sum = weights.reduce((a, b) => a + BigInt(b), BigInt(0));
  if (sum === BigInt(0)) throw new RangeError("Tổng trọng số phải lớn hơn 0");
  const T = BigInt(total);
  const parts = weights.map((w, i) => {
    const num = T * BigInt(w);
    return { i, base: num / sum, rem: num % sum };
  });
  let left = Number(T - parts.reduce((a, p) => a + p.base, BigInt(0)));
  const order = [...parts].sort((a, b) => (a.rem === b.rem ? a.i - b.i : a.rem > b.rem ? -1 : 1));
  const out = parts.map((p) => p.base);
  for (const p of order) {
    if (left <= 0) break;
    if (p.rem === BigInt(0)) break;
    out[p.i] += BigInt(1);
    left--;
  }
  return out.map(Number);
}

/** Làm tròn LÊN bội số của `step` (mặc định 1.000) — dùng cho "cần góp/tháng". */
export function ceilTo(value: number, step = 1000): number {
  if (step <= 0) throw new RangeError("step phải > 0");
  return Math.ceil(value / step) * step;
}

/** Chia nguyên làm tròn lên: ceil(a / b) với a ≥ 0, b > 0 (số nguyên). */
export function ceilDiv(a: number, b: number): number {
  if (b <= 0) throw new RangeError("Mẫu số phải > 0");
  return Math.floor((a + b - 1) / b);
}

/** Làm tròn nửa lên (half up) về số nguyên đồng. */
export function roundVnd(x: number): number {
  return Math.sign(x) * Math.round(Math.abs(x));
}
