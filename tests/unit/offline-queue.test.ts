import { describe, expect, it } from "vitest";
import { dequeue, enqueue, flushQueue, MAX_QUEUE, readQueue, type QueueStore } from "@/lib/offline-queue";

const mem = (): QueueStore => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }; };

describe("hàng đợi offline", () => {
  it("OFF-01: thêm, không trùng clientId, đọc lại đúng thứ tự", () => {
    const s = mem();
    enqueue(s, { clientId: "a", n: 1 }); enqueue(s, { clientId: "b", n: 2 }); enqueue(s, { clientId: "a", n: 3 });
    expect(readQueue(s).map((x) => x.clientId)).toEqual(["b", "a"]);
  });
  it("OFF-02: dữ liệu hỏng không làm sập", () => {
    const s = mem(); s.setItem("fw.txqueue.v1", "{oops");
    expect(readQueue(s)).toEqual([]);
  });
  it("OFF-03: gửi thành công thì xóa; lỗi nghiệp vụ thì bỏ; lỗi mạng thì dừng và giữ lại", async () => {
    const s = mem();
    for (const id of ["1", "2", "3", "4"]) enqueue(s, { clientId: id });
    const r = await flushQueue(s, async (x) => { if (x.clientId === "3") throw new Error("net"); return { ok: x.clientId !== "2" }; });
    expect(r).toEqual({ sent: 1, dropped: 1, left: 2 });
    expect(readQueue(s).map((x) => x.clientId)).toEqual(["3", "4"]);
  });
  it("OFF-04: giới hạn độ dài hàng đợi", () => {
    const s = mem();
    for (let i = 0; i < MAX_QUEUE + 5; i++) enqueue(s, { clientId: String(i) });
    expect(readQueue(s)).toHaveLength(MAX_QUEUE);
    expect(dequeue(s, "204")).toHaveLength(MAX_QUEUE - 1);
  });
});
