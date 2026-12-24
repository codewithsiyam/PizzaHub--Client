import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/AppProviders";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://pizzahub.example";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PizzaHub — Artisanal Pizza Ordering & Delivery Platform",
    template: "%s · PizzaHub",
  },
  description:
    "Discover local pizzerias, browse admin-reviewed menus, schedule Cash on Delivery orders, save favorites, and manage restaurant menus and subscriptions.",
  applicationName: "PizzaHub",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
  openGraph: {
    title: "PizzaHub — Artisanal Pizza Ordering & Delivery",
    description:
      "Hot & fresh artisanal pizza from local partner kitchens. Admin-reviewed menus, honest reviews, Cash on Delivery, and an AI pizza concierge.",
    type: "website",
    siteName: "PizzaHub",
    images: [{ url: "/images/hero_artisan_pizza_1796964880318.webp", width: 1200, height: 630, alt: "PizzaHub artisan pizza" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PizzaHub — Artisanal Pizza Ordering & Delivery",
    description: "Browse admin-reviewed local pizzerias, save favorites, and track Cash on Delivery orders live.",
    images: ["/images/hero_artisan_pizza_1796964880318.webp"],
  },
  keywords: ["pizza delivery", "artisan pizza", "Cash on Delivery", "local pizzerias", "PizzaHub"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jakarta.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-ink)] antialiased">
        <AppProviders>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--color-primary)] focus:text-white focus:text-sm focus:font-semibold"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
