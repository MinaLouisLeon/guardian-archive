import type { Metadata, Viewport } from "next";
import { Noto_Sans_Arabic } from "next/font/google";
import GuardianProvider from "@/components/guardian/GuardianProvider";
import "./globals.css";

// Placeholder Arabic font; the final typography is decided in M2.
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
});

// `cover` lets the page use the whole screen on phones with a notch; the walking joystick keeps clear of the
// notch and the home bar with env(safe-area-inset-*).
export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = {
  title: "أرشيف الحارس",
  description: "أرشيف الحارس — ذاكرة الإسكندرية",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${arabic.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <GuardianProvider>{children}</GuardianProvider>
      </body>
    </html>
  );
}
