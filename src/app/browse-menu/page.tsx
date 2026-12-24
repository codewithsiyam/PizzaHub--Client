"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
  Sparkles,
  Heart,
  Leaf,
  Flame,
  Star,
  Pizza,
} from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PIZZA_CATEGORIES, type MenuItem } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { useFavorites } from "@/providers/FavoritesProvider";
import { Button, EmptyState, ErrorState, Input, Select, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

interface MenuResponse {
  items: MenuItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  locations: string[];
}

type SortKey = "featured" | "price_asc" | "price_desc" | "newest" | "rating";
type DietaryKey = "all" | "vegetarian" | "spicy";

function BrowseMenuContent() {
  const sp = useSearchParams();
  const { favorites, hydrated } = useFavorites();

  const [searchQuery, setSearchQuery] = useState(sp.get("search") || "");
  const [category, setCategory] = useState(sp.get("category") || "all");
  const [location, setLocation] = useState(sp.get("location") || "all");
  const [minPrice, setMinPrice] = useState(sp.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") || "");
  const [dietary, setDietary] = useState<DietaryKey>((sp.get("dietary") as DietaryKey) || "all");
  const [featuredOnly, setFeaturedOnly] = useState(sp.get("featuredOnly") === "true");
  const [favoritesOnly, setFavoritesOnly] = useState(sp.get("favoritesOnly") === "true");
  const [sort, setSort] = useState<SortKey>((sp.get("sort") as SortKey) || "featured");
  const [page, setPage] = useState(1);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMenu = useCallback(async () => {
    if (favoritesOnly && hydrated && favorites.length === 0) {
      setItems([]);
      setPagination({ page: 1, limit: 9, total: 0, totalPages: 1 });
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (category !== "all") params.set("category", category);
      if (location !== "all") params.set("location", location);
      if (minPrice.trim()) params.set("minPrice", minPrice.trim());
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      if (dietary !== "all") params.set("dietary", dietary);
      if (featuredOnly) params.set("featuredOnly", "true");
      if (favoritesOnly && favorites.length > 0) params.set("ids", favorites.slice(0, 60).join(","));
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", "9");

      const res = await apiFetch<MenuResponse>(`/api/menu?${params.toString()}`);
      setItems(res.items);
      setPagination(res.pagination);
      setLocations(res.locations);

      const urlParams = new URLSearchParams();
      if (searchQuery.trim()) urlParams.set("search", searchQuery.trim());
      if (category !== "all") urlParams.set("category", category);
      if (location !== "all") urlParams.set("location", location);
      if (dietary !== "all") urlParams.set("dietary", dietary);
      if (featuredOnly) urlParams.set("featuredOnly", "true");
      if (favoritesOnly) urlParams.set("favoritesOnly", "true");
      if (sort !== "featured") urlParams.set("sort", sort);
      const qs = urlParams.toString();
      window.history.replaceState(null, "", qs ? `/browse-menu?${qs}` : "/browse-menu");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, category, location, minPrice, maxPrice, dietary, featuredOnly, favoritesOnly, sort, page, favorites, hydrated]);

  useEffect(() => {
    if (favoritesOnly && !hydrated) return;
    const t = window.setTimeout(fetchMenu, 180);
    return () => window.clearTimeout(t);
  }, [fetchMenu, favoritesOnly, hydrated]);

  const resetFilters = () => {
    setSearchQuery("");
    setCategory("all");
    setLocation("all");
    setMinPrice("");
    setMaxPrice("");
    setDietary("all");
    setFeaturedOnly(false);
    setFavoritesOnly(false);
    setSort("featured");
    setPage(1);
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (searchQuery.trim()) chips.push({ key: "search", label: `“${searchQuery.trim()}”`, onRemove: () => { setSearchQuery(""); setPage(1); } });
    if (category !== "all") chips.push({ key: "cat", label: category, onRemove: () => { setCategory("all"); setPage(1); } });
    if (location !== "all") chips.push({ key: "loc", label: `📍 ${location}`, onRemove: () => { setLocation("all"); setPage(1); } });
    if (dietary !== "all") chips.push({ key: "diet", label: dietary === "vegetarian" ? "🌿 Vegetarian" : "🌶️ Spicy", onRemove: () => { setDietary("all"); setPage(1); } });
    if (minPrice.trim() || maxPrice.trim()) {
      chips.push({
        key: "price",
        label: `$${minPrice.trim() || "0"} – $${maxPrice.trim() || "∞"}`,
        onRemove: () => { setMinPrice(""); setMaxPrice(""); setPage(1); },
      });
    }
    if (featuredOnly) chips.push({ key: "feat", label: "Premium only", onRemove: () => { setFeaturedOnly(false); setPage(1); } });
    if (favoritesOnly) chips.push({ key: "fav", label: "Saved only", onRemove: () => { setFavoritesOnly(false); setPage(1); } });
    return chips;
  }, [searchQuery, category, location, dietary, minPrice, maxPrice, featuredOnly, favoritesOnly]);

  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages;
    const arr: number[] = [];
    const start = Math.max(1, Math.min(page - 1, total - 2));
    const end = Math.min(total, start + 2);
    for (let i = start; i <= end; i++) arr.push(i);
    return arr;
  }, [page, pagination.totalPages]);

  return (
    <div className="pb-20">
      {/* Header band */}
      <section className="relative overflow-hidden border-b border-[var(--color-border)]">
        <div className="absolute inset-0 gradient-warm" aria-hidden="true" />
        <div className="absolute inset-0 bg-dots opacity-40" aria-hidden="true" />
        <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-[var(--color-primary)]/10 blur-3xl animate-blob" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Approved Local Catalog</p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                Browse the <span className="text-gradient">Pizza Menu</span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[var(--color-ink-secondary)]">
                Search across dishes, kitchens and neighbourhoods, then sort by price or rating to find your next favourite slice.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur px-4 py-3 shadow-sm w-fit">
              <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />
              <span className="text-xs font-medium text-[var(--color-ink-secondary)]">
                Showing <strong className="font-mono-tabular">{items.length}</strong> of <strong className="font-mono-tabular">{pagination.total}</strong> dishes
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Search + controls */}
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search pizzas, toppings, kitchens, neighbourhoods…"
                className="pl-11 pr-10 h-12"
                aria-label="Search menu"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(""); setPage(1); }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <Select
                value={sort}
                onChange={(e) => { setSort(e.target.value as SortKey); setPage(1); }}
                aria-label="Sort results"
                className="md:w-52 h-12"
              >
                <option value="featured">Featured First</option>
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Added</option>
              </Select>
              <Button
                variant={showAdvanced ? "primary" : "outline"}
                className="h-12 px-4"
                onClick={() => setShowAdvanced((s) => !s)}
                aria-expanded={showAdvanced}
              >
                <SlidersHorizontal className="w-4 h-4" /> <span className="hidden sm:inline">Filters</span>
                {activeChips.length > 0 && (
                  <span className={cn("ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full", showAdvanced ? "bg-white/20" : "bg-[var(--color-primary)] text-white")}>
                    {activeChips.length}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Category pills */}
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 -mx-1 px-1">
            <button
              type="button"
              onClick={() => { setCategory("all"); setPage(1); }}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                category === "all"
                  ? "gradient-primary text-white border-transparent shadow-md"
                  : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              )}
            >
              <Pizza className="w-3.5 h-3.5" /> All Dishes
            </button>
            {PIZZA_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => { setCategory(c); setPage(1); }}
                className={cn(
                  "shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                  category === c
                    ? "gradient-primary text-white border-transparent shadow-md"
                    : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                )}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Advanced filters */}
          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[var(--color-border)] animate-fade-up">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]" htmlFor="filter-location">Neighbourhood</label>
                <Select id="filter-location" value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }}>
                  <option value="all">All Locations</option>
                  {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]" htmlFor="filter-diet">Dietary</label>
                <Select id="filter-diet" value={dietary} onChange={(e) => { setDietary(e.target.value as DietaryKey); setPage(1); }}>
                  <option value="all">Any Diet</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="spicy">Spicy</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">Price range ($)</span>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" min="0" step="0.5" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} placeholder="Min" aria-label="Minimum price" />
                  <Input type="number" min="0" step="0.5" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} placeholder="Max" aria-label="Maximum price" />
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">Quick toggles</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { setFeaturedOnly((v) => !v); setPage(1); }}
                    aria-pressed={featuredOnly}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                      featuredOnly ? "border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300" : "border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                    )}
                  >
                    <Star className="w-3.5 h-3.5" /> Premium
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFavoritesOnly((v) => !v); setPage(1); }}
                    aria-pressed={favoritesOnly}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                      favoritesOnly ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]" : "border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                    )}
                  >
                    <Heart className={cn("w-3.5 h-3.5", favoritesOnly && "fill-current")} /> Saved
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active filter chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/20 hover:bg-[var(--color-primary)] hover:text-white transition-colors cursor-pointer"
                >
                  {chip.label} <X className="w-3 h-3" />
                </button>
              ))}
              <button type="button" onClick={resetFilters} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] px-2 cursor-pointer">
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={fetchMenu} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={favoritesOnly ? <Heart className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            title={favoritesOnly ? "No saved dishes match" : "No matching dishes found"}
            description={
              favoritesOnly
                ? "Tap the heart on any dish to save it here, or clear the saved-only filter."
                : "Try clearing filters or broadening your search — a fresh slice is waiting."
            }
            action={<Button size="sm" onClick={resetFilters}>Clear All Filters</Button>}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.28), ease: [0.22, 1, 0.36, 1] }}
                >
                  <MenuItemCard item={item} />
                </motion.div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                  <ChevronLeft className="w-4 h-4" /> Prev
                </Button>
                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={n === pagination.page ? "page" : undefined}
                    className={cn(
                      "w-9 h-9 rounded-xl text-sm font-semibold transition-all cursor-pointer",
                      n === pagination.page
                        ? "gradient-primary text-white shadow-md"
                        : "border border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                    )}
                  >
                    {n}
                  </button>
                ))}
                <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--color-ink-muted)] pt-2">
          <span className="inline-flex items-center gap-1"><Leaf className="w-3.5 h-3.5 text-emerald-600" /> Veg-friendly tags</span>
          <span className="inline-flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-red-600" /> Spicy indicators</span>
          <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500" /> Verified customer ratings</span>
        </div>
      </div>
    </div>
  );
}

export default function BrowseMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[370px] rounded-2xl" />
          ))}
        </div>
      }
    >
      <BrowseMenuContent />
    </Suspense>
  );
}
