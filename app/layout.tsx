import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Handjet } from "next/font/google";
import type { ReactNode } from "react";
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

export const metadata: Metadata = {
  metadataBase: new URL("https://vietqr-studio.vercel.app"),
  title: "VietQR Studio: tạo mã chuyển khoản theo phong cách của bạn",
  description:
    "Tạo mã VietQR với 9 kiểu, đổi màu, thêm logo, ghép lên ảnh và tự kiểm tra quét. Số tài khoản và ảnh không rời khỏi máy bạn.",
  openGraph: { type: "website", locale: "vi_VN", siteName: "VietQR Studio" },
};

export const viewport: Viewport = { themeColor: "#f8f9e7" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${body.variable} ${dots.variable}`}>
      <body>{children}</body>
    </html>
  );
}
