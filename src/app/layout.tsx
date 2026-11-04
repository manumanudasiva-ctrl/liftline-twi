import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { designTokens } from "@/lib/design-tokens";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

export const metadata: Metadata = {
  title: "LiftLine",
  description: "Progress, not likes.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "LiftLine",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: designTokens.bg,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="bg-bg text-primary antialiased">{children}</body>
    </html>
  );
}
