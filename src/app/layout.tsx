import type { Metadata } from "next";
import "./globals.css";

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
  themeColor: "#a3e635",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
