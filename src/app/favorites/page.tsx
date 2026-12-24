"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { MenuItem } from "@/types";
import { useFavorites } from "@/providers/FavoritesProvider";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { Button, EmptyState, ErrorState, Skeleton } from "@/components/ui/primitives";
import { Reveal } from "@/components/motion/Reveal";

export default function FavoritesPage() {
  const { favorites, hydrated, clearFavorites } = useFavorites();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (favorites.length === 0) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch<{ items: MenuItem[] }>(`/api/menu?ids=${encodeURIComponent(favorites.slice(0, 60).join(","))}&limit=24&sort=newest`)
      .then((res) => {
        if (!cancelled) setItems(res.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load favorites.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [favorites, hydrated]);

  const availableIds = new Set(items.map((i) => i.id));
  const unavailableCount = hydrated ? favorites.filter((id) => !availableIds.has(id)).length : 0;

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden border-b border-[var(--color-border)]">
        <div className="absolute inset-0 gradient-warm" aria-hidden="true" />
        <div className="absolute -left-16 -top-20 w-72 h-72 rounded-full bg-[var(--color-primary)]/10 blur-3xl animate-blob" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Your Personal Wishlist</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl gradient-primary text-white flex items-center justify-center shadow-md">
                <Heart className="w-5 h-5 fill-current" />
              </span>
              Saved Favorites
            </h1>
            <p className="mt-3 text-sm text-[var(--color-ink-secondary)] max-w-xl">
              Dishes you loved at first sight. Favorites stay on this device and are one tap away from your cart.
            </p>
          </div>
          {favorites.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearFavorites}>
              <Trash2 className="w-3.5 h-3.5" /> Clear favorites
            </Button>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {!hydrated || loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[370px] rounded-2xl" />)}
          </div>
        ) : error ? (
          <ErrorState message={error} />
        ) : favorites.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-5 h-5" />}
            title="No favorites saved yet"
            description="Tap the heart icon on any pizza, side, or drink card to save it here for later."
            action={
              <Link href="/browse-menu">
                <Button size="sm">Explore the Menu <ArrowRight className="w-3.5 h-3.5" /></Button>
              </Link>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-5 h-5" />}
            title="Saved dishes are no longer available"
            description="The dishes you saved may have been removed or are awaiting re-approval by Admin. Explore the menu to discover fresh picks."
            action={
              <Link href="/browse-menu">
                <Button size="sm">Browse Menu <ArrowRight className="w-3.5 h-3.5" /></Button>
              </Link>
            }
          />
        ) : (
          <>
            {unavailableCount > 0 && (
              <p className="text-xs text-[var(--color-ink-muted)]">
                {items.length} available · {unavailableCount} saved {unavailableCount === 1 ? "dish is" : "dishes are"} currently unavailable.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item, idx) => (
                <Reveal key={item.id} delay={Math.min(idx * 0.06, 0.3)}>
                  <MenuItemCard item={item} />
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
