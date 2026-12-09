/** Hàng đợi giao dịch khi mất mạng (PLAN 7.6). Thuần: nhận một Storage bất kỳ để dễ kiểm thử. */
export interface QueueStore { getItem(k: string): string | null; setItem(k: string, v: string): void }
export const QUEUE_KEY = "fw.txqueue.v1";
export const MAX_QUEUE = 200;

export function readQueue<T extends { clientId: string }>(s: QueueStore): T[] {
  try {
    const v = JSON.parse(s.getItem(QUEUE_KEY) ?? "[]");
    return Array.isArray(v) ? (v as T[]) : [];
  } catch { return []; }
}
export function enqueue<T extends { clientId: string }>(s: QueueStore, item: T): T[] {
  const q = readQueue<T>(s).filter((x) => x.clientId !== item.clientId);
  q.push(item);
  const next = q.slice(-MAX_QUEUE);
  s.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}
export function dequeue<T extends { clientId: string }>(s: QueueStore, clientId: string): T[] {
  const next = readQueue<T>(s).filter((x) => x.clientId !== clientId);
  s.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}
/** Gửi lần lượt từng mục; gặp lỗi mạng (throw) thì dừng, lỗi nghiệp vụ (ok:false) thì bỏ mục đó và đếm. */
export async function flushQueue<T extends { clientId: string }>(
  s: QueueStore, send: (item: T) => Promise<{ ok: boolean }>,
): Promise<{ sent: number; dropped: number; left: number }> {
  let sent = 0, dropped = 0;
  for (const item of readQueue<T>(s)) {
    try {
      const r = await send(item);
      dequeue(s, item.clientId);
      if (r.ok) sent++; else dropped++;
    } catch { break; }
  }
  return { sent, dropped, left: readQueue(s).length };
}
