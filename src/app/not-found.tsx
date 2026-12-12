import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
      <p className="font-mono-tabular text-sm font-semibold text-[var(--color-primary)]">404 — Page Not Found</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold">This Slice Isn&apos;t on the Menu</h1>
      <p className="text-sm text-[var(--color-ink-muted)]">
        The page you requested could not be found. Return home or browse approved local pizzas.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[var(--color-primary)] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Return Home
        </Link>
        <Link
          href="/browse-menu"
          className="inline-flex items-center h-10 px-4 rounded-lg border border-[var(--color-border-strong)] text-sm font-semibold"
        >
          Browse Menu
        </Link>
      </div>
    </div>
  );
}
