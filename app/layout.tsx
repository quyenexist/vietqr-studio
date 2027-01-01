import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Handjet } from "next/font/google";
import type { ReactNode } from "react";
import { TEXTS } from "@/lib/i18n";
import "./globals.css";

const body = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  variable: "--font-body",
});
const dots = Handjet({
  subsets: ["latin", "vietnamese"],
  axes: ["ELGR", "ELSH"],
  variable: "--font-handjet",
});

/** The page title follows the chosen language, see components/language.tsx. */
export const metadata: Metadata = {
  metadataBase: new URL("https://vietqr-studio.vercel.app"),
  description:
    "Tạo mã VietQR với 24 kiểu, đổi màu, thêm logo, ghép lên ảnh và tự kiểm tra quét. Số tài khoản và ảnh không rời khỏi máy bạn.",
  openGraph: { title: TEXTS.vi.title, type: "website", locale: "vi_VN", siteName: "VietQR Studio" },
};

export const viewport: Viewport = { themeColor: "#f8f9e7" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${body.variable} ${dots.variable}`}>
      <body>{children}</body>
    </html>
  );
}
