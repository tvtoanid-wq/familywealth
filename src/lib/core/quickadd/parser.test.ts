import { describe, expect, it } from "vitest";
import { parseQuickAdd, rememberHabit, type QuickAddAccount, type QuickAddContext } from "./parser";
import { fold, jarOfCategory } from "./keywords";

const accounts: QuickAddAccount[] = [
  { id: "vcb", name: "VCB lương", aliases: ["vcb", "vietcombank"], type: "BANK" },
  { id: "momo", name: "MoMo", aliases: ["momo"], type: "EWALLET" },
  { id: "cash", name: "Ví tiền mặt", aliases: ["tien mat"], type: "CASH" },
  { id: "card", name: "Thẻ tín dụng", aliases: ["the tin dung"], type: "CREDIT_CARD" },
];
const ctx: QuickAddContext = { today: "2026-12-09", accounts };
const p = (t: string, c = ctx) => parseQuickAdd(t, c);

describe("Quick Add — số tiền (QA-01..07, 15..17)", () => {
  it("QA-01 đi chợ 250k", () => {
    const r = p("đi chợ 250k");
    expect(r).toMatchObject({ amount: 250_000, kind: "EXPENSE", categoryName: "Đi chợ", needsConfirm: false, openForm: false });
  });
  it("QA-02 điện nước 1tr25", () => expect(p("điện nước 1tr25")).toMatchObject({ amount: 1_250_000, kind: "EXPENSE" }));
  it("QA-03 học phí 1tr05", () => expect(p("học phí 1tr05")).toMatchObject({ amount: 1_050_000, categoryKey: "hoc-phi" }));
  it("QA-04 1.5tr và 1,5 triệu", () => {
    expect(p("1.5tr").amount).toBe(1_500_000);
    expect(p("1,5 triệu").amount).toBe(1_500_000);
  });
  it("QA-05 1.250.000", () => expect(p("1.250.000").amount).toBe(1_250_000));
  it("QA-06 sửa xe 2 củ", () => expect(p("sửa xe 2 củ")).toMatchObject({ amount: 2_000_000, kind: "EXPENSE", categoryKey: "sua-xe" }));
  it("QA-07 cafe 1 xị / 3 lít", () => {
    expect(p("cafe 1 xị")).toMatchObject({ amount: 100_000, kind: "EXPENSE", categoryKey: "an-ngoai" });
    expect(p("cafe 3 lít").amount).toBe(300_000);
  });
  it("QA-16 2 tỷ, QA-17 1tr5", () => {
    expect(p("2 tỷ").amount).toBe(2_000_000_000);
    expect(p("1tr5").amount).toBe(1_500_000);
  });
  it("các đơn vị khác: nghìn, ngàn, ng, m, ty, tỉ", () => {
    expect(p("ăn 50 nghìn").amount).toBe(50_000);
    expect(p("ăn 50 ngàn").amount).toBe(50_000);
    expect(p("ăn 50ng").amount).toBe(50_000);
    expect(p("mua 3m").amount).toBe(3_000_000);
    expect(p("nhà 1 ty").amount).toBe(1_000_000_000);
    expect(p("nhà 1 tỉ").amount).toBe(1_000_000_000);
    expect(p("2k5").amount).toBe(2_500);
  });
  it("'ti vi' không bị hiểu là tỉ", () => {
    expect(p("mua 3 ti vi 5tr").amount).toBe(5_000_000);
  });
  it("số nguyên lớn không đơn vị, số thập phân thiếu đơn vị", () => {
    expect(p("tiền nhà 5000000").amount).toBe(5_000_000);
    expect(p("tiền nhà 1.5").amount).toBeNull(); // "1.5" không đơn vị: mơ hồ → không đoán, mở form
  });
  it("QA-14 đổ xăng 80 → 80.000 và hỏi xác nhận", () => {
    expect(p("đổ xăng 80")).toMatchObject({ amount: 80_000, needsConfirm: true, categoryKey: "xang" });
  });
  it("số tiền 0 hoặc vượt trần bị bỏ", () => {
    expect(p("đi chợ 0").amount).toBeNull();
    expect(p("đi chợ 99999999 tỷ").amount).toBeNull();
  });
  it("chọn số có đơn vị thay vì số khác", () => {
    expect(p("mua 2 cái bánh 50k").amount).toBe(50_000);
  });
});

describe("Quick Add — loại giao dịch (QA-08..12, 15)", () => {
  it("QA-08 lương tháng 12 25tr → INCOME, '12' không là tiền", () => {
    expect(p("lương tháng 12 25tr")).toMatchObject({ amount: 25_000_000, kind: "INCOME", categoryKey: "luong" });
  });
  it("lương tháng 13 = Thưởng", () => expect(p("lương tháng 13 10tr")).toMatchObject({ kind: "INCOME", categoryKey: "thuong" }));
  it("QA-09 chuyen vcb sang momo 2tr", () => {
    expect(p("chuyen vcb sang momo 2tr")).toMatchObject({ amount: 2_000_000, kind: "TRANSFER", fromAccountId: "vcb", toAccountId: "momo" });
  });
  it("QA-10 trả thẻ tín dụng 5tr", () => {
    expect(p("trả thẻ tín dụng 5tr")).toMatchObject({ amount: 5_000_000, kind: "TRANSFER", toAccountId: "card" });
    expect(p("trả thẻ tín dụng 5tr từ vcb")).toMatchObject({ toAccountId: "card", fromAccountId: "vcb" });
    expect(p("trả thẻ 5tr", { today: ctx.today, accounts: [] })).toMatchObject({ kind: "TRANSFER", toAccountId: null, fromAccountId: null });
  });
  it("QA-11 hoàn tiền shopee 120k", () => {
    expect(p("hoàn tiền shopee 120k")).toMatchObject({ amount: 120_000, kind: "REFUND", categoryKey: "quan-ao" });
  });
  it("QA-12 ứng hộ anh Nam 500k", () => {
    expect(p("ứng hộ anh Nam 500k")).toMatchObject({ amount: 500_000, kind: "REIMBURSEMENT", counterparty: "anh Nam" });
    expect(p("chi hộ 300k chị Lan").counterparty).toBe("chị Lan");
    expect(p("ứng hộ").counterparty).toBeNull();
  });
  it("QA-15 an pho 50k không dấu", () => {
    expect(p("an pho 50k")).toMatchObject({ amount: 50_000, kind: "EXPENSE", categoryName: "Ăn ngoài, cà phê" });
  });
  it("chữ hoa và dấu thanh khác nhau vẫn nhận", () => {
    expect(p("ĐI CHỢ 250K")).toMatchObject({ amount: 250_000, categoryKey: "cho" });
  });
  it("thu nhập mừng tuổi / cashback", () => {
    expect(p("mừng tuổi 500k")).toMatchObject({ kind: "INCOME", categoryKey: "duoc-bieu" });
  });
  it("ví nhắc trong câu chi tiêu", () => {
    expect(p("đi chợ 250k momo")).toMatchObject({ accountId: "momo", suggestedAccountId: null });
  });
});

describe("Quick Add — ngày (QA-13, 18)", () => {
  it("QA-13 hôm qua", () => expect(p("hôm qua ăn phở 50k")).toMatchObject({ amount: 50_000, date: "2026-12-08", categoryKey: "an-ngoai" }));
  it("hôm kia, hôm nay", () => {
    expect(p("hôm kia đi chợ 100k").date).toBe("2026-12-07");
    expect(p("hôm nay đi chợ 100k").date).toBe("2026-12-09");
  });
  it("QA-18 ngày 5/12 đóng học 3tr", () => {
    expect(p("ngày 5/12 đóng học 3tr")).toMatchObject({ amount: 3_000_000, date: "2026-12-05", kind: "EXPENSE" });
  });
  it("ngày có năm, ngày không có tháng, ngày sai", () => {
    expect(p("đi chợ 100k 5/12/2025").date).toBe("2025-12-05");
    expect(p("đi chợ 100k 5/12/25").date).toBe("2025-12-05");
    expect(p("ngày 3 đi chợ 100k").date).toBe("2026-12-03");
    expect(p("ngày 40 đi chợ 100k").date).toBe("2026-12-09");
    expect(p("đi chợ 100k 31/2").date).toBe("2026-12-09");
  });
});

describe("Quick Add — không có số tiền & thói quen (QA-19, 20)", () => {
  it("QA-19 chỉ 'đi chợ' → mở form điền sẵn danh mục", () => {
    expect(p("đi chợ")).toMatchObject({ amount: null, openForm: true, categoryKey: "cho", categoryName: "Đi chợ" });
  });
  it("câu không hiểu gì → EXPENSE, không danh mục", () => {
    expect(p("abc xyz")).toMatchObject({ kind: "EXPENSE", categoryKey: null, amount: null, openForm: true });
  });
  it("QA-20 nhớ ví MoMo của lần trước", () => {
    let memory = {};
    expect(p("đi chợ 250k", { ...ctx, memory }).suggestedAccountId).toBeNull();
    memory = rememberHabit(memory, "cho", "momo");
    expect(p("đi chợ 300k", { ...ctx, memory }).suggestedAccountId).toBe("momo");
    expect(rememberHabit(memory, null, "x")).toBe(memory);
    expect(rememberHabit(memory, "cho", null)).toBe(memory);
  });
});

describe("Từ khóa & tiện ích", () => {
  it("fold giữ nguyên độ dài, bỏ dấu, xử lý đ", () => {
    expect(fold("Đổ xăng Ăn phở")).toBe("do xang an pho");
    expect(fold("ab😀").length).toBe(4);
  });
  it("Lọ mặc định theo danh mục", () => {
    expect(jarOfCategory("cho")).toBe("NEC");
    expect(jarOfCategory("an-ngoai")).toBe("PLAY");
    expect(jarOfCategory("luong")).toBeUndefined();
  });
});
