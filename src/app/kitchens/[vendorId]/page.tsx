"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Award,
  MapPin,
  Store,
  Pizza,
  Star,
  Clock,
  Tag,
  Instagram,
  CalendarX,
  Phone,
  Sparkles,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { MenuItem, SubscriptionPlan, VendorOffer, VendorStorefront } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { Button, EmptyState, ErrorState, RatingStars, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/cn";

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
    isOpen?: boolean;
    storefront?: VendorStorefront;
    offers?: VendorOffer[];
    autoAcceptOrders?: boolean;
  };
  items: MenuItem[];
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
  const sf = vendor.storefront || {};
  const offers = vendor.offers || [];
  const closedDays = sf.closedDays || [];
  const zones = sf.deliveryZones || [];
  const isOpen = vendor.isOpen !== false;
  const closedToday = closedDays.includes(new Date().getDay());
  const hoursConfigured = Boolean(sf.openTime && sf.closeTime);

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden border-b border-[var(--color-border)]">
        <div className="absolute inset-0 gradient-warm" aria-hidden="true" />
        {sf.coverImage && (
          <img
            src={sf.coverImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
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
                  <Award className="w-4 h-4" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Partner Kitchen Storefront</p>
                {isPremium ? <StatusBadge status="premium" /> : <StatusBadge status="free" />}
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border",
                    isOpen
                      ? "bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]"
                      : "bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger-border)]"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-[var(--color-success)] animate-pulse" : "bg-[var(--color-danger)]")} />
                  {isOpen ? "Open now" : closedToday ? "Closed today" : "Closed now"}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">{vendor.businessName}</h1>
              {sf.tagline && (
                <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] max-w-2xl">{sf.tagline}</p>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--color-ink-secondary)] pt-1">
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
            <div className="hidden lg:flex flex-col gap-2 text-xs text-[var(--color-ink-muted)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur px-4 py-3">
              <span className="inline-flex items-center gap-1.5"><Star className="w-4 h-4 fill-amber-400 text-amber-500" /> Cash on Delivery · Admin-reviewed menu</span>
              {hoursConfigured && (
                <span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {sf.openTime} – {sf.closeTime} (Dhaka time)</span>
              )}
              {vendor.autoAcceptOrders && (
                <span className="inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Instant order confirmation</span>
              )}
            </div>
          </motion.div>

          {sf.story && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-7 max-w-3xl text-sm leading-relaxed text-[var(--color-ink-secondary)] border-l-2 border-[var(--color-primary)] pl-4"
            >
              {sf.story}
            </motion.p>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active offers */}
          <section className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-xl font-bold inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[var(--color-primary)]" /> Current Offers
            </h2>
            {offers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-border-strong)] p-5 text-sm text-[var(--color-ink-muted)]">
                No promo codes right now. Slice Points still earn on every accepted order.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {offers.map((o) => (
                  <div key={o.id} className="rounded-2xl border border-dashed border-[var(--color-primary)]/50 bg-[var(--color-primary-soft)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sm text-[var(--color-primary)] tracking-wide">{o.code}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full gradient-primary text-white">
                        {o.kind === "percent" ? `${o.value}% OFF` : `${formatCurrency(o.value)} OFF`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">{o.title}</p>
                    {o.description && <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{o.description}</p>}
                    {o.minSubtotal ? (
                      <p className="text-[11px] text-[var(--color-ink-muted)] mt-1.5">Minimum order {formatCurrency(o.minSubtotal)}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Hours, zones, contact */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
              <h2 className="font-display text-lg font-bold inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--color-primary)]" /> Kitchen Info
              </h2>
              <div className="text-xs space-y-2 text-[var(--color-ink-secondary)]">
                <p className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  <span>
                    {hoursConfigured
                      ? `Open ${sf.openTime} – ${sf.closeTime} (Asia/Dhaka)`
                      : "Order anytime — no fixed opening hours listed."}
                    {closedDays.length > 0 && (
                      <span className="block text-[var(--color-ink-muted)] mt-0.5">
                        Closed on {closedDays.map((d) => DAYS[d] || d).join(", ")}
                      </span>
                    )}
                  </span>
                </p>
                {zones.length > 0 && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span>Delivers to: {zones.join(" · ")}</span>
                  </p>
                )}
                {closedToday && (
                  <p className="flex items-start gap-2 text-[var(--color-danger)]">
                    <CalendarX className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Closed today — you can still browse the menu and plan ahead.
                  </p>
                )}
                {sf.instagram && (
                  <a
                    href={sf.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-primary)] hover:underline"
                  >
                    <Instagram className="w-3.5 h-3.5" /> Follow on Instagram
                  </a>
                )}
                <p className="flex items-center gap-1.5 text-[var(--color-ink-muted)]">
                  <Phone className="w-3.5 h-3.5" /> Orders are coordinated through your PizzaHub order chat.
                </p>
              </div>
            </div>
          </section>
        </div>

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
