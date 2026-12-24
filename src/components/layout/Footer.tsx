import React from "react";
import Link from "next/link";
import { Mail, MapPin, Heart, Sparkles } from "lucide-react";
import { BrandMark } from "./Navbar";
import { SITE_CONFIG } from "@/config/site";
import { PIZZA_CATEGORIES } from "@/types";

export function Footer() {
  return (
    <footer className="relative mt-16 border-t border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] overflow-hidden">
      <div className="absolute -top-32 right-0 w-80 h-80 rounded-full bg-[var(--color-primary)]/5 blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="space-y-4 lg:col-span-2">
            <Link href="/" aria-label="PizzaHub Home" className="inline-block"><BrandMark /></Link>
            <p className="text-sm leading-relaxed max-w-sm">{SITE_CONFIG.description}</p>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Cash on Delivery
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                <Sparkles className="w-3 h-3 text-[var(--color-primary)]" /> AI Concierge
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                <Heart className="w-3 h-3 text-[var(--color-primary)]" /> Saved Favorites
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Explore</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="hover:text-[var(--color-primary)] transition-colors">Home</Link></li>
              <li><Link href="/browse-menu" className="hover:text-[var(--color-primary)] transition-colors">Browse Pizza Menu</Link></li>
              <li><Link href="/browse-menu?sort=rating" className="hover:text-[var(--color-primary)] transition-colors">Top Rated Dishes</Link></li>
              <li><Link href="/browse-menu?featuredOnly=true" className="hover:text-[var(--color-primary)] transition-colors">Premium Kitchens</Link></li>
              <li><Link href="/favorites" className="hover:text-[var(--color-primary)] transition-colors">Saved Favorites</Link></li>
              <li><Link href="/cart" className="hover:text-[var(--color-primary)] transition-colors">Order Cart</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Categories</h4>
            <ul className="space-y-2 text-sm">
              {PIZZA_CATEGORIES.map((cat) => (
                <li key={cat}>
                  <Link
                    href={`/browse-menu?category=${encodeURIComponent(cat)}`}
                    className="hover:text-[var(--color-primary)] transition-colors"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Contact &amp; Partners</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="inline-flex items-center gap-2 hover:text-[var(--color-primary)] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  <span className="break-all">{SITE_CONFIG.contact.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.contact.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-2 hover:text-[var(--color-primary)] transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  <span>{SITE_CONFIG.contact.address}</span>
                </a>
              </li>
              <li><Link href="/sign-up" className="hover:text-[var(--color-primary)] transition-colors">Partner as a Kitchen</Link></li>
              <li><Link href="/sign-in" className="hover:text-[var(--color-primary)] transition-colors">Member Sign In</Link></li>
            </ul>
            <div className="flex items-center gap-2.5 mt-4">
              <a
                href={SITE_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-xl border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:-translate-y-0.5 transition-all"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5H16.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
                </svg>
              </a>
              <a
                href={SITE_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-xl border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:-translate-y-0.5 transition-all"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={SITE_CONFIG.social.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="w-9 h-9 rounded-xl border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:-translate-y-0.5 transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>&copy; {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            Next.js App Router <span className="text-[var(--color-border-strong)]">·</span> Better Auth <span className="text-[var(--color-border-strong)]">·</span> Express <span className="text-[var(--color-border-strong)]">·</span> MongoDB
          </p>
        </div>
      </div>
    </footer>
  );
}
