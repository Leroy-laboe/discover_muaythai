import type { Metadata, Viewport } from "next";
import { Anton, Barlow, Barlow_Condensed, Figtree, Montserrat } from "next/font/google";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const barlow = Barlow({
  variable: "--font-barlow",
  // 700: the paper design's button labels (chapter 02).
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

/* The neon and paper designs (chapters 01–02): heavy italic headlines, spaced
   eyebrows, the nav tagline. One variable font file serves every weight. */
const montserrat = Montserrat({
  variable: "--font-montserrat",
  weight: ["500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

/* Sections below the hero (from "Impact at a Glance"): the closest match to the mockup's type. */
const figtree = Figtree({
  variable: "--font-figtree",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

/*
 * Base for absolute URLs in metadata (the link-preview image needs one). On
 * Vercel this is detected automatically; on any other host set NEXT_PUBLIC_SITE_URL
 * (e.g. https://discovermuaythai.org) so WhatsApp/Facebook previews show the image.
 */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  openGraph: {
    type: "website",
    siteName: "Discover Muaythai",
    title: "Discover Muaythai — Birth of a Hero",
    description:
      "Empowering young people through Muaythai training, education and life skills development.",
  },
  twitter: { card: "summary_large_image" },
  title: "Discover Muaythai — Birth of a Hero",
  description:
    "Discover Muaythai empowers young people through Muaythai training, education and life skills development, helping them build discipline, confidence and a brighter future.",
};

export const viewport: Viewport = {
  themeColor: "#08090B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${anton.variable} ${barlow.variable} ${barlowCondensed.variable} ${montserrat.variable} ${figtree.variable} antialiased`}
    >
      <body className="min-h-svh bg-ink">{children}</body>
    </html>
  );
}
