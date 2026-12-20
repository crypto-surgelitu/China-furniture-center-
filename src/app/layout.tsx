import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";

import { SITE_BASE_URL } from "@/config/site";
import { env } from "@/lib/env";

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

const SITE_TITLE = "Foshan Furniture Industry Limited | Luxury Furniture Kenya";
const SITE_DESCRIPTION =
  "Integrated furniture company specializing in design, manufacturing, and sales. Serving the Kenyan market with end-to-end solutions from Foshan.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_BASE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | Foshan Furniture",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_BASE_URL,
    siteName: "Foshan Furniture Industry Limited",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/brand/foshan_logo_mark_transparent.png",
        width: 1200,
        height: 630,
        alt: "Foshan Furniture",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_BASE_URL },
  // Phase 5.3a: the favicon is the Foshan circle mark on every platform.
  icons: {
    icon: "/brand/foshan_logo_mark_transparent.png",
    shortcut: "/brand/foshan_logo_mark_transparent.png",
    apple: "/brand/foshan_logo_mark_transparent.png",
  },
};

// Organization structured data (Phase 6, DESIGN §7/AGENTS §7). Serialized
// with `<` escaped so no value can break out of the script element
// (AGENTS §13 — sanitized before innerHTML).
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Foshan Furniture Industry Limited",
  url: SITE_BASE_URL,
  logo: `${SITE_BASE_URL}/brand/foshan_logo_mark_transparent.png`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Mombasa",
    addressCountry: "KE",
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
  // Phase 7: early connection to Supabase for the client-side auth/data
  // calls (React hoists this <link> into <head>; preconnect must be an
  // element — metadata.other only emits <meta> tags). Read through
  // src/lib/env.ts per AGENTS §7; omitted when Supabase is unconfigured.
  const supabaseOrigin = env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin
    : null;

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground font-body">
        {supabaseOrigin ? (
          <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />
        ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
