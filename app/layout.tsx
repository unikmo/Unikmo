import type { Metadata } from "next";
import { Inter, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/lib/toast";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import SiteEntityJsonLd from "@/components/SiteEntityJsonLd";
// Initialize admin user on app startup
import "@/lib/init-admin";

const siteTitle = "UNIKMO | A signature keepsake for luxury hospitality";
const siteDescription =
  "A branded hotel card connects a personal welcome to a private digital keepsake of the stay. For luxury hotels and resorts.";
const twitterDescription =
  "A signature keepsake for luxury hospitality.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.unikmo.com"),
  title: siteTitle,
  description: siteDescription,
  alternates: {
    canonical: "https://www.unikmo.com/",
  },
  icons: {
    icon: [{ url: "/unikmo-monogram.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: "website",
    url: "https://www.unikmo.com/",
    siteName: "UNIKMO",
    images: ["https://www.unikmo.com/hotels/hotel-card.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: twitterDescription,
    images: ["https://www.unikmo.com/hotels/hotel-card.webp"],
  },
};

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const cormorant = Cormorant_Garamond({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-serif",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="antialiased font-sans">
        <SiteEntityJsonLd />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-lg focus:bg-[#22323A] focus:px-5 focus:text-[14px] focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <ErrorBoundary>
          <ToastProvider />
          {children}
        </ErrorBoundary>
      </body>
    </html>
  );
}
