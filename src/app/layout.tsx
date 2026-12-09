import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR_DARK, THEME_COLOR_LIGHT } from "@/lib/app-config";
import "./globals.css";

// Inter có đủ bộ dấu tiếng Việt (subset "vietnamese")
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "vietnamese"], display: "swap" });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png", icon: "/icons/icon-192.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // cho phép dùng safe-area-inset (tai thỏ / Dynamic Island)
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR_DARK },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-fg">
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
