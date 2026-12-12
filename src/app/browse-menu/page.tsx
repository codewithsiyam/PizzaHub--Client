"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PIZZA_CATEGORIES, type MenuItem } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { Button, EmptyState, ErrorState, Input, Select, Skeleton } from "@/components/ui/primitives";

interface MenuResponse {
  items: MenuItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  locations: string[];
}

function BrowseMenuContent() {
  const sp = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(sp.get("search") || "");
  const [category, setCategory] = useState(sp.get("category") || "all");
  const [location, setLocation] = useState(sp.get("location") || "all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "newest">("featured");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (category !== "all") params.set("category", category);
      if (location !== "all") params.set("location", location);
      if (minPrice.trim()) params.set("minPrice", minPrice.trim());
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", "9");

      const res = await apiFetch<MenuResponse>(`/api/menu?${params.toString()}`);
      setItems(res.items);
      setPagination(res.pagination);
      setLocations(res.locations);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, category, location, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    const t = window.setTimeout(fetchMenu, 150);
    return () => window.clearTimeout(t);
  }, [fetchMenu]);

  const resetFilters = () => {
    setSearchQuery("");
    setCategory("all");
    setLocation("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("featured");
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">Approved Local Catalog</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">Browse Pizza Menu</h1>
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search pizzas, toppings, kitchens..."
              className="pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="all">All Categories</option>
              {PIZZA_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }}>
              <option value="all">All Locations</option>
              {locations.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }}>
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Added</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center pt-2 border-t border-[var(--color-border)]">
          <Input type="number" min="0" step="0.5" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} placeholder="Min Price ($)" />
          <Input type="number" min="0" step="0.5" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} placeholder="Max Price ($)" />
          <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
            Showing {items.length} of {pagination.total} dishes
          </p>
          <Button variant="ghost" size="sm" onClick={resetFilters} className="justify-self-end">
            <X className="w-3.5 h-3.5" /> Clear All
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[370px] rounded-xl" />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMenu} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching dishes found"
          description="Try clearing filters or broadening your search."
          action={<Button size="sm" onClick={resetFilters}>Clear All Filters</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => <MenuItemCard key={item.id} item={item} />)}
          </div>
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <span className="font-mono-tabular text-sm">Page {pagination.page} of {pagination.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BrowseMenuPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-10"><Skeleton className="h-96" /></div>}>
      <BrowseMenuContent />
    </Suspense>
  );
}
