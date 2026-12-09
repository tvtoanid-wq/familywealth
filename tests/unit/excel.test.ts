import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { buildDemoView, demoNames, DEMO_TODAY } from "@/lib/mock/demo";
import { buildWorkbook, exportFileName } from "@/lib/export/excel";

describe("xuất Excel (XLS-*)", () => {
  const wb = buildWorkbook(buildDemoView("FAMILY"), { familyName: "Toàn My", mode: "FAMILY", today: DEMO_TODAY, names: demoNames, viewerName: "Toàn" });
  it("XLS-01: tên file YYYYMMDD_FamilyWealth_TenGiaDinh.xlsx, bỏ dấu", () => {
    expect(exportFileName("2026-12-09", "Toàn My")).toBe("20261209_FamilyWealth_ToanMy.xlsx");
    expect(exportFileName("2026-12-09", "Đức & Lan")).toBe("20261209_FamilyWealth_DucLan.xlsx");
  });
  it("XLS-02: đủ 7 sheet đúng tên PLAN 6.8", () => {
    expect(wb.worksheets.map((w) => w.name)).toEqual(["01_SucKhoe_va_TaiSanRong", "02_ChiTiet_TaiSan_NoiLuu", "03_PhanBo_6ChiecLo", "04_Bang_MucTieu_TichLuy", "05_So_GiaoDich_ThuChi", "06_CongNo_LichTraNo", "07_DongGop_QuyChung"]);
  });
  it("XLS-03: dòng tổng dùng công thức sống, định dạng ₫", () => {
    const ws = wb.getWorksheet("02_ChiTiet_TaiSan_NoiLuu")!;
    const cell = ws.getRow(ws.rowCount).getCell(5);
    expect((cell.value as { formula: string }).formula).toMatch(/^SUM\(E2:E\d+\)$/);
    expect(cell.numFmt).toBe('#,##0 "₫"');
    const s1 = wb.getWorksheet("01_SucKhoe_va_TaiSanRong")!;
    const net = s1.getRow(6).getCell(2).value as { formula: string };
    expect(net.formula).toBe("B4-B5");
  });
  it("XLS-04: sổ giao dịch có thu/chi bằng SUMIF và ghi/đọc lại file không lỗi", async () => {
    const buf = await wb.xlsx.writeBuffer();
    const back = new ExcelJS.Workbook(); await back.xlsx.load(buf as ArrayBuffer);
    const s5 = back.getWorksheet("05_So_GiaoDich_ThuChi")!;
    expect(s5.rowCount).toBeGreaterThan(10);
    expect(JSON.stringify(s5.getRow(s5.rowCount).getCell(6).value)).toContain("SUMIF");
  });
  it("XLS-05: chế độ Của tôi không chứa tài khoản Riêng của người khác", () => {
    const v = buildDemoView("MINE");
    const w = buildWorkbook(v, { familyName: "X", mode: "MINE", today: DEMO_TODAY, names: demoNames, viewerName: "Toàn" });
    const rows = w.getWorksheet("02_ChiTiet_TaiSan_NoiLuu")!.rowCount - 2;
    expect(rows).toBe(v.visible.length);
  });
});
