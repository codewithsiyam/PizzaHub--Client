import React from "react";
import Link from "next/link";
import { Info, ShieldCheck, Store } from "lucide-react";
import { BrandMark } from "./Navbar";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <Link href="/"><BrandMark /></Link>
            <p className="text-sm leading-relaxed">
              Local pizza marketplace connecting neighborhood kitchens with diners through
              admin-reviewed menus, scheduled delivery requests, and transparent order timelines.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Explore</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="hover:text-[var(--color-primary)]">Home</Link></li>
              <li><Link href="/browse-menu" className="hover:text-[var(--color-primary)]">Browse Pizza Menu</Link></li>
              <li><Link href="/sign-up" className="hover:text-[var(--color-primary)]">Partner as a Kitchen</Link></li>
              <li><Link href="/sign-in" className="hover:text-[var(--color-primary)]">Member Sign In</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Platform Info</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2"><ShieldCheck className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" /> Admin-moderated listings</li>
              <li className="flex items-start gap-2"><Store className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" /> Direct kitchen order workflow</li>
              <li className="flex items-start gap-2"><Info className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" /> Demonstration marketplace</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Connect</h4>
            <div className="flex items-center gap-2.5">
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X" className="w-10 h-10 rounded-lg border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-primary)]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="w-10 h-10 rounded-lg border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-primary)]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.94c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg>
              </a>
            </div>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>&copy; {new Date().getFullYear()} PizzaHub Marketplace. All rights reserved.</p>
          <p>Next.js App Router · Better Auth · Express · MongoDB</p>
        </div>
      </div>
    </footer>
  );
}
