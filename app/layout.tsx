import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { AppShell } from "@/components/layout/app-shell";
import { HydrationGate } from "@/components/layout/hydration-gate";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sasuco Admin",
  description: "Quản lý khoá học, giảng viên, sinh viên (demo)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AntdRegistry>
          <ConfigProvider
            locale={viVN}
            theme={{ token: { colorPrimary: "#1677ff", borderRadius: 8 } }}
          >
            <HydrationGate>
              <AppShell>{children}</AppShell>
            </HydrationGate>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
