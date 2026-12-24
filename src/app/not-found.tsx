import Link from "next/link";
import { ArrowLeft, Compass, Pizza } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative overflow-hidden max-w-3xl mx-auto px-4 py-16 sm:py-24 text-center">
      <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
      <div className="relative">
        <div className="relative mx-auto w-40 h-40 sm:w-48 sm:h-48">
          <div className="absolute inset-0 rounded-full gradient-warm border border-[var(--color-border)] shadow-[var(--shadow-elevated)]" aria-hidden="true" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Pizza className="w-20 h-20 sm:w-24 sm:h-24 text-[var(--color-primary)] animate-float" strokeWidth={1.4} />
          </div>
          <span className="absolute top-3 right-5 w-4 h-4 rounded-full bg-[var(--color-primary)]/70 animate-float-slow" aria-hidden="true" />
          <span className="absolute bottom-6 left-4 w-3 h-3 rounded-full bg-[var(--color-accent)]/80 animate-float" aria-hidden="true" />
          <span className="absolute top-1/2 -left-3 w-6 h-6 rounded-full bg-[var(--color-herb)]/25 animate-float-slow" aria-hidden="true" />
        </div>

        <p className="mt-8 font-mono-tabular text-xs font-bold tracking-[0.22em] uppercase text-[var(--color-primary)]">
          404 · Page not found
        </p>
        <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold leading-tight">
          This slice isn&apos;t on <span className="text-gradient">the menu</span>
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[var(--color-ink-muted)] max-w-lg mx-auto leading-relaxed">
          The page you were looking for may have been moved, renamed, or never made it out of the oven.
          Let&apos;s get you back to something delicious.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/browse-menu"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl gradient-primary text-white text-sm font-semibold shadow-[var(--shadow-glow)] hover:opacity-95 transition-opacity"
          >
            <Compass className="w-4 h-4" /> Browse the Menu
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm font-semibold hover:border-[var(--color-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return Home
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-2 text-xs">
          {["Classic Pizzas", "Meat Lovers", "Vegetarian Pizzas", "Sides & Appetizers"].map((label) => (
            <Link
              key={label}
              href={`/browse-menu?category=${encodeURIComponent(label)}`}
              className="px-3 py-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
