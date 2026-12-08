/* Google Fonts are intentionally loaded once in the App Router root layout. */
/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata } from "next";
import { PageMotion } from "@/components/page-motion";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Autera — The software factory that evolves itself", template: "%s · Autera" },
  description: "Autonomous engineering infrastructure for bounded execution, verification and continuous factory improvement."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Newsreader:opsz,wght@6..72,300;6..72,400&display=swap"/></head><body><PageMotion>{children}</PageMotion></body></html>;
}
