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
 * The three faces ship with the site (src/app/fonts), so a build never
 * reaches out to Google Fonts and a slow fetch can't fail a deploy.
 *
 * Each file is one variable font, trimmed to the weights the site uses and to
 * Latin plus the rupee sign, arrows and the few symbols in the copy. All three
 * are SIL Open Font License; the licence text sits next to each file.
 * `display: swap` keeps text readable on the first paint, and the metric-
 * matched fallback stops the layout jumping when the real face arrives.
 */
/** Body copy: Manrope (weights 400–800). */
const inter = localFont({
  src: "./fonts/Manrope-Variable.woff2",
  variable: "--font-inter",
  weight: "400 800",
  style: "normal",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/** Brand wordmark only (logo). Small and not on the critical path, so not preloaded. */
const brand = localFont({
  src: "./fonts/Sora-Variable.woff2",
  variable: "--font-brand",
  weight: "600 700",
  style: "normal",
  display: "swap",
  preload: false,
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/** Headings: Geist's tighter, more technical forms set against Manrope body copy. */
const display = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-display",
  weight: "500 800",
  style: "normal",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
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
    { media: "(prefers-color-scheme: light)", color: "#0a0e1a" },
    { media: "(prefers-color-scheme: dark)", color: "#06070c" },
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
      className={`${inter.variable} ${display.variable} ${brand.variable}`}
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
