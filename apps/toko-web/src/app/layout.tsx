import type { Metadata, Viewport } from "next";
import { Open_Sans, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { Toaster } from "@niwa/ui/primitives";
import { AuthProvider } from "@/providers/auth-provider";
import { CartProvider } from "@/providers/cart-provider";
import { QueryProvider } from "@/providers/query-provider";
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

const COLOR_SCHEME_INIT_SCRIPT = `try{var p=localStorage.getItem("niwa:color-scheme");if(p==="light"||p==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=p;document.documentElement.setAttribute("data-theme",p);document.documentElement.classList.add(p);}}catch(e){}`;

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  title: {
    default: "Toko — Micro-Ecommerce Platform",
    template: "%s · Toko",
  },
  description:
    "Lightweight, multi-tenant micro-ecommerce storefronts for social-commerce sellers with ready-stock, pre-order batches, and manual payment tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-brand="toko"
      suppressHydrationWarning
      className={`${playfairDisplay.variable} ${openSans.variable} h-full antialiased`}
    >
      <head>
        <Script id="niwa-color-scheme-init" strategy="beforeInteractive">
          {COLOR_SCHEME_INIT_SCRIPT}
        </Script>
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip bg-background font-sans text-foreground selection:bg-primary-soft selection:text-primary-soft-foreground">
        <QueryProvider>
          <AuthProvider>
            <CartProvider>
              {children}
              <Toaster />
            </CartProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
