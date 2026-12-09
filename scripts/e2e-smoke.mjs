// E2E smoke (PLAN Phase 6): chạy trên bản build đang chạy ở E2E_BASE (mặc định http://localhost:3100).
// Cần thư viện `playwright` + Chromium có sẵn. Không đăng nhập thật (cần Supabase) — kiểm tra /preview, đăng nhập-redirect, header bảo mật.
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const BASE = process.env.E2E_BASE ?? "http://localhost:3100";
const profiles = { "Android (Pixel 7, Chromium)": devices["Pixel 7"], "iPhone 14 (viewport/UA, Chromium — KHÔNG phải WebKit)": { ...devices["iPhone 14"], defaultBrowserType: "chromium" } };
let fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const browser = await chromium.launch();
for (const [name, dev] of Object.entries(profiles)) {
  console.log("== " + name);
  const ctx = await browser.newContext(dev);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const r = await page.goto(BASE + "/preview");
  ok(r.status() === 200, "/preview 200");
  const h = r.headers();
  ok(h["x-frame-options"] === "DENY" || /frame-ancestors/.test(h["content-security-policy"] ?? ""), "header chống nhúng khung");
  ok(h["x-content-type-options"] === "nosniff", "nosniff");
  await page.getByRole("navigation", { name: "Điều hướng chính" }).waitFor();
  ok(true, "thanh điều hướng hiện");
  const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(sw, "không tràn ngang");
  for (const p of ["/preview/thu-chi", "/preview/tai-san", "/preview/ngan-sach"]) { const x = await page.goto(BASE + p); ok(x.status() === 200, p + " 200"); }
  await page.goto(BASE + "/preview/thu-chi");
  await page.getByLabel("Tìm giao dịch").fill("zzzkhongco");
  ok(await page.getByText("Không có giao dịch phù hợp").isVisible(), "tìm không thấy → báo trống");
  await page.getByLabel("Tìm giao dịch").fill("");
  await page.getByRole("button", { name: "Thêm giao dịch" }).click();
  ok(await page.getByRole("dialog").first().isVisible().catch(() => false), "mở khung nhập nhanh");
  await page.keyboard.press("Escape");
  const m = await (await page.goto(BASE + "/manifest.webmanifest")).json();
  ok(m.display === "standalone" && m.icons?.length >= 2, "manifest standalone + icon");
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  ok(/\/login|\/onboarding|\/$/.test(page.url()), "/ chưa đăng nhập → " + new URL(page.url()).pathname);
  const bad = errors.filter((e) => !/favicon|Failed to load resource/.test(e));
  ok(bad.length === 0, "không lỗi console/JS " + (bad[0] ?? ""));
  await ctx.close();
}
await browser.close();
console.log(fail ? `${fail} FAIL` : "ALL PASS");
process.exit(fail ? 1 : 0);
