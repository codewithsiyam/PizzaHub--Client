"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ShieldCheck, Clock, Award, Pizza, Leaf, Flame, Sparkles, UtensilsCrossed, CupSoda } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PIZZA_CATEGORIES, type MenuItem } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { PizzaShowcaseSection } from "@/components/three/PizzaShowcaseSection";
import { Button, EmptyState, ErrorState, Skeleton } from "@/components/ui/primitives";

const CATEGORY_ICONS = {
  "Classic Pizzas": Pizza,
  "Vegetarian Pizzas": Leaf,
  "Meat Lovers": Flame,
  "Specialty / Gourmet Pizzas": Sparkles,
  "Sides & Appetizers": UtensilsCrossed,
  "Beverages & Desserts": CupSoda,
} as const;

export default function HomePage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [featured, setFeatured] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeatured = useCallback(() => {
    setLoading(true);
    setError(null);
    apiFetch<{ items: MenuItem[] }>("/api/menu?sort=featured&limit=6")
      .then((res) => setFeatured(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load featured items."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero / Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-10 shadow-[var(--shadow-card)]"
          >
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                Neighborhood Pizzeria Marketplace
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-ink)] leading-[1.08]">
                Hot &amp; Fresh Artisanal Pizza Ordered Directly from Partner Kitchens
              </h1>
              <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
                Browse admin-reviewed menus from local pizzerias, filter by category or neighborhood,
                schedule your delivery date, and track kitchen confirmation in your order timeline.
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-[var(--color-border)] flex flex-wrap gap-3">
              <Button size="lg" onClick={() => router.push("/browse-menu")}>
                Explore Pizza Menu <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => router.push("/sign-up")}>
                Partner as a Kitchen
              </Button>
            </div>
          </motion.div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[var(--color-border)] min-h-[300px] lg:min-h-[420px]">
            <img
              src="/images/hero_artisan_pizza_1796964880318.webp"
              alt="Freshly baked Margherita pizza"
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Featured Marketplace Dish
              </p>
              <p className="font-display text-xl font-semibold mt-1">
                Handcrafted Pies &amp; Sides from Local Partner Kitchens
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Menu Items */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">Curated Highlights</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold">Featured Menu Items</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")}>
            View All Approved Items <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[370px] rounded-xl" />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadFeatured} />
        ) : featured.length === 0 ? (
          <EmptyState
            title="No Approved Menu Items Yet"
            description="Run the demo seed script or sign up as a Vendor to submit dishes for Admin approval."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.06, 0.3) }}
              >
                <MenuItemCard item={item} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Exact 6 Pizza Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">Browse by Category</p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold">Pizza Categories</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PIZZA_CATEGORIES.map((cat, idx) => {
            const Icon = CATEGORY_ICONS[cat];
            return (
              <motion.button
                key={cat}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                onClick={() => router.push(`/browse-menu?category=${encodeURIComponent(cat)}`)}
                className="group text-left rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex items-center justify-between gap-4 hover:border-[var(--color-primary)] hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-display text-base font-semibold truncate">{cat}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--color-ink-muted)] group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 4. Why Choose PizzaHub? */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-11">
          <h2 className="font-display text-2xl sm:text-3xl font-bold mb-8">Why Choose PizzaHub?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[var(--color-primary)]" />
              <h3 className="font-display text-lg font-semibold">Admin-Reviewed Listings</h3>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Every dish submitted by a partner kitchen starts in Pending review until approved by an Admin.
              </p>
            </div>
            <div className="space-y-2.5">
              <Clock className="w-6 h-6 text-[var(--color-primary)]" />
              <h3 className="font-display text-lg font-semibold">Scheduled Delivery Requests</h3>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Select your delivery date and address, then follow status updates in your order timeline.
              </p>
            </div>
            <div className="space-y-2.5">
              <Award className="w-6 h-6 text-[var(--color-primary)]" />
              <h3 className="font-display text-lg font-semibold">Transparent Partner Tiers</h3>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Kitchens start free with up to 3 active items and can upgrade to Premium via Stripe for unlimited listings.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 5. How PizzaHub Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold mb-8">How PizzaHub Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { step: "01", title: "Search & Filter the Menu", body: "Explore approved dishes by category, neighborhood, dietary tags, and price range." },
            { step: "02", title: "Submit Your Delivery Request", body: "Sign in as a Customer, choose a delivery date and address, and send your request directly to the kitchen." },
            { step: "03", title: "Track Kitchen Confirmation", body: "Follow status transitions in your Customer Dashboard from Pending to Accepted, Declined, or Cancelled." },
          ].map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-2.5 hover:border-[var(--color-primary)]/40 hover:shadow-md transition-all"
            >
              <span className="font-mono-tabular text-xs font-bold text-[var(--color-primary)]">Step {s.step}</span>
              <h3 className="font-display text-lg font-semibold">{s.title}</h3>
              <p className="text-sm text-[var(--color-ink-muted)]">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6. Interactive 3D Pizza Showcase */}
      <PizzaShowcaseSection />
    </div>
  );
}
