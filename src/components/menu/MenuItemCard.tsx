"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, MapPin, Award, Plus, Clock, Flame, Leaf, Eye } from "lucide-react";
import type { MenuItem } from "@/types";
import { useSession } from "@/lib/auth/auth-client";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import { Button, RatingStars, StatusBadge } from "@/components/ui/primitives";
import { FavoriteButton } from "./FavoriteButton";
import { QuickViewModal } from "./QuickViewModal";

export function MenuItemCard({ item }: { item: MenuItem }) {
  const { data: session } = useSession();
  const router = useRouter();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [quickView, setQuickView] = useState(false);
  const isPremium = item.vendor?.subscriptionPlan === "premium";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(item, 1);
    showToast(`${item.itemName} added to Cash on Delivery cart.`, "success");
  };

  const handleView = () => {
    const target = `/menu/${item.id}`;
    if (!session?.user) {
      router.push(`/sign-in?redirect=${encodeURIComponent(target)}`);
      return;
    }
    router.push(target);
  };

  return (
    <>
      <article className="group relative h-full flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-[var(--shadow-card)] hover:-translate-y-1.5 hover:shadow-[var(--shadow-elevated)] hover:border-[var(--color-primary)]/45 transition-all duration-300">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-surface-subtle)]">
          <img
            src={item.images?.[0] || "/images/hero_artisan_pizza_1796964880318.webp"}
            alt={item.itemName}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10 opacity-70 group-hover:opacity-90 transition-opacity" />

          {isPremium && (
            <div className="absolute top-3 left-3">
              <StatusBadge status="premium" />
            </div>
          )}

          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuickView(true);
              }}
              aria-label={`Quick view ${item.itemName}`}
              className="w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border border-white/25 bg-black/35 text-white hover:bg-black/55 transition-all active:scale-90 cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <FavoriteButton itemId={item.id} itemName={item.itemName} />
          </div>

          <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5">
            {item.prepTimeMinutes && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/70 text-white backdrop-blur-sm">
                <Clock className="w-3 h-3" /> {item.prepTimeMinutes}m
              </span>
            )}
            {item.isVegetarian && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-700/90 text-white backdrop-blur-sm">
                <Leaf className="w-3 h-3" /> Veg
              </span>
            )}
            {item.isSpicy && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-700/90 text-white backdrop-blur-sm">
                <Flame className="w-3 h-3" /> Spicy
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
            <span className="truncate">{item.category}</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              {item.location}
            </span>
          </div>
          <div className="mt-2 flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors line-clamp-1">
              {item.itemName}
            </h3>
          </div>
          <div className="mt-1.5">
            <RatingStars value={item.rating || 0} count={item.ratingCount || 0} size="xs" />
          </div>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)] line-clamp-2 flex-1">
            {item.description}
          </p>
          <div className="mt-4 pt-3.5 border-t border-[var(--color-border)] space-y-2.5">
            {item.vendor?.id ? (
              <Link
                href={`/kitchens/${item.vendor.id}`}
                className="text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)] transition-colors truncate flex items-center gap-1 w-fit"
              >
                {item.vendor.businessName || "Partner Kitchen"}
                {isPremium && <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
              </Link>
            ) : (
              <p className="text-xs font-medium text-[var(--color-ink-secondary)] truncate flex items-center gap-1">
                {item.vendor?.businessName || "Partner Kitchen"}
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-xl font-bold text-[var(--color-ink)]">
                {formatCurrency(item.price)}
              </span>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={handleQuickAdd} aria-label={`Add ${item.itemName} to cart`}>
                  <Plus className="w-3.5 h-3.5" /> Add
                </Button>
                <Button size="sm" onClick={handleView}>
                  Details <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </article>
      <QuickViewModal item={quickView ? item : null} onClose={() => setQuickView(false)} />
    </>
  );
}
