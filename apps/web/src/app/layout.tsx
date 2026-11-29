import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Open_Sans, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { BLOG_SITE_URL, PUBLIC_SITE_URL } from "@/lib/blog";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const COLOR_SCHEME_INIT_SCRIPT = `try{var p=localStorage.getItem("niwa:color-scheme");if(p==="light"||p==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=p;document.documentElement.setAttribute("data-theme",p);document.documentElement.classList.add(p);}}catch(e){}`;

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_SITE_URL),
  title: {
    default: "Hendra Sadewa — Web Engineer & Maker of Niwa",
    template: "%s — Hendra Sadewa",
  },
  description:
    "Personal website of Hendra Sadewa, a web engineer tending Niwa — a quiet garden of personal web software built on Cloudflare Workers, ATProto, and agent-assisted engineering.",
  alternates: {
    canonical: PUBLIC_SITE_URL,
    types: {
      "application/rss+xml": `${BLOG_SITE_URL}/feed.xml`,
    },
  },
  openGraph: {
    type: "website",
    siteName: "Hendra Sadewa",
    title: "Hendra Sadewa — Web Engineer & Maker of Niwa",
    description:
      "Web engineer tending Niwa — a calm garden of personal web software.",
    url: PUBLIC_SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Hendra Sadewa — Web Engineer & Maker of Niwa",
    description:
      "Web engineer tending Niwa — a calm garden of personal web software.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfairDisplay.variable} ${openSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <Script id="niwa-color-scheme-init" strategy="beforeInteractive">
          {COLOR_SCHEME_INIT_SCRIPT}
        </Script>
      </head>
      <body className="min-h-full flex flex-col bg-background font-sans text-foreground selection:bg-primary-soft selection:text-primary-soft-foreground">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
