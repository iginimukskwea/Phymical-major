import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Phymical-major",
    template: "%s · Phymical-major",
  },
  description:
    "学習進捗・お知らせ・テスト配信・成績をひとつにまとめた学習管理アプリ。",
  applicationName: "Phymical-major",
  appleWebApp: {
    capable: true,
    title: "Phymical-major",
    // ライトテーマなので白背景 + 濃色ステータスバー文字にする
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // ノッチ / ダイナミックアイランド領域まで描画し、各所でセーフエリア余白を確保する
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
