import type { Metadata, Viewport } from "next";
import "./globals.css";

const BRAND = "수호 비서실";
const DESCRIPTION =
  "이수호 대표님 전용 클레이 3D 오피스 — 대표실·지휘실·대회의실·부서 오피스·라운지에서 AI 비서 10명과 함께 일하는 사내 협업 공간";

export const metadata: Metadata = {
  title: `${BRAND} · AI 비서 10명이 함께하는 사내 협업 공간`,
  description: DESCRIPTION,
  applicationName: BRAND,
  openGraph: {
    title: `${BRAND} · AI 비서 10명이 함께하는 사내 협업 공간`,
    description: DESCRIPTION,
    siteName: BRAND,
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND} · AI 비서 10명이 함께하는 사내 협업 공간`,
    description: DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: BRAND,
    statusBarStyle: "default",
  },
  icons: {
    icon: "/brand/hama-face-sm.png",
    apple: "/apple-icon.png",
    shortcut: "/brand/hama-face-sm.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F1E6",
  width: "device-width",
  initialScale: 1,
  // iOS Safari가 입력창을 누를 때 화면을 확대하지 않도록 고정
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
