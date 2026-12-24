"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, MapPin, Award, Plus, Clock, Flame, Leaf, Store } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import type { MenuItem } from "@/types";
import { Button, Dialog, RatingStars } from "@/components/ui/primitives";
import { FavoriteButton } from "./FavoriteButton";

export function QuickViewModal({
  item,
  onClose,
}: {
  item: MenuItem | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const handleDetails = () => {
    if (!item) return;
    const target = `/menu/${item.id}`;
    onClose();
    if (!session?.user) {
      router.push(`/sign-in?redirect=${encodeURIComponent(target)}`);
      return;
    }
    router.push(target);
  };

  return (
    <Dialog open={Boolean(item)} onClose={onClose} title={item?.itemName || "Dish Quick View"} description={item ? `${item.category} · ${item.vendor?.businessName || "Partner Kitchen"}` : undefined} size="lg">
      {item && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="relative rounded-2xl overflow-hidden border border-[var(--color-border)] aspect-[4/3] bg-[var(--color-surface-subtle)]">
            <img
              src={item.images?.[0] || "/images/hero_artisan_pizza_1796964880318.webp"}
              alt={item.itemName}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 right-3">
              <FavoriteButton itemId={item.id} itemName={item.itemName} size="md" />
            </div>
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
              {item.prepTimeMinutes && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/70 text-white backdrop-blur-sm">
                  <Clock className="w-3 h-3" /> {item.prepTimeMinutes} min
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

          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <RatingStars value={item.rating || 0} count={item.ratingCount || 0} size="sm" />
              {item.vendor?.subscriptionPlan === "premium" && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  <Award className="w-3.5 h-3.5" /> Premium Kitchen
                </span>
              )}
            </div>
            <p className="mt-3 text-sm text-[var(--color-ink-secondary)] leading-relaxed flex-1">{item.description}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
                <dt className="text-[var(--color-ink-muted)]">Location</dt>
                <dd className="mt-1 font-semibold inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {item.location}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
                <dt className="text-[var(--color-ink-muted)]">Price</dt>
                <dd className="mt-1 font-mono-tabular font-bold text-base">{formatCurrency(item.price)}</dd>
              </div>
            </dl>
            {item.vendor?.id && (
              <Link
                href={`/kitchens/${item.vendor.id}`}
                onClick={onClose}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]"
              >
                <Store className="w-3.5 h-3.5" /> Visit {item.vendor.businessName || "kitchen"} storefront
              </Link>
            )}
            <div className="mt-5 flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  addItem(item, 1);
                  showToast(`${item.itemName} added to your cart.`, "success");
                }}
              >
                <Plus className="w-4 h-4" /> Add to Cart
              </Button>
              <Button className="flex-1" onClick={handleDetails}>
                Full Details <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
