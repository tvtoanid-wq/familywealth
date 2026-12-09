import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR_DARK, THEME_COLOR_LIGHT } from "@/lib/app-config";
import "./globals.css";

/** Áp giao diện đã chọn trước khi vẽ để không bị nháy. */
const THEME_BOOT = `try{var d=document.documentElement,t=localStorage.getItem('fw.theme'),x=localStorage.getItem('fw.text');if(t==='light'||t==='dark')d.dataset.theme=t;if(x==='large')d.dataset.text='large'}catch(e){}`;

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
    <html lang="vi" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} /></head>
      <body className="min-h-full bg-bg text-fg">
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
