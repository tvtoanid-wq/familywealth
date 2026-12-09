import { describe, expect, it } from "vitest";
import { lunarLabel, lunarLong, toLunar } from "@/lib/core/lunar";

describe("âm lịch (LUN-*)", () => {
  it("LUN-01: khớp ảnh app cũ: 09/12/2026 = 1/11 năm Bính Ngọ", () => {
    expect(lunarLabel("2026-12-09")).toBe("1/11 năm Bính Ngọ");
    expect(lunarLong("2026-12-09")).toBe("Ngày 1 tháng 11 năm Bính Ngọ");
  });
  it("LUN-02: mùng 1 Tết các năm", () => {
    const tet: [string, string][] = [["2024-02-10", "Giáp Thìn"], ["2025-01-29", "Ất Tỵ"], ["2026-02-17", "Bính Ngọ"], ["2027-02-06", "Đinh Mùi"]];
    for (const [d, name] of tet) { const l = toLunar(d); expect([l.day, l.month, l.yearName]).toEqual([1, 1, name]); }
  });
  it("LUN-03: ngày cuối năm âm vẫn thuộc năm cũ", () => {
    const l = toLunar("2026-02-16"); expect([l.month, l.year]).toEqual([12, 2025]);
  });
  it("LUN-04: tháng nhuận (2025 nhuận tháng 6) và Trung thu", () => {
    expect(toLunar("2025-07-25")).toMatchObject({ month: 6, leap: true });
    expect(toLunar("2025-10-06")).toMatchObject({ day: 15, month: 8, leap: false });
  });
});
