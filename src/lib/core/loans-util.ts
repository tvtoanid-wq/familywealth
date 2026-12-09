/** Chia gốc đều thành n kỳ; kỳ cuối bù phần lẻ (tổng luôn đúng). */
export function allocateLast(total: number, n: number): number[] {
  const base = Math.floor(total / n);
  const out = Array<number>(n).fill(base);
  out[n - 1] = total - base * (n - 1);
  return out;
}
