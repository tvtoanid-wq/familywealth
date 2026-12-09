import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

// Header bảo mật cơ bản (PLAN mục 8). CSP chi tiết hoàn thiện ở Phase 6.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.googleusercontent.com",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self' https://*.supabase.co https://accounts.google.com",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // [Quyết định D-16] Tắt Cache Components: app dữ liệu theo từng người dùng (cookie),
  // và route service worker của Serwist cần route segment config.
  cacheComponents: false,
  // exceljs kéo theo thư viện giải nén có phụ thuộc tùy chọn (aws-sdk) → không đóng gói, để Node nạp trực tiếp
  serverExternalPackages: ["exceljs"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withSerwist(nextConfig);
