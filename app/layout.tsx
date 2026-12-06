import type { Metadata } from "next";
import { Noto_Sans_Arabic } from "next/font/google";
import GuardianProvider from "@/components/guardian/GuardianProvider";
import "./globals.css";

// Placeholder Arabic font; the final typography is decided in M2.
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
});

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
