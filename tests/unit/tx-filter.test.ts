import { describe, expect, it } from "vitest";
import { DEFAULT_FILTER, filterTxs } from "@/lib/core/tx-filter";
import type { LedgerTx } from "@/lib/core/ledger";

const names = { accounts: { w1: "Tiền mặt", w2: "VCB" }, categories: { c1: "Đi chợ", c2: "Điện" } };
const t = (id: string, o: Partial<LedgerTx>): LedgerTx => ({ id, type: "EXPENSE", occurredOn: "2026-12-05", amount: 100_000, fromAccountId: "w1", categoryKey: "c1", ...o });
const list = [t("a", {}), t("b", { categoryKey: "c2", fromAccountId: "w2", amount: 450_000 }), t("c", { occurredOn: "2026-11-20", note: "Phở sáng" }), t("d", { type: "INCOME", fromAccountId: null, toAccountId: "w2", categoryKey: null })];
const ids = (f: Partial<typeof DEFAULT_FILTER>) => filterTxs(list, { ...DEFAULT_FILTER, ...f }, "2026-12-09", names).map((x) => x.id);

describe("lọc giao dịch (FLT-*)", () => {
  it("FLT-01: mặc định chỉ tháng này; 'all' lấy hết", () => { expect(ids({})).toEqual(["a", "b", "d"]); expect(ids({ period: "all" })).toHaveLength(4); });
  it("FLT-02: tìm không phân biệt dấu/hoa thường, theo danh mục, ghi chú, ví, số tiền", () => {
    expect(ids({ q: "di cho" })).toEqual(["a"]);
    expect(ids({ q: "DIEN" })).toEqual(["b"]);
    expect(ids({ q: "pho", period: "all" })).toEqual(["c"]);
    expect(ids({ q: "vcb" })).toEqual(["b", "d"]);
    expect(ids({ q: "450000" })).toEqual(["b"]);
  });
  it("FLT-03: lọc theo loại và theo ví (cả đi lẫn đến)", () => { expect(ids({ type: "INCOME" })).toEqual(["d"]); expect(ids({ accountId: "w2" })).toEqual(["b", "d"]); });
  it("FLT-04: nhiều từ phải khớp hết", () => { expect(ids({ q: "cho vcb" })).toEqual([]); });
});
