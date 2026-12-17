import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";

import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Foshan Furniture Industry Limited",
  description:
    "Foshan Furniture Industry Limited is a furniture design, manufacturing and sales company serving Kenya.",
  // Phase 5.3a: the favicon is the Foshan circle mark on every platform.
  icons: {
    icon: "/brand/foshan_logo_mark_transparent.png",
    shortcut: "/brand/foshan_logo_mark_transparent.png",
    apple: "/brand/foshan_logo_mark_transparent.png",
  },
};

/**
 * Root layout — chrome-free since the Phase 3.5b route-group split: fonts,
 * metadata and base styles only. Public pages live under (public)/ (their
 * Navbar/Footer/WhatsApp come from that group's layout) and admin pages
 * under (admin)/admin/ (no public chrome). Route groups are non-URL, so
 * every path stays exactly as before.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground font-body">
        {children}
      </body>
    </html>
  );
}
