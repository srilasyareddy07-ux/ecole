import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Ecole — Learn Different. Learn Your Way.",
  description:
    "Ecole is an AI-powered classroom that adapts to how you learn — explains, teaches, evaluates and improves with you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased">
        <div className="bg-orbs" aria-hidden="true" />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
