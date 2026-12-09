import { describe, expect, it } from "vitest";
import { createPinConfig, loadPinConfig, lockoutSeconds, shouldRelock, verifyPin } from "@/lib/pin";

describe("khóa PIN", () => {
  it("PIN-01: đúng PIN mở được, sai PIN không; không lưu PIN gốc", async () => {
    const c = await createPinConfig("1234");
    expect(JSON.stringify(c)).not.toContain("1234");
    expect(await verifyPin("1234", c)).toBe(true);
    expect(await verifyPin("1235", c)).toBe(false);
    expect(await verifyPin("12", c)).toBe(false);
  });
  it("PIN-02: cùng PIN, muối khác → băm khác", async () => {
    const [a, b] = await Promise.all([createPinConfig("0000"), createPinConfig("0000")]);
    expect(a.hash).not.toBe(b.hash);
  });
  it("PIN-03: PIN không đúng 4 số bị từ chối khi tạo", async () => {
    await expect(createPinConfig("12a4")).rejects.toThrow();
    await expect(createPinConfig("12345")).rejects.toThrow();
  });
  it("PIN-04: khóa lại sau N phút rời app; N=0 khóa ngay; chưa rời thì không", () => {
    expect(shouldRelock(null, 1e6, 1)).toBe(false);
    expect(shouldRelock(0, 59_000, 1)).toBe(false);
    expect(shouldRelock(0, 60_000, 1)).toBe(true);
    expect(shouldRelock(5, 6, 0)).toBe(true);
  });
  it("PIN-05: chờ sau nhiều lần sai; đọc cấu hình hỏng không sập", () => {
    expect([0, 4, 5, 7, 8].map(lockoutSeconds)).toEqual([0, 0, 30, 30, 300]);
    expect(loadPinConfig({ getItem: () => "{x" })).toBeNull();
    expect(loadPinConfig({ getItem: () => null })).toBeNull();
  });
});
