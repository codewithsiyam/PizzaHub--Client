"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  ShieldCheck,
  Clock,
  Award,
  Pizza,
  Leaf,
  Flame,
  Sparkles,
  UtensilsCrossed,
  CupSoda,
  Search,
  Star,
  ChefHat,
  Store,
  Heart,
  Truck,
  BadgeCheck,
  MessageCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PIZZA_CATEGORIES, type MenuItem } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { PizzaShowcaseSection } from "@/components/three/PizzaShowcaseSection";
import { Reveal } from "@/components/motion/Reveal";
import { Button, EmptyState, ErrorState, Skeleton } from "@/components/ui/primitives";

const CATEGORY_META: Record<(typeof PIZZA_CATEGORIES)[number], { icon: React.ComponentType<{ className?: string }>; tone: string; blurb: string }> = {
  "Classic Pizzas": { icon: Pizza, tone: "from-red-500/15 to-amber-500/10 text-red-600", blurb: "Timeless stone-baked favourites" },
  "Vegetarian Pizzas": { icon: Leaf, tone: "from-emerald-500/15 to-lime-500/10 text-emerald-600", blurb: "Garden fresh, veggie loaded" },
  "Meat Lovers": { icon: Flame, tone: "from-orange-500/15 to-red-500/10 text-orange-600", blurb: "Hearty, smoky & protein rich" },
  "Specialty / Gourmet Pizzas": { icon: Sparkles, tone: "from-amber-500/15 to-yellow-500/10 text-amber-600", blurb: "Chef-crafted signature pies" },
  "Sides & Appetizers": { icon: UtensilsCrossed, tone: "from-rose-500/15 to-orange-500/10 text-rose-600", blurb: "Dips, bites & shareable sides" },
  "Beverages & Desserts": { icon: CupSoda, tone: "from-sky-500/15 to-indigo-500/10 text-sky-600", blurb: "Cool sips & sweet finishes" },
};

const WHY_CARDS = [
  {
    icon: ShieldCheck,
    title: "Admin-Reviewed Listings",
    body: "Every dish submitted by a partner kitchen starts in Pending review until approved by our moderation team.",
  },
  {
    icon: Clock,
    title: "Scheduled Delivery Requests",
    body: "Pick your delivery date and address, then follow every kitchen update in your live order timeline.",
  },
  {
    icon: Award,
    title: "Transparent Partner Tiers",
    body: "Kitchens start free with up to 3 active items and upgrade to Premium via Stripe for unlimited listings.",
  },
  {
    icon: Truck,
    title: "Simple Cash on Delivery",
    body: "No card required for pizza orders. Pay cash when your freshly baked order reaches your door.",
  },
  {
    icon: Heart,
    title: "Save Your Favourites",
    body: "Tap the heart on any dish to build a wishlist that stays with you across visits.",
  },
  {
    icon: BadgeCheck,
    title: "Verified Partner Kitchens",
    body: "Every storefront is tied to a verified vendor account with live ratings and honest reviews.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [featured, setFeatured] = useState<MenuItem[]>([]);
  const [featuredTab, setFeaturedTab] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const heroImageY = useTransform(scrollYProgress, [0, 1], [0, 84]);
  const heroBadgeY = useTransform(scrollYProgress, [0, 1], [0, -28]);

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/browse-menu?search=${encodeURIComponent(q)}` : "/browse-menu");
  };

  const heroInitial = reduceMotion ? false : { opacity: 0, y: 18 };

  return (
    <div className="pb-24 overflow-clip">
      {/* 1. Hero */}
      <section ref={heroRef} className="relative">
        <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 bg-grid opacity-50 pointer-events-none" aria-hidden="true" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[var(--color-accent)]/15 blur-3xl animate-blob pointer-events-none" aria-hidden="true" />
        <div className="absolute top-40 -left-24 w-80 h-80 rounded-full bg-[var(--color-primary)]/10 blur-3xl animate-blob pointer-events-none" style={{ animationDelay: "-6s" }} aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={heroInitial}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ y: reduceMotion ? 0 : heroTextY }}
              className="lg:col-span-6 space-y-7"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur text-xs font-semibold text-[var(--color-ink-secondary)] shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-60 animate-ping" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]" />
                </span>
                Neighborhood Pizzeria Marketplace · Cash on Delivery
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.7rem] font-bold tracking-tight leading-[1.04] text-balance">
                Hot &amp; fresh artisanal pizza from{" "}
                <span className="text-gradient">local partner kitchens</span>
              </h1>

              <p className="text-base sm:text-lg text-[var(--color-ink-secondary)] leading-relaxed max-w-xl">
                Browse admin-reviewed menus from independent pizzerias, filter by category, neighbourhood or budget, schedule your delivery date, and track every kitchen confirmation in real time.
              </p>

              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search truffle pizza, garlic knots, a kitchen…"
                    aria-label="Search the pizza menu"
                    className="w-full h-13 pl-11 pr-4 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm shadow-[var(--shadow-card)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-soft)] transition-all"
                  />
                </div>
                <Magnetic>
                  <Button type="submit" size="lg" className="h-13 px-7 w-full sm:w-auto">
                    Find Pizza <ArrowRight className="w-4 h-4" />
                  </Button>
                </Magnetic>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button variant="outline" size="lg" onClick={() => router.push("/sign-up")}>
                  <Store className="w-4 h-4" /> Partner as a Kitchen
                </Button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  Ask our AI Concierge
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-2 text-sm">
                <span className="inline-flex items-center gap-2 text-[var(--color-ink-secondary)]">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" /> Honest reviews &amp; ratings
                </span>
                <span className="inline-flex items-center gap-2 text-[var(--color-ink-secondary)]">
                  <ChefHat className="w-4 h-4 text-[var(--color-primary)]" /> 6 curated categories
                </span>
                <span className="inline-flex items-center gap-2 text-[var(--color-ink-secondary)]">
                  <Clock className="w-4 h-4 text-[var(--color-primary)]" /> Live order timeline
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              style={{ y: reduceMotion ? 0 : heroImageY }}
              className="lg:col-span-6 relative"
            >
              <div className="relative rounded-[2rem] overflow-hidden border border-[var(--color-border)] shadow-[var(--shadow-elevated)] aspect-[5/4] bg-[var(--color-surface-subtle)]">
                <img
                  src="/images/hero_artisan_pizza_1796964880318.webp"
                  alt="Freshly baked artisan Margherita pizza"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 text-white">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">Signature marketplace dish</p>
                    <p className="font-display text-xl sm:text-2xl font-semibold mt-1">Handcrafted pies &amp; sides from local kitchens</p>
                  </div>
                </div>
              </div>

              {/* Floating info cards */}
              <motion.div style={{ y: reduceMotion ? 0 : heroBadgeY }} className="absolute -top-5 -left-3 sm:left-4 animate-float">
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur px-4 py-3 shadow-[var(--shadow-elevated)]">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                    <BadgeCheck className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">Admin Approved</p>
                    <p className="text-[11px] text-[var(--color-ink-muted)]">Every dish reviewed</p>
                  </div>
                </div>
              </motion.div>

              <div className="absolute -bottom-6 -right-2 sm:right-4 animate-float-slow" style={{ animationDelay: "-2.5s" }}>
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur px-4 py-3 shadow-[var(--shadow-elevated)]">
                  <div className="flex -space-x-2">
                    {[
                      "/images/pizza_classic_margherita_1796964882188.webp",
                      "/images/pizza_pepperoni_meat_1796964881618.webp",
                      "/images/pizza_veggie_garden_1796964881479.webp",
                    ].map((src) => (
                      <img key={src} src={src} alt="" className="w-8 h-8 rounded-full object-cover border-2 border-[var(--color-surface)]" />
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-500" />
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">Loved by local pizza lovers</p>
                  </div>
                </div>
              </div>

              <div className="hidden sm:flex absolute top-1/2 -right-5 -translate-y-1/2 w-14 h-14 rounded-2xl gradient-primary text-white items-center justify-center shadow-[var(--shadow-glow)] animate-float" style={{ animationDelay: "-1.2s" }}>
                <Pizza className="w-7 h-7 animate-spin-slow" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Featured Menu Items */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Curated Highlights</p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">Featured Menu Items</h2>
            <p className="text-sm text-[var(--color-ink-muted)] mt-1.5">Premium partner kitchens get priority placement in the spotlight.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")}>
            View All Approved Items <ArrowRight className="w-4 h-4" />
          </Button>
        </Reveal>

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
          <ErrorState message={error} onRetry={loadFeatured} />
        ) : featured.length === 0 ? (
          <EmptyState
            title="No Approved Menu Items Yet"
            description="Run the demo seed script or sign up as a Vendor to submit dishes for Admin approval."
            icon={<Pizza className="w-5 h-5" />}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((item, idx) => (
              <Reveal key={item.id} delay={Math.min(idx * 0.07, 0.35)}>
                <MenuItemCard item={item} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 3. Category Explorer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        <Reveal className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Browse by Category</p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">Six Categories. Endless Cravings.</h2>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PIZZA_CATEGORIES.map((cat, idx) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            return (
              <Reveal key={cat} delay={idx * 0.06}>
                <Link
                  href={`/browse-menu?category=${encodeURIComponent(cat)}`}
                  className="group relative flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 overflow-hidden card-lift hover:border-[var(--color-primary)]/50"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${meta.tone} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} aria-hidden="true" />
                  <div className="relative flex items-center gap-4 min-w-0">
                    <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${meta.tone} flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300`}>
                      <Icon className="w-5.5 h-5.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-base font-semibold truncate">{cat}</span>
                      <span className="block text-xs text-[var(--color-ink-muted)] mt-0.5 truncate">{meta.blurb}</span>
                    </span>
                  </div>
                  <ArrowRight className="relative w-4 h-4 text-[var(--color-ink-muted)] group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all shrink-0" />
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 4. Why Choose PizzaHub */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        <Reveal className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 sm:p-10 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[var(--color-accent)]/10 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Built for trust</p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold mb-8">Why Choose PizzaHub?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {WHY_CARDS.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <Reveal key={card.title} delay={idx * 0.05}>
                    <div className="group h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/60 p-5 hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)]/35 hover:shadow-md transition-all duration-300">
                      <span className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-transform">
                        <Icon className="w-5 h-5" />
                      </span>
                      <h3 className="mt-4 font-display text-lg font-semibold">{card.title}</h3>
                      <p className="mt-1.5 text-sm text-[var(--color-ink-muted)] leading-relaxed">{card.body}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 5. How PizzaHub Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        <Reveal className="mb-8 text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">Simple as 1 · 2 · 3</p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">How PizzaHub Works</h2>
          <p className="text-sm text-[var(--color-ink-muted)] mt-2">From browsing to the first bite, everything stays transparent.</p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {[
            { step: "01", icon: Search, title: "Search & Filter the Menu", body: "Explore approved dishes by category, neighbourhood, dietary tags, ratings, and price range." },
            { step: "02", icon: ShoppingBagIcon, title: "Submit Your Delivery Request", body: "Sign in as a Customer, choose a delivery date and address, and send your cash-on-delivery request directly to the kitchen." },
            { step: "03", icon: Truck, title: "Track Kitchen Confirmation", body: "Follow status transitions in your dashboard from Pending to Accepted, Declined, or Cancelled with a full timeline." },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.step} delay={idx * 0.1}>
                <div className="relative h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                  <div className="flex items-center justify-between gap-3">
                    <span className="w-11 h-11 rounded-xl gradient-primary text-white flex items-center justify-center shadow-md shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display text-4xl font-bold leading-none text-[var(--color-primary)]/20 select-none">
                      {s.step}
                    </span>
                  </div>
                  <p className="mt-4 font-mono-tabular text-[11px] font-bold text-[var(--color-primary)] uppercase tracking-wider">Step {s.step}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-[var(--color-ink-muted)] leading-relaxed">{s.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 6. AI Concierge Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 sm:p-10">
            <div className="absolute inset-0 gradient-warm opacity-80" aria-hidden="true" />
            <div className="absolute right-8 -bottom-10 w-56 h-56 rounded-full border-[16px] border-[var(--color-primary)]/10 animate-float-slow" aria-hidden="true" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-surface)]/80 border border-[var(--color-border)] text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  <Sparkles className="w-3.5 h-3.5" /> AI Menu Concierge
                </span>
                <h2 className="mt-4 font-display text-2xl sm:text-3xl font-bold leading-tight">
                  Not sure what to order? Let our Concierge pick for you.
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-[var(--color-ink-secondary)] max-w-xl">
                  Describe your mood, budget, or dietary craving and get a tailored recommendation grounded only in our live approved menu.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button size="lg" onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}>
                    <Sparkles className="w-4 h-4" /> Ask the Concierge
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => router.push("/browse-menu")}>
                    Browse All Dishes
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
                {["Something spicy under $15", "Best vegetarian for two", "Dessert + drink combo", "Premium signature dish"].map((prompt, idx) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}
                    className="text-left text-xs font-medium rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur px-3.5 py-3.5 hover:border-[var(--color-primary)] hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer animate-fade-up"
                    style={{ animationDelay: `${idx * 90}ms` }}
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 7. Interactive 3D Pizza Showcase (existing feature) */}
      <div className="mt-24">
        <PizzaShowcaseSection />
      </div>

      {/* 8. Vendor CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl p-8 sm:p-12 text-white" style={{ backgroundImage: "var(--gradient-ink)" }}>
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[var(--color-primary)]/30 blur-3xl" aria-hidden="true" />
            <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[var(--color-accent)]/20 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">For Pizzerias &amp; Cloud Kitchens</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                  Put your kitchen on the neighbourhood map.
                </h2>
                <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                  Start free with up to 3 active dishes. Upgrade to Premium for unlimited listings, featured placement, a Premium badge, and a full kitchen analytics studio.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                <Button size="lg" onClick={() => router.push("/sign-up")} className="px-8">
                  Open Your Kitchen <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" className="bg-white/10 text-white border-white/25 hover:bg-white/20" onClick={() => router.push("/browse-menu?featuredOnly=true")}>
                  See Premium Kitchens
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

function Magnetic({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  if (reduce) return <>{children}</>;

  return (
    <motion.div
      ref={ref}
      className="shrink-0 inline-block"
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.4 }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const relX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
        const relY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
        setOffset({ x: relX * 6, y: relY * 4 });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
    >
      {children}
    </motion.div>
  );
}

function ShoppingBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
