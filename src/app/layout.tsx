import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { DEFAULT_OG_IMAGE, HOME_DESCRIPTION, HOME_TITLE, organizationJsonLd } from "@/lib/seo";
import { site } from "@/lib/site";
import { JsonLd } from "@/components/seo/json-ld";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { navLinks } from "@/components/layout/nav-menu-data";
import { ThemeProvider } from "@/components/layout/theme";
import { DeferredWidgets } from "@/components/layout/deferred-widgets";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { SiteChrome } from "@/components/layout/site-chrome";
import { SiteViewBeacon } from "@/components/interactive/view-beacon";
import { getAnnouncement } from "@/lib/cms/public";
import { MotionProvider } from "@/components/motion/motion-provider";

import "./globals.css";

const NOSCRIPT_CSS =
  "[data-reveal],[data-in-view]{opacity:1!important;transform:none!important;filter:none!important;clip-path:none!important}";

/**
 * Fonts live in ./fonts, not on Google, so a build never needs the network.
 * `display: swap` keeps text readable on the first paint.
 *
 * Manrope is the only typeface in the Figma design (variable, 400–800).
 */
const manrope = localFont({
  src: "./fonts/manrope-latin.woff2",
  variable: "--font-manrope",
  weight: "400 800",
  display: "swap",
});

/**
 * Accented letters and currency signs, including ₹. The browser fetches it
 * only for pages that use one of these characters.
 */
const manropeExt = localFont({
  src: "./fonts/manrope-latin-ext.woff2",
  variable: "--font-manrope-ext",
  weight: "400 800",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+100-2BA, U+2BD-2C5, U+2C7-2CC, U+2CE-2D7, U+2DD-2FF, U+304, U+308, U+329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

/** Brand wordmark only (logo). */
const brand = localFont({
  src: "./fonts/sora-latin.woff2",
  variable: "--font-brand",
  weight: "600 700",
  display: "swap",
});

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

/**
 * Site-wide defaults. Every page overrides title, description, canonical and
 * social card through `pageMetadata` (src/lib/seo.ts); these cover anything
 * that does not, such as error pages.
 */
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    template: `%s | ${site.name}`,
    default: HOME_TITLE,
  },
  description: HOME_DESCRIPTION,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    url: "/",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Google Search Console HTML-tag verification; omitted when the env is unset.
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  formatDetection: { telephone: true, address: false, email: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b1020" },
    { media: "(prefers-color-scheme: dark)", color: "#070910" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const announcement = await getAnnouncement();
  return (
    // suppressHydrationWarning: the theme class is applied before React
    // hydrates, which is what prevents a flash of the wrong theme.
    <html
      lang="en-IN"
      // Lets Next.js switch off CSS smooth scrolling while it moves a new
      // page to the top; without it pages open at the previous position.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${manrope.variable} ${manropeExt.variable} ${brand.variable}`}
    >
      <body
        className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased"
        // Browser extensions (password managers, Bitdefender, Grammarly) add
        // attributes to <body> before React hydrates; ignore those diffs here.
        suppressHydrationWarning
      >
        {/* Scroll-reveal animations start hidden and need JavaScript to play. */}
        <noscript>
          <style>{NOSCRIPT_CSS}</style>
        </noscript>
        <ThemeProvider>
          <MotionProvider>
            <SiteChrome navbar={<Navbar links={navLinks} announcement={announcement} />} footer={<Footer />} widgets={<DeferredWidgets />}>
              {children}
            </SiteChrome>
            <Suspense fallback={null}>
              <SiteViewBeacon />
            </Suspense>
            <SmoothScroll />
          </MotionProvider>
        </ThemeProvider>
        <JsonLd data={organizationJsonLd()} />
      </body>
    </html>
  );
}
