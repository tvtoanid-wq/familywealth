import { describe, expect, it } from "vitest";
import { BACKUP_VERSION, previewRestore } from "@/lib/export/backup";

const A = "11111111-1111-4111-8111-111111111111", C = "22222222-2222-4222-8222-222222222222";
const T1 = "33333333-3333-4333-8333-333333333333", T2 = "44444444-4444-4444-8444-444444444444", T3 = "55555555-5555-4555-8555-555555555555";
const tx = (id: string, o: object = {}) => ({ clientId: id, type: "EXPENSE", occurredOn: "2026-12-01", amount: 100, fromAccountId: A, toAccountId: null, lines: [{ categoryId: C, amount: 100 }], isFamilyExpense: false, note: null, ...o });
const file = (txs: object[], v: number = BACKUP_VERSION) => ({ schema_version: v, exported_at: "x", family_name: "N", mode: "FAMILY", accounts: [], categories: [], transactions: txs, goals: [], events: [] });
const run = (raw: unknown, existing: string[] = [], acc = [A], cat = [C]) => previewRestore(raw, new Set(existing), new Set(acc), new Set(cat)).preview;

describe("khôi phục (BKP-*)", () => {
  it("BKP-01: tệp rác / sai phiên bản bị từ chối", () => {
    expect(run({ hello: 1 }).ok).toBe(false);
    expect(run(file([], 2)).errors[0]).toContain("chưa được hỗ trợ");
    expect(run(null).ok).toBe(false);
  });
  it("BKP-02: xem trước đếm đúng: thêm lại / đã có / không quyền", () => {
    const p = run(file([tx(T1), tx(T2), tx(T3, { fromAccountId: "99999999-9999-4999-8999-999999999999" })]), [T2]);
    expect(p).toMatchObject({ ok: true, toRestore: 1, skippedExisting: 1, skippedUnknownAccount: 1 });
  });
  it("BKP-03: tổng dòng danh mục lệch số tiền → báo lỗi", () => {
    expect(run(file([tx(T1, { lines: [{ categoryId: C, amount: 60 }] })])).ok).toBe(false);
  });
  it("BKP-04: danh mục không còn → bỏ qua, không lỗi", () => {
    expect(run(file([tx(T1)]), [], [A], []).toRestore).toBe(0);
  });
});
