import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { site } from "@/lib/content";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.title,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "Trisea Club",
    "trisea.club",
    "10m air rifle",
    "10m air pistol",
    "10 metre air rifle",
    "10 metre air pistol",
    "air rifle shooting club",
    "air pistol club",
    "indoor shooting range",
    "target shooting",
    "shooting course",
    "junior shooting academy",
    "shooting membership",
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: site.url,
    siteName: site.name,
    title: site.title,
    description: site.description,
    images: [
      {
        url: "/media/hero.jpg",
        width: 2200,
        height: 1340,
        alt: "Air rifle athlete taking aim on a 10m indoor range at Trisea Club",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: ["/media/hero.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  category: "sports",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f3f3",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="m-0">
        <script
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('rl-js')" }}
        />
        {children}
      </body>
    </html>
  );
}
