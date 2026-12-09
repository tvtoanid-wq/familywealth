import { describe, expect, it } from "vitest";
import { redirectFor, safeNextPath, isPublicPath } from "./auth-routing";
import { isValidInviteCode, joinResultMessage, normalizeInviteCode } from "./invite-code";
import { formatVnd, formatVndTyping, parseVndInput } from "./money";
import { ACCOUNT_TYPES, buildAccountInput, signedOpening, typesInGroup } from "./accounts";
import { nextDueOn } from "./recurring";
import { todayInVietnam } from "./dates";

describe("safeNextPath — chống chuyển hướng mở", () => {
  it.each([
    ["/settings", "/settings"],
    ["/onboarding?x=1", "/onboarding?x=1"],
    [null, "/"],
    ["", "/"],
    ["https://evil.com", "/"],
    ["//evil.com", "/"],
    ["/\\evil.com", "/"],
    ["/x?u=https://evil.com", "/"],
    ["/a\nb", "/"],
    ["/login", "/"],
    ["/auth/callback?code=1", "/"],
  ])("%s → %s", (input, out) => expect(safeNextPath(input as string | null)).toBe(out));
});

describe("redirectFor — điều hướng theo trạng thái", () => {
  const admin = { signedIn: true as const, family: { role: "ADMIN" as const, onboarded: true } };
  it("chưa đăng nhập: trang chủ → /login; trang khác → /login?next=; trang công khai giữ nguyên", () => {
    expect(redirectFor({ signedIn: false }, "/")).toBe("/login");
    expect(redirectFor({ signedIn: false }, "/settings")).toBe("/login?next=%2Fsettings");
    expect(redirectFor({ signedIn: false }, "/login")).toBeNull();
    expect(redirectFor({ signedIn: false }, "/auth/callback")).toBeNull();
  });
  it("đã đăng nhập vào /login → về trang chủ", () => {
    expect(redirectFor(admin, "/login")).toBe("/");
    expect(redirectFor(admin, "/auth/callback")).toBeNull();
  });
  it("chưa có gia đình → /onboarding (Cài đặt vẫn vào được)", () => {
    const s = { signedIn: true as const, family: null };
    expect(redirectFor(s, "/")).toBe("/onboarding");
    expect(redirectFor(s, "/onboarding")).toBeNull();
    expect(redirectFor(s, "/settings")).toBeNull();
  });
  it("chưa xong wizard: ADMIN → wizard đầy đủ, MEMBER → wizard rút gọn", () => {
    expect(redirectFor({ signedIn: true, family: { role: "ADMIN", onboarded: false } }, "/")).toBe("/onboarding/wizard");
    expect(redirectFor({ signedIn: true, family: { role: "ADMIN", onboarded: false } }, "/onboarding/wizard")).toBeNull();
    expect(redirectFor({ signedIn: true, family: { role: "MEMBER", onboarded: false } }, "/")).toBe("/onboarding/member");
  });
  it("đã xong: vào /onboarding → trang chủ; trang khác giữ nguyên", () => {
    expect(redirectFor(admin, "/onboarding/wizard")).toBe("/");
    expect(redirectFor(admin, "/")).toBeNull();
    expect(isPublicPath("/~offline")).toBe(true);
  });
});

describe("Mã mời", () => {
  it("chuẩn hóa: viết hoa, bỏ khoảng trắng/gạch", () => expect(normalizeInviteCode(" ab-c 2d3 ")).toBe("ABC2D3"));
  it.each([
    ["ABC234", true], ["abc234", true], ["ABC23", false], ["ABC2340", false],
    ["ABC0O1", false], ["ABCIL2", false],
  ])("%s hợp lệ = %s", (c, ok) => expect(isValidInviteCode(c)).toBe(ok));
  it("thông báo tiếng Việt cho mọi kết quả", () => {
    for (const r of ["OK", "INVALID", "LOCKED", "ALREADY_IN_FAMILY", "NOT_AUTHENTICATED", "???"]) {
      expect(joinResultMessage(r).length).toBeGreaterThan(5);
    }
    expect(joinResultMessage("LOCKED")).toMatch(/15 phút/);
  });
});

describe("Tiền VNĐ", () => {
  it.each([
    ["1.250.000", 1_250_000], ["1 250 000", 1_250_000], ["1250000", 1_250_000], ["250.000 ₫", 250_000],
    ["0", 0], ["", null], ["abc", null], ["-5", null], ["1e9", null], ["9999999999999999", null],
  ])("parse %s → %s", (s, n) => expect(parseVndInput(s)).toBe(n));
  it("định dạng có dấu chấm ngăn cách và dấu âm", () => {
    expect(formatVnd(1_250_000)).toBe("1.250.000 ₫");
    expect(formatVnd(-3_000_000)).toBe("−3.000.000 ₫");
    expect(formatVnd(0, { symbol: false })).toBe("0");
    expect(formatVndTyping("1250000")).toBe("1.250.000");
    expect(formatVndTyping("12a")).toBe("12");
  });
});

describe("Wizard — kiểm tra form tài khoản", () => {
  const opts = { visibility: "SHARED" as const, today: "2026-12-09" };

  it("mỗi loại đều có nhóm & ít nhất 1 trường", () => {
    for (const t of Object.values(ACCOUNT_TYPES)) expect(t.fields.length).toBeGreaterThan(0);
    expect(typesInGroup("WALLET").map((t) => t.type)).toEqual(["CASH", "BANK", "EWALLET"]);
    expect(typesInGroup("DEBT").map((t) => t.type)).toEqual(["CREDIT_CARD", "LOAN"]);
  });

  it("ví ngân hàng: location suy từ tên ngân hàng; số dư đọc dạng 1.250.000", () => {
    const r = buildAccountInput("BANK", { name: "VCB lương", institution: "Vietcombank", opening: "1.250.000" }, opts);
    expect(r).toEqual({ ok: true, value: {
      account: { account_type: "BANK", visibility: "SHARED", name: "VCB lương", institution: "Vietcombank", location: "Vietcombank" },
      openingAmount: 1_250_000, quantity: null } });
  });

  it("thiếu trường bắt buộc → lỗi tiếng Việt theo ô", () => {
    const r = buildAccountInput("CREDIT_CARD", { name: "Thẻ", institution: "VIB" }, opts);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["credit_limit", "due_day", "statement_day"]);
  });

  it("giá trị sai định dạng → lỗi", () => {
    const r = buildAccountInput("CREDIT_CARD", {
      name: "Thẻ", institution: "VIB", credit_limit: "abc", statement_day: "32", due_day: "0", last4: "12", opening: "x",
    }, opts);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["credit_limit", "due_day", "last4", "opening", "statement_day"]);
  });

  it("sổ tiết kiệm: tự tính ngày đáo hạn; lãi suất dùng dấu phẩy", () => {
    const r = buildAccountInput("SAVINGS_DEPOSIT", {
      name: "Sổ 12T", institution: "VCB", term_months: "12", interest_rate: "5,5", opened_on: "2026-03-15",
      auto_renew: "true", interest_payout: "END_OF_TERM", opening: "100.000.000",
    }, opts);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.account.maturity_on).toBe("2027-03-15");
      expect(r.value.account.interest_rate).toBe(5.5);
      expect(r.value.account.auto_renew).toBe(true);
    }
  });

  it("sổ tiết kiệm: ngày đáo hạn trước ngày gửi, ngày gửi ở tương lai, thiếu số tiền → lỗi", () => {
    const base = { name: "S", institution: "VCB", term_months: "12", interest_rate: "5", auto_renew: "false", interest_payout: "MONTHLY" };
    const a = buildAccountInput("SAVINGS_DEPOSIT", { ...base, opened_on: "2026-03-15", maturity_on: "2026-01-01", opening: "1000" }, opts);
    expect(!a.ok && a.errors.maturity_on).toBeTruthy();
    const b = buildAccountInput("SAVINGS_DEPOSIT", { ...base, opened_on: "2027-01-01", opening: "1000" }, opts);
    expect(!b.ok && b.errors.opened_on).toBeTruthy();
    const c = buildAccountInput("SAVINGS_DEPOSIT", { ...base, opened_on: "2026-01-01" }, opts);
    expect(!c.ok && c.errors.opening).toBeTruthy();
    const d = buildAccountInput("SAVINGS_DEPOSIT", { ...base, opened_on: "2026-13-45", interest_rate: "150", interest_payout: "X", opening: "1" }, opts);
    expect(!d.ok && Object.keys(d.errors).sort()).toEqual(["interest_payout", "interest_rate", "opened_on"]);
  });

  it("vàng: số lượng thập phân; thiếu giá trị → lỗi", () => {
    const ok = buildAccountInput("GOLD", { name: "Vàng", asset_code: "SJC", unit: "CHI", quantity: "2,5", location: "Két", opening: "21.250.000" }, opts);
    expect(ok.ok && ok.value.quantity).toBe(2.5);
    const bad = buildAccountInput("GOLD", { name: "Vàng", asset_code: "SJC", unit: "CHI", quantity: "2", location: "Két" }, opts);
    expect(!bad.ok && bad.errors.opening).toBeTruthy();
  });

  it("số nguyên: kỳ hạn 1,5 tháng → lỗi; số âm → lỗi", () => {
    const r = buildAccountInput("LOAN", {
      name: "Vay", institution: "BIDV", loan_principal: "1.000.000.000", interest_rate: "8", term_months: "1,5",
      repay_day: "10", repay_method: "ANNUITY",
    }, opts);
    expect(!r.ok && r.errors.term_months).toBe("Phải là số nguyên");
    const q = buildAccountInput("STOCK", { name: "FPT", asset_code: "FPT", custodian: "SSI", quantity: "-1", opening: "1" }, opts);
    expect(!q.ok && q.errors.quantity).toBeTruthy();
  });

  it("phải thu: tên tự đặt theo người nợ; tên quá dài → lỗi", () => {
    const r = buildAccountInput("RECEIVABLE", { debtor_name: "Anh Nam", opening: "500.000" }, opts);
    expect(r.ok && r.value.account).toMatchObject({ name: "Anh Nam nợ", location: "Anh Nam" });
    const long = buildAccountInput("CASH", { name: "x".repeat(81), location: "Nhà" }, opts);
    expect(!long.ok && long.errors.name).toBe("Tối đa 80 ký tự");
  });

  it("loại không có ô tên → dùng nhãn loại", () => {
    const spec = { ...ACCOUNT_TYPES.RECEIVABLE };
    expect(spec.fields.some((f) => f.key === "name")).toBe(false);
    const r = buildAccountInput("RECEIVABLE", { debtor_name: "", opening: "1" }, opts);
    expect(r.ok).toBe(false);
  });

  it("nợ ghi âm, tài sản ghi dương", () => {
    expect(signedOpening("CREDIT_CARD", 3_000_000)).toBe(-3_000_000);
    expect(signedOpening("LOAN", 1)).toBe(-1);
    expect(signedOpening("CASH", 5)).toBe(5);
  });
});

describe("Định kỳ — ngày đến hạn kế tiếp", () => {
  it.each([
    ["2026-12-09", 15, "MONTHLY", undefined, "2026-12-15"],
    ["2026-12-09", 9, "MONTHLY", undefined, "2026-12-09"],
    ["2026-12-09", 5, "MONTHLY", undefined, "2027-01-05"],
    ["2027-01-31", 31, "MONTHLY", undefined, "2027-01-31"],
    ["2027-02-01", 31, "MONTHLY", undefined, "2027-02-28"],
    ["2026-12-09", 10, "YEARLY", 3, "2027-03-10"],
    ["2026-12-09", 10, "YEARLY", 12, "2026-12-10"],
    ["2026-12-09", 1, "QUARTERLY", 1, "2027-01-01"],
    ["2026-12-09", 20, "QUARTERLY", 12, "2026-12-20"],
  ] as const)("hôm nay %s, ngày %i, %s → %s", (today, day, f, m, out) => expect(nextDueOn(today, day, f, m)).toBe(out));
  it("ngày ngoài 1–31 → lỗi", () => expect(() => nextDueOn("2026-12-09", 0)).toThrow(RangeError));
});

describe("Ngày theo giờ Việt Nam", () => {
  it("23:30 UTC ngày 9 = 06:30 sáng ngày 10 ở Việt Nam", () => {
    expect(todayInVietnam(new Date("2026-12-09T23:30:00Z"))).toBe("2026-12-10");
    expect(todayInVietnam(new Date("2026-12-09T16:59:00Z"))).toBe("2026-12-09");
  });
});
