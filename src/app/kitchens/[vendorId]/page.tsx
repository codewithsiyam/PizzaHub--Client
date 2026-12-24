"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Award, MapPin, Store, Pizza, Star } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { MenuItem, SubscriptionPlan } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { Button, EmptyState, ErrorState, RatingStars, Skeleton, StatusBadge } from "@/components/ui/primitives";

interface KitchenProfileRes {
  vendor: {
    id: string;
    name: string;
    businessName: string;
    image?: string;
    subscriptionPlan: SubscriptionPlan;
    locations: string[];
    avgRating: number;
    totalItems: number;
  };
  items: MenuItem[];
}

export default function KitchenProfilePage() {
  const params = useParams<{ vendorId: string }>();
  const vendorId = params?.vendorId || "";
  const router = useRouter();
  const [data, setData] = useState<KitchenProfileRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!vendorId) return;
    setLoading(true);
    apiFetch<KitchenProfileRes>(`/api/menu/vendor/${encodeURIComponent(vendorId)}/profile`)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Kitchen profile unavailable."))
      .finally(() => setLoading(false));
  }, [vendorId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Skeleton className="h-52 rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[370px] rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <ErrorState message={error || "Kitchen not found."} onRetry={() => router.push("/browse-menu")} />
      </div>
    );
  }

  const { vendor, items } = data;
  const isPremium = vendor.subscriptionPlan === "premium";

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden border-b border-[var(--color-border)]">
        <div className="absolute inset-0 gradient-warm" aria-hidden="true" />
        <div className="absolute inset-0 bg-dots opacity-35" aria-hidden="true" />
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[var(--color-primary)]/12 blur-3xl animate-blob" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")} className="mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </Button>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative shrink-0">
              {vendor.image ? (
                <img src={vendor.image} alt={vendor.businessName} className="w-24 h-24 rounded-3xl object-cover border-4 border-[var(--color-surface)] shadow-[var(--shadow-elevated)]" />
              ) : (
                <div className="w-24 h-24 rounded-3xl gradient-primary text-white flex items-center justify-center shadow-[var(--shadow-glow)]">
                  <Store className="w-10 h-10" />
                </div>
              )}
              {isPremium && (
                <span className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center border-2 border-[var(--color-surface)] shadow-md">
                  <Award className="w-4.5 h-4.5" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Partner Kitchen Storefront</p>
                {isPremium ? <StatusBadge status="premium" /> : <StatusBadge status="free" />}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">{vendor.businessName}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--color-ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <RatingStars value={vendor.avgRating} count={0} size="sm" />
                  <span className="text-xs text-[var(--color-ink-muted)]">
                    {vendor.avgRating ? `${vendor.avgRating.toFixed(1)} avg rating` : "New kitchen"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Pizza className="w-4 h-4 text-[var(--color-primary)]" /> {vendor.totalItems} approved {vendor.totalItems === 1 ? "dish" : "dishes"}
                </span>
                {vendor.locations.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[var(--color-primary)]" /> {vendor.locations.join(" · ")}
                  </span>
                )}
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--color-ink-muted)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur px-4 py-3">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              Cash on Delivery · Admin-reviewed menu
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold">Menu from this kitchen</h2>
          <p className="text-sm text-[var(--color-ink-muted)] mt-1">Every dish below is approved and ready for Cash on Delivery orders.</p>
        </div>
        {items.length === 0 ? (
          <EmptyState
            icon={<Store className="w-5 h-5" />}
            title="No approved dishes yet"
            description="This kitchen is still preparing its menu for Admin approval. Check back soon."
            action={<Button size="sm" onClick={() => router.push("/browse-menu")}>Browse Other Kitchens</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
              >
                <MenuItemCard item={item} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
