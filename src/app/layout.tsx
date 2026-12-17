import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ChatWidget } from "@/components/ChatWidget";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "TS Trip Hub · ST Travels NZ", template: "%s · TS Trip Hub" },
  description: "Plan trips around Aotearoa New Zealand and overseas with AI ideas and a real ST Travels NZ advisor. Quotes in NZD within one working day.",
  applicationName: "TS Trip Hub",
  openGraph: { type: "website", locale: "en_NZ", siteName: "TS Trip Hub by ST Group of Companies", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#b20f30" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser extensions (Grammarly, ColorZilla, dark-mode and password tools) add attributes to
    // <html> and <body> before React loads. suppressHydrationWarning ignores attribute differences
    // on these two elements only; mismatches inside the page are still reported.
    <html lang="en-NZ" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased" suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <ChatWidget />
      </body>
    </html>
  );
}
