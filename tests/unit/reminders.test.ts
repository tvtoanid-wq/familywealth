import { describe, expect, it } from "vitest";
import { computeReminders, type ReminderInput } from "@/lib/core/reminders";
import { buildDemoView, DEMO_TODAY } from "@/lib/mock/demo";
import { toLunar } from "@/lib/core/lunar";

const v = buildDemoView("FAMILY");
const base = (o: Partial<ReminderInput> = {}): ReminderInput => ({
  today: DEMO_TODAY, view: v, closedMonths: new Set(["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"]),
  firstMonth: "2026-01", staleWallets: [], weekExpense: 1_234_000, digest: true, ...o,
});
const kinds = (r: ReturnType<typeof computeReminders>) => r.map((x) => x.kind);

describe("nhắc hạn (REM-*)", () => {
  it("REM-01: hóa đơn/nợ sắp đến hạn lấy từ 'sắp đến hạn 7 ngày' của Tổng quan", () => {
    const r = computeReminders(base());
    expect(r.filter((x) => x.kind === "BILL" || x.kind === "DEBT")).toHaveLength(v.upcoming.length);
  });
  it("REM-02: nhắc chốt sổ tháng trước khi đã sẵn sàng; không nhắc khi đã chốt hoặc tháng trước nữa còn mở", () => {
    expect(kinds(computeReminders(base()))).toContain("CLOSING");
    const closed = new Set(base().closedMonths).add("2026-11");
    expect(computeReminders(base({ closedMonths: closed })).some((x) => x.key === "close:2026-11")).toBe(false);
    expect(computeReminders(base({ closedMonths: new Set(["2026-01"]) })).some((x) => x.key === "close:2026-11")).toBe(false);
  });
  it("REM-03: 3 ngày cuối tháng nhắc chuẩn bị chốt sổ", () => {
    const r = computeReminders(base({ today: "2026-12-30", closedMonths: new Set([...base().closedMonths, "2026-11"]) }));
    expect(r.some((x) => x.key === "close-soon:2026-12")).toBe(true);
  });
  it("REM-04: bản tin tuần chỉ vào Chủ nhật và khi bật", () => {
    expect(computeReminders(base({ today: "2026-12-13" })).some((x) => x.kind === "DIGEST")).toBe(true);
    expect(computeReminders(base({ today: "2026-12-13", digest: false })).some((x) => x.kind === "DIGEST")).toBe(false);
    expect(computeReminders(base({ today: "2026-12-09" })).some((x) => x.kind === "DIGEST")).toBe(false);
  });
  it("REM-05: nhắc mùng 1 / rằm vào hôm trước và đếm ngược Tết", () => {
    expect(toLunar("2026-12-23").day).toBe(15);
    expect(computeReminders(base({ today: "2026-12-22" })).some((x) => x.kind === "LUNAR" && x.title.includes("rằm"))).toBe(true);
    const tet = computeReminders(base({ today: "2027-01-30" })).find((x) => x.key.startsWith("tet:"));
    expect(tet?.title).toContain("Đinh Mùi");
  });
  it("REM-06: ví lâu chưa đối soát; sắp xếp khẩn cấp lên đầu; khóa nhắc ổn định", () => {
    const r = computeReminders(base({ staleWallets: [{ id: "w", name: "Tiền mặt", days: 45 }] }));
    expect(r.some((x) => x.kind === "RECONCILE" && x.body.includes("45"))).toBe(true);
    const order = r.map((x) => x.severity);
    expect(order).toEqual([...order].sort((a, b) => ["alert", "warn", "info"].indexOf(a) - ["alert", "warn", "info"].indexOf(b)));
    expect(new Set(r.map((x) => x.key)).size).toBe(r.length);
  });
  it("REM-BK: quản lý được nhắc sao lưu trong 7 ngày đầu tháng; thành viên và giữa tháng thì không", () => {
    expect(kinds(computeReminders(base({ today: "2026-12-03", isAdmin: true })))).toContain("BACKUP");
    expect(kinds(computeReminders(base({ today: "2026-12-03", isAdmin: false })))).not.toContain("BACKUP");
    expect(kinds(computeReminders(base({ today: "2026-12-15", isAdmin: true })))).not.toContain("BACKUP");
  });
});
