const KEY = "fw.notify.read.v1";
export function readKeys(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return new Set(Array.isArray(v) ? v.map(String) : []); } catch { return new Set(); }
}
/** Giữ tối đa 300 khóa mới nhất để không phình dữ liệu. */
export function writeKeys(s: Set<string>): void { localStorage.setItem(KEY, JSON.stringify([...s].slice(-300))); }
