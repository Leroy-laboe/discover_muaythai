import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./admin.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "DMT Admin", template: "%s | DMT Admin" },
  description: "For DMT staff.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#111315" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className={`dmt-admin ${inter.variable} min-h-svh font-[family-name:var(--font-inter)]`}>{children}</div>;
}
