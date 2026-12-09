import { describe, expect, it } from "vitest";
import { initialsOf } from "@/components/ui/Avatar";

describe("Ảnh đại diện — chữ cái đầu khi không có ảnh", () => {
  it.each([["Trần Văn Toàn", "T"], ["lan", "L"], ["  Bố  Toàn ", "T"], ["", "?"], ["Ánh", "Á"]])("%s → %s", (n, i) =>
    expect(initialsOf(n)).toBe(i));
});
