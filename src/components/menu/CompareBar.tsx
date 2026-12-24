"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Scale, X, Trash2, Flame, Leaf, Star, Clock, MapPin, ArrowRight } from "lucide-react";
import { useCompare } from "@/providers/CompareProvider";
import { apiFetch } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/types";
import { Button, Dialog, RatingStars, Skeleton } from "@/components/ui/primitives";

export function CompareBar() {
  const { ids, max, removeCompare, clearCompare } = useCompare();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("pizzahub:open-compare", onOpen);
    return () => window.removeEventListener("pizzahub:open-compare", onOpen);
  }, []);

  const load = useCallback(async () => {
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ items: MenuItem[] }>(
        `/api/menu?ids=${encodeURIComponent(ids.join(","))}&limit=10`
      );
      const map = new Map(res.items.map((i) => [i.id, i]));
      setItems(ids.map((id) => map.get(id)).filter((x): x is MenuItem => Boolean(x)));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [ids]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const rows: { label: string; render: (item: MenuItem) => React.ReactNode }[] = [
    {
      label: "Price",
      render: (i) => <span className="font-mono-tabular font-bold text-base text-[var(--color-primary)]">{formatCurrency(i.price)}</span>,
    },
    {
      label: "Kitchen",
      render: (i) => (
        <span className="text-xs">
          {i.vendor?.businessName || "Partner Kitchen"}
          {i.vendor?.subscriptionPlan === "premium" && <span className="ml-1 text-amber-600 dark:text-amber-400 font-semibold">Premium</span>}
        </span>
      ),
    },
    { label: "Category", render: (i) => <span className="text-xs">{i.category}</span> },
    {
      label: "Rating",
      render: (i) => (
        <span className="inline-flex items-center gap-1.5">
          <RatingStars value={i.rating || 0} size="xs" />
          <span className="text-[11px] text-[var(--color-ink-muted)]">{i.rating ? i.rating.toFixed(1) : "New"}</span>
        </span>
      ),
    },
    {
      label: "Prep time",
      render: (i) => (
        <span className="text-xs inline-flex items-center gap-1">
          {i.prepTimeMinutes ? <><Clock className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" /> {i.prepTimeMinutes} min</> : "—"}
        </span>
      ),
    },
    {
      label: "Location",
      render: (i) => (
        <span className="text-xs inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {i.location}
        </span>
      ),
    },
    {
      label: "Dietary",
      render: (i) => (
        <span className="flex flex-wrap gap-1.5">
          {i.isVegetarian && <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-herb-soft)] text-[var(--color-herb)]"><Leaf className="w-3 h-3" /> Veg</span>}
          {i.isSpicy && <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-danger-bg)] text-[var(--color-danger)]"><Flame className="w-3 h-3" /> Spicy</span>}
          {!i.isVegetarian && !i.isSpicy && <span className="text-xs text-[var(--color-ink-muted)]">—</span>}
        </span>
      ),
    },
    { label: "Calories", render: (i) => <span className="text-xs font-mono-tabular">{i.calories ? `${i.calories} kcal` : "—"}</span> },
    {
      label: "Allergens",
      render: (i) => <span className="text-xs">{i.allergens?.length ? i.allergens.join(", ") : "None listed"}</span>,
    },
    {
      label: "Options",
      render: (i) => (
        <span className="text-xs">
          {i.options?.length
            ? i.options.map((g) => g.name).join(" · ")
            : "Standard"}
        </span>
      ),
    },
  ];

  return (
    <>
      <AnimatePresence>
        {ids.length > 0 && !open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-xl px-4 py-3 shadow-[var(--shadow-elevated)]">
              <span className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                <Scale className="w-4 h-4" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">Compare dishes</p>
                <p className="text-[11px] text-[var(--color-ink-muted)] truncate">{ids.length} of {max} selected</p>
              </div>
              <button
                type="button"
                onClick={clearCompare}
                className="p-2 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] cursor-pointer"
                aria-label="Clear compare list"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <Button size="sm" onClick={() => setOpen(true)}>
                Compare
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={open} onClose={() => setOpen(false)} title="Compare Dishes" description="Side-by-side price, rating, dietary and nutrition details." size="xl">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-8">
            <Scale className="w-8 h-8 text-[var(--color-primary)] mx-auto" />
            <p className="mt-3 font-semibold">Nothing to compare yet</p>
            <p className="text-sm text-[var(--color-ink-muted)] mt-1">Tap the compare icon on any dish card to add up to {max} dishes.</p>
            <Button className="mt-4" size="sm" onClick={() => setOpen(false)}>Browse Menu</Button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  <th className="w-24 text-left align-bottom p-2 text-[11px] uppercase tracking-wide text-[var(--color-ink-muted)] font-semibold sticky left-0 bg-[var(--color-surface)] z-10">
                    Dish
                  </th>
                  {items.map((item) => (
                    <th key={item.id} className="p-2 align-top min-w-[150px]">
                      <div className="relative rounded-2xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                        <img src={item.images?.[0] || "/images/hero_artisan_pizza_1796964880318.webp"} alt={item.itemName} className="w-full h-24 object-cover" />
                        <button
                          type="button"
                          onClick={() => removeCompare(item.id)}
                          aria-label={`Remove ${item.itemName} from compare`}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Link href={`/menu/${item.id}`} onClick={() => setOpen(false)} className="mt-2 block text-left font-semibold leading-snug hover:text-[var(--color-primary)] transition-colors">
                        {item.itemName}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={row.label} className={rIdx % 2 === 0 ? "bg-[var(--color-surface-subtle)]/50" : ""}>
                    <td className="p-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)] align-top sticky left-0 bg-[var(--color-surface)] z-10">
                      {row.label}
                    </td>
                    {items.map((item) => (
                      <td key={item.id} className="p-2.5 align-top border-t border-[var(--color-border)]">
                        {row.render(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={clearCompare}>
                <Trash2 className="w-3.5 h-3.5" /> Clear All
              </Button>
              <Button size="sm" onClick={() => setOpen(false)}>
                Continue Browsing <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
