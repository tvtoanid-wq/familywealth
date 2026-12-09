import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

describe("Web App Manifest (PLAN mục 4)", () => {
  const m = manifest();

  it("tên trên màn hình chính ≤ 12 ký tự", () => {
    expect([...(m.short_name ?? "")].length).toBeLessThanOrEqual(12);
  });

  it("chạy dạng standalone, có shortcut 'Thêm chi tiêu nhanh'", () => {
    expect(m.display).toBe("standalone");
    expect(m.shortcuts?.map((s) => s.name)).toContain("Thêm chi tiêu nhanh");
  });

  it("có icon maskable cho Android và mọi file icon đều tồn tại", () => {
    expect(m.icons?.some((i) => i.purpose === "maskable")).toBe(true);
    for (const i of m.icons ?? []) {
      expect(existsSync(join(process.cwd(), "public", i.src)), i.src).toBe(true);
    }
    expect(existsSync(join(process.cwd(), "public/icons/apple-touch-icon.png"))).toBe(true);
  });
});
