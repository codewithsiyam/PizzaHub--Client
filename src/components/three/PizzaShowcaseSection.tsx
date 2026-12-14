"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/primitives";

const PizzaShowcase3D = dynamic(
  () => import("./PizzaShowcase3D").then((m) => m.PizzaShowcase3D),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
        <Skeleton className="h-[460px] rounded-2xl" />
      </div>
    ),
  }
);

export function PizzaShowcaseSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">
          Interactive 3D Craft
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
          Inspect Every Layer in 3D
        </h2>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Rotate, switch pizza styles, and explore crust, sauce, cheese, and toppings.
        </p>
      </div>
      <PizzaShowcase3D />
    </section>
  );
}
