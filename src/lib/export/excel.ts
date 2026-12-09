import ExcelJS from "exceljs";
import type { View } from "@/lib/core/view";
import type { TxNames } from "@/components/app/TxItem";
import { ACCOUNT_TYPES } from "@/lib/core/accounts";

const VND = '#,##0 "₫"';
const TX_LABEL: Record<string, string> = { INCOME: "Thu nhập", EXPENSE: "Chi tiêu", TRANSFER: "Chuyển khoản", REIMBURSEMENT: "Chi hộ", REFUND: "Hoàn tiền", ADJUSTMENT: "Điều chỉnh" };

export interface ExportCtx { familyName: string; mode: "FAMILY" | "MINE"; today: string; names: TxNames; viewerName: string; memberNames?: Record<string, string> }

export const exportFileName = (today: string, familyName: string): string =>
  `${today.replaceAll("-", "")}_FamilyWealth_${familyName.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]+/g, "")}.xlsx`;

function head(ws: ExcelJS.Worksheet, cols: { h: string; w: number; money?: boolean }[]) {
  ws.columns = cols.map((c) => ({ header: c.h, width: c.w, style: c.money ? { numFmt: VND } : {} }));
  const r = ws.getRow(1); r.font = { bold: true }; r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEF7" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}
/** Dòng tổng bằng công thức SUM sống. */
function total(ws: ExcelJS.Worksheet, label: string, col: string, from: number, to: number, labelCol = "A") {
  const r = ws.addRow([]);
  r.getCell(labelCol).value = label; r.getCell(labelCol).font = { bold: true };
  const c = r.getCell(col); c.value = { formula: to >= from ? `SUM(${col}${from}:${col}${to})` : "0" }; c.numFmt = VND; c.font = { bold: true };
}

/** Dựng workbook theo chế độ xem hiện tại; chỉ gồm dữ liệu người xuất được phép thấy (v đã lọc theo quyền). */
export function buildWorkbook(v: View, x: ExportCtx): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Ví Nhà Mình"; wb.created = new Date();
  const modeLabel = x.mode === "FAMILY" ? "Gia đình" : `Của tôi (${x.viewerName})`;

  // 01
  const s1 = wb.addWorksheet("01_SucKhoe_va_TaiSanRong");
  head(s1, [{ h: "Chỉ tiêu", w: 38 }, { h: "Giá trị", w: 22, money: true }, { h: "Ghi chú", w: 50 }]);
  s1.addRow(["Chế độ xem", modeLabel]); s1.addRow(["Ngày xuất", x.today]);
  const a = s1.addRow(["Tổng tài sản", v.nw.assets]); const d = s1.addRow(["Tổng nợ", v.nw.debts]);
  const n = s1.addRow(["Tài sản ròng", { formula: `B${a.number}-B${d.number}` }]); n.font = { bold: true }; n.getCell(2).numFmt = VND;
  for (const r of [a, d]) r.getCell(2).numFmt = VND;
  s1.addRow(["Thu tháng này", v.flow.income]).getCell(2).numFmt = VND;
  s1.addRow(["Chi tháng này", v.flow.expense]).getCell(2).numFmt = VND;
  const h = v.health;
  const hs = s1.addRow(["Điểm sức khỏe tài chính", h.total ?? "Chưa đủ dữ liệu", h.gradeLabel ?? ""]); hs.getCell(2).numFmt = "0";
  s1.addRow(["  Runway (điểm)", h.points.runway]).getCell(2).numFmt = "0.0";
  s1.addRow(["  Tiết kiệm (điểm)", h.points.savingRate]).getCell(2).numFmt = "0.0";
  s1.addRow(["  DTI (điểm)", h.points.dti]).getCell(2).numFmt = "0.0";
  for (const t of h.notes) s1.addRow(["", "", t]);

  // 02
  const s2 = wb.addWorksheet("02_ChiTiet_TaiSan_NoiLuu");
  head(s2, [{ h: "Tài khoản", w: 32 }, { h: "Loại", w: 22 }, { h: "Nơi lưu", w: 24 }, { h: "Phạm vi", w: 10 }, { h: "Số dư (₫)", w: 18, money: true }, { h: "Giá trị ước tính (₫)", w: 20, money: true }]);
  for (const ac of v.visible) s2.addRow([ac.name, ACCOUNT_TYPES[ac.type].label, ac.place, ac.scope === "SHARED" ? "Chung" : "Riêng", v.balances.money[ac.id] ?? 0, v.valuations[ac.id] ?? null]);
  total(s2, "Tổng số dư", "E", 2, s2.rowCount);

  // 03
  const s3 = wb.addWorksheet("03_PhanBo_6ChiecLo");
  head(s3, [{ h: "Lọ", w: 30 }, { h: "Ngân sách (₫)", w: 18, money: true }, { h: "Đã dùng (₫)", w: 18, money: true }, { h: "Còn lại (₫)", w: 18, money: true }, { h: "% đã dùng", w: 12 }]);
  v.budget.jars.forEach((j, i) => { const r = s3.addRow([j.name, j.budget, j.used, { formula: `B${i + 2}-C${i + 2}` }, { formula: `IF(B${i + 2}=0,0,C${i + 2}/B${i + 2})` }]); r.getCell(4).numFmt = VND; r.getCell(5).numFmt = "0%"; });
  total(s3, "Tổng", "B", 2, s3.rowCount); { const r = s3.lastRow!; for (const c of ["C", "D"]) { r.getCell(c).value = { formula: `SUM(${c}2:${c}${r.number - 1})` }; r.getCell(c).numFmt = VND; } }

  // 04
  const s4 = wb.addWorksheet("04_Bang_MucTieu_TichLuy");
  head(s4, [{ h: "Mục tiêu", w: 28 }, { h: "Mục tiêu (₫)", w: 18, money: true }, { h: "Đã tích lũy (₫)", w: 18, money: true }, { h: "Còn thiếu (₫)", w: 18, money: true }, { h: "% hoàn thành", w: 14 }, { h: "Bắt đầu", w: 12 }, { h: "Hạn", w: 12 }, { h: "Cần góp/tháng (₫)", w: 18, money: true }, { h: "Trạng thái", w: 16 }]);
  v.goals.forEach((g, i) => { const r = i + 2; const row = s4.addRow([g.name, g.target, g.current, { formula: `MAX(B${r}-C${r},0)` }, { formula: `MIN(C${r}/B${r},1)` }, g.startOn, g.deadline, g.need, String(g.status)]); row.getCell(4).numFmt = VND; row.getCell(5).numFmt = "0%"; });

  // 05
  const s5 = wb.addWorksheet("05_So_GiaoDich_ThuChi");
  head(s5, [{ h: "Ngày", w: 12 }, { h: "Loại", w: 14 }, { h: "Danh mục", w: 26 }, { h: "Từ", w: 24 }, { h: "Đến", w: 24 }, { h: "Số tiền (₫)", w: 18, money: true }, { h: "Ghi chú", w: 30 }]);
  const ids = new Set(v.visible.map((q) => q.id));
  for (const t of v.recent) {
    if (!((t.fromAccountId && ids.has(t.fromAccountId)) || (t.toAccountId && ids.has(t.toAccountId)) || (x.mode === "FAMILY" && t.isFamilyExpense))) continue;
    s5.addRow([t.occurredOn, TX_LABEL[t.type] ?? t.type, t.categoryKey ? x.names.categories[t.categoryKey] ?? "" : "", t.fromAccountId ? x.names.accounts[t.fromAccountId] ?? "" : "", t.toAccountId ? x.names.accounts[t.toAccountId] ?? "" : "", t.amount, t.note ?? ""]);
  }
  // Tổng thu / chi bằng SUMIF sống
  const last = s5.rowCount;
  for (const [lab, kind] of [["Tổng thu nhập", "Thu nhập"], ["Tổng chi tiêu", "Chi tiêu"]] as const) {
    const r = s5.addRow([]); r.getCell(1).value = lab; r.getCell(1).font = { bold: true };
    r.getCell(6).value = { formula: `SUMIF(B2:B${last},"${kind}",F2:F${last})` }; r.getCell(6).numFmt = VND; r.getCell(6).font = { bold: true };
  }

  // 06
  const s6 = wb.addWorksheet("06_CongNo_LichTraNo");
  head(s6, [{ h: "Khoản vay", w: 28 }, { h: "Kỳ", w: 8 }, { h: "Ngày đến hạn", w: 14 }, { h: "Gốc (₫)", w: 16, money: true }, { h: "Lãi (₫)", w: 16, money: true }, { h: "Phải trả (₫)", w: 16, money: true }, { h: "Đã trả", w: 10 }]);
  for (const l of v.loans) for (const row of l.rows) { const r = s6.rowCount + 1; s6.addRow([x.names.accounts[l.accountId] ?? "Khoản vay", row.no, row.dueOn, row.principal, row.interest, { formula: `D${r}+E${r}` }, row.no <= l.paid ? "Đã trả" : ""]).getCell(6).numFmt = VND; }
  if (s6.rowCount > 1) total(s6, "Tổng", "F", 2, s6.rowCount);

  // 07
  const s7 = wb.addWorksheet("07_DongGop_QuyChung");
  head(s7, [{ h: "Người đóng góp", w: 30 }, { h: "Số tiền (₫)", w: 18, money: true }]);
  for (const [who, amt] of Object.entries(v.flow.contributions)) s7.addRow([x.memberNames?.[who] ?? who, amt]);
  total(s7, "Tổng đóng góp", "B", 2, s7.rowCount);
  s7.addRow(["Rút quỹ chung", v.flow.withdrawals]).getCell(2).numFmt = VND;
  return wb;
}
