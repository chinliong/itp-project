import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  manifest: "/manifest.json",
  title: "NutriSnap",
  description: "Scan meals and get nutrition facts instantly",
  themeColor: "#10B981",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#FFFFFF" />
        <link rel="apple-touch-icon" href="/icons/icon-180.png" />

      

        {/* ✅ ICO fallback (optional but recommended) */}
        <link rel="shortcut icon" href="/favicon.ico" />
      </head>

      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}
