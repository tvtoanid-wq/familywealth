import { describe, expect, it } from "vitest";
import { googleAvatar, isValidAvatarDataUrl, vietnameseName } from "@/lib/core/profile";

describe("Tên kiểu Việt từ Google", () => {
  it("ghép Họ Đệm + Tên", () => expect(vietnameseName({ full_name: "Toàn Trần Văn", family_name: "Trần Văn", given_name: "Toàn" })).toBe("Trần Văn Toàn"));
  it("thiếu họ/tên → dùng full_name, rồi name", () => {
    expect(vietnameseName({ full_name: "Lan", given_name: "Lan" })).toBe("Lan");
    expect(vietnameseName({ name: "Mẹ Lan" })).toBe("Mẹ Lan");
    expect(vietnameseName({})).toBeNull();
  });
});

describe("Ảnh Google", () => {
  it("ưu tiên avatar_url, rồi picture, rồi identity", () => {
    expect(googleAvatar({ avatar_url: "https://a" })).toBe("https://a");
    expect(googleAvatar({ picture: "https://b" })).toBe("https://b");
    expect(googleAvatar({}, { picture: "https://c" })).toBe("https://c");
    expect(googleAvatar({ avatar_url: "http://x" }, null)).toBeNull();
  });
});

describe("Ảnh tự chọn", () => {
  it.each([
    ["data:image/jpeg;base64,AAAA", true],
    ["data:image/png;base64,AA==", true],
    ["data:image/svg+xml;base64,AAAA", false],
    ["https://x", false],
    ["data:image/jpeg;base64," + "A".repeat(70_000), false],
  ])("%#", (s, ok) => expect(isValidAvatarDataUrl(s as string)).toBe(ok));
});

import { formatPercent, formatVndSigned } from "@/lib/core/money";
describe("định dạng hiển thị có dấu (PLAN 7.4)", () => {
  it("số tiền có dấu và % tối đa 1 chữ số thập phân", () => {
    expect(formatVndSigned(1_250_000)).toBe("+1.250.000 ₫");
    expect(formatVndSigned(-250_000)).toBe("−250.000 ₫");
    expect(formatVndSigned(0)).toBe("0 ₫");
    expect(formatPercent(0.845)).toBe("84,5%");
    expect(formatPercent(0.84)).toBe("84%");
    expect(formatPercent(0.04999)).toBe("5%");
  });
});
