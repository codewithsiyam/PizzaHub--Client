"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the error for debugging without crashing the boundary again.
    console.error("[PizzaHub] Unexpected UI error:", error);
  }, [error]);

  return (
    <div className="relative overflow-hidden max-w-2xl mx-auto px-4 py-16 sm:py-24">
      <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
      <div className="relative rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] p-7 sm:p-10 text-center space-y-5">
        <div className="relative mx-auto w-20 h-20">
          <span className="absolute inset-0 rounded-2xl gradient-warm border border-[var(--color-border)]" aria-hidden="true" />
          <span className="absolute inset-0 flex items-center justify-center text-[var(--color-primary)]">
            <AlertTriangle className="w-9 h-9 animate-pop" strokeWidth={1.6} />
          </span>
          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--color-danger)]/15 border border-[var(--color-danger)]/30 flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-[var(--color-danger)] animate-pulse" />
          </span>
        </div>

        <div className="space-y-2">
          <p className="font-mono-tabular text-[11px] font-bold tracking-[0.2em] uppercase text-[var(--color-primary)]">
            Kitchen hiccup · Something went wrong
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            We dropped a slice, but <span className="text-gradient">dinner is still on</span>
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed max-w-md mx-auto">
            An unexpected error interrupted this page. You can retry right away — your cart, favorites and account are safe.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-4 py-3 text-left text-xs text-[var(--color-ink-secondary)]">
          <p className="font-semibold text-[var(--color-ink)] mb-1 inline-flex items-center gap-1.5">
            <LifeBuoy className="w-3.5 h-3.5 text-[var(--color-primary)]" /> What happened?
          </p>
          <p className="break-words leading-relaxed">{error.message || "An unexpected error occurred while rendering this page."}</p>
          {error.digest && (
            <p className="mt-1.5 font-mono-tabular text-[11px] text-[var(--color-ink-muted)]">Reference: {error.digest}</p>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Button onClick={reset} size="lg">
            <RotateCcw className="w-4 h-4" /> Try Again
          </Button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-12 px-5 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm font-semibold hover:border-[var(--color-primary)] transition-colors"
          >
            <Home className="w-4 h-4" /> Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
