import React from "react";

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8" role="status" aria-live="polite" aria-label="Loading content">
      <div className="space-y-3">
        <div className="h-4 w-32 rounded-full animate-shimmer" />
        <div className="h-10 w-2/3 max-w-lg rounded-2xl animate-shimmer" />
        <div className="h-4 w-full max-w-xl rounded-full animate-shimmer" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
            <div className="h-44 w-full rounded-xl animate-shimmer" />
            <div className="h-4 w-2/3 rounded-full animate-shimmer" />
            <div className="h-3 w-full rounded-full animate-shimmer" />
            <div className="h-10 w-full rounded-xl animate-shimmer" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading PizzaHub…</span>
    </div>
  );
}
