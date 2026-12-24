"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  MapPin,
  Award,
  Minus,
  Plus,
  ShoppingBag,
  Clock,
  Flame,
  Leaf,
  Store,
  Star,
  MessageSquarePlus,
  CheckCircle2,
  Pencil,
  ArrowRight,
  Share2,
  Scale,
  Gift,
  Coins,
  Info,
  CalendarX,
  Tag,
  History,
  ChevronRight,
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/format";
import { useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import { useCompare } from "@/providers/CompareProvider";
import { pushRecentlyViewed, getRecentlyViewed, type RecentlyViewedEntry } from "@/lib/recentlyViewed";
import { fireConfetti } from "@/components/ui/Confetti";
import { playSound } from "@/lib/sound";
import type { AppUser, MenuItem, MenuItemReview, Order } from "@/types";
import {
  Button,
  Card,
  Dialog,
  ErrorState,
  FormField,
  Input,
  RatingStars,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { FavoriteButton } from "@/components/menu/FavoriteButton";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import {
  MenuOptionsPicker,
  defaultOptionSelection,
  flattenOptions,
  optionDelta,
  validateOptionSelection,
} from "@/components/menu/MenuOptionsPicker";

const SLOTS = ["ASAP (next available)", "Lunch 12:00–14:00", "Afternoon 14:00–17:00", "Dinner 18:00–21:00", "Late 21:00–23:00"];

export default function ItemDetailsPage() {
  const params = useParams<{ id: string }>();
  const itemId = params?.id || "";
  const { data: session, isPending } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const router = useRouter();
  const { showToast } = useToast();
  const { addItem } = useCart();
  const { isCompared, toggleCompare } = useCompare();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [related, setRelated] = useState<MenuItem[]>([]);
  const [recent, setRecent] = useState<RecentlyViewedEntry[]>([]);

  // Options
  const [selection, setSelection] = useState<Record<string, string[]>>({});

  // Order form
  const [showOrder, setShowOrder] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [deliveryDate, setDeliveryDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [deliverySlot, setDeliverySlot] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [offerCode, setOfferCode] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftName, setGiftName] = useState("");
  const [giftPhone, setGiftPhone] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [hidePrices, setHidePrices] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Profile
  const [addresses, setAddresses] = useState<AppUser["addresses"]>([]);
  const [points, setPoints] = useState(0);

  // Reviews
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(`/menu/${itemId}`)}`);
    }
  }, [isPending, user, itemId, router]);

  useEffect(() => {
    if (isPending || !user || !itemId) return;
    setLoading(true);
    apiFetch<{ item: MenuItem }>(`/api/menu/${encodeURIComponent(itemId)}`, { requireAuth: true })
      .then((res) => {
        setItem(res.item);
        setSelection(defaultOptionSelection(res.item.options));
        pushRecentlyViewed({
          id: res.item.id,
          itemName: res.item.itemName,
          price: res.item.price,
          image: res.item.images?.[0],
          category: res.item.category,
          vendorName: res.item.vendor?.businessName,
        });
        if (res.item.vendorId) {
          apiFetch<{ items: MenuItem[] }>(`/api/menu?category=${encodeURIComponent(res.item.category)}&limit=4&sort=rating`)
            .then((r) => setRelated(r.items.filter((i) => i.id !== res.item.id).slice(0, 3)))
            .catch(() => {});
        }
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Item unavailable."))
      .finally(() => setLoading(false));
  }, [isPending, user, itemId]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ user: AppUser }>("/api/profile", { requireAuth: true })
      .then((res) => {
        setAddresses(res.user.addresses || []);
        setPoints(Number(res.user.loyaltyPoints || 0));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    setRecent(getRecentlyViewed().filter((r) => r.id !== itemId).slice(0, 6));
  }, [itemId]);

  const myReview = useMemo(
    () => (item?.reviews || []).find((r) => r.customerId === user?.id),
    [item, user]
  );

  const reviewBreakdown = useMemo(() => {
    const reviews = item?.reviews || [];
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => Math.round(r.rating) === star).length,
    }));
  }, [item]);

  if (isPending || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-9 w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Skeleton className="lg:col-span-6 h-[420px] rounded-3xl" />
          <Skeleton className="lg:col-span-6 h-[420px] rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !item) {
    return <div className="max-w-2xl mx-auto px-4 py-16"><ErrorState message={error || "Not found."} onRetry={() => router.push("/browse-menu")} /></div>;
  }

  const isOwn = user?.id === item.vendorId;
  const groups = item.options || [];
  const selectedOptions = flattenOptions(groups, selection);
  const unitPrice = Number(Math.max(0.01, item.price + optionDelta(selectedOptions)).toFixed(2));
  const canOrder = user?.role === "customer" && !isOwn && item.status === "approved";
  const soldOutOnDate = Boolean(item.soldOutDates?.includes(deliveryDate));
  const soldOutToday = Boolean(item.soldOutDates?.includes(new Date().toISOString().slice(0, 10)));

  // Estimated pricing preview
  const itemsSubtotal = Number((unitPrice * quantity).toFixed(2));
  const vendorOffers = item.vendor?.offers || [];
  const matchedOffer = vendorOffers.find(
    (o) => o.code.toUpperCase() === offerCode.trim().toUpperCase() && itemsSubtotal >= (o.minSubtotal || 0)
  );
  const offerDiscount = matchedOffer
    ? Number(Math.min(itemsSubtotal, matchedOffer.kind === "percent" ? (itemsSubtotal * matchedOffer.value) / 100 : matchedOffer.value).toFixed(2))
    : 0;
  const afterOffer = Number((itemsSubtotal - offerDiscount).toFixed(2));
  const maxRedeemable = Math.min(points, Math.floor(Math.min(itemsSubtotal * 0.5, afterOffer) * 100));
  const redeemable = Math.min(redeemPoints, maxRedeemable - (maxRedeemable % 100));
  const pointsDiscount = Number((redeemable * 0.01).toFixed(2));
  const estimatedTotal = Number(Math.max(0, afterOffer - pointsDiscount).toFixed(2));
  const compared = isCompared(item.id);

  const handleAddToCart = (buyNow = false) => {
    if (soldOutToday) {
      showToast(`${item.itemName} is sold out today.`, "error");
      return;
    }
    const err = validateOptionSelection(groups, selection);
    if (err) {
      showToast(err, "error");
      return;
    }
    addItem(item, quantity, selectedOptions);
    showToast(`${item.itemName} × ${quantity} added to your Cash on Delivery cart.`, "success");
    if (buyNow) router.push("/cart");
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canOrder || submitting) return;
    if (soldOutOnDate) {
      showToast("This dish is sold out for the selected date. Pick another date.", "error");
      return;
    }
    const err = validateOptionSelection(groups, selection);
    if (err) {
      showToast(err, "error");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch<{ order: Order }>("/api/orders", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({
          itemId: item.id,
          quantity,
          optionChoiceIds: selectedOptions.map((o) => o.choiceId),
          deliveryDate,
          deliverySlot: deliverySlot.trim(),
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
          offerCode: offerCode.trim(),
          redeemPoints: redeemable,
          gift: {
            recipientName: giftName.trim(),
            recipientPhone: giftPhone.trim(),
            note: giftNote.trim(),
            hidePrices,
          },
        }),
      });
      fireConfetti();
      playSound("success");
      showToast("Order submitted! Track status in My Orders.", "success");
      router.push("/dashboard/customer");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not submit order.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewForm = () => {
    setReviewRating(myReview?.rating || 5);
    setReviewComment(myReview?.comment || "");
    setReviewOpen(true);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewBusy) return;
    setReviewBusy(true);
    try {
      const res = await apiFetch<{ review: MenuItemReview; rating: number; ratingCount: number; reviews: MenuItemReview[] }>(
        `/api/menu/${encodeURIComponent(item.id)}/reviews`,
        {
          method: "POST",
          requireAuth: true,
          body: JSON.stringify({ rating: reviewRating, comment: reviewComment.trim() }),
        }
      );
      setItem((prev) =>
        prev ? { ...prev, rating: res.rating, ratingCount: res.ratingCount, reviews: res.reviews } : prev
      );
      showToast(myReview ? "Your review was updated." : "Thanks for sharing your review!", "success");
      setReviewOpen(false);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not submit review.", "error");
    } finally {
      setReviewBusy(false);
    }
  };

  const shareDish = async () => {
    const url = `${window.location.origin}/menu/${item.id}`;
    const shareData = { title: `${item.itemName} · PizzaHub`, text: `Try ${item.itemName} on PizzaHub — ${formatCurrency(item.price)}`, url };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Dish link copied to clipboard.", "success");
      }
    } catch {
      // user cancelled share
    }
  };

  const reviews = item.reviews || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")}>
          <ArrowLeft className="w-4 h-4" /> Back to Menu
        </Button>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={shareDish}>
            <Share2 className="w-3.5 h-3.5" /> Share
          </Button>
          <Button
            variant={compared ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              const added = toggleCompare(item.id);
              showToast(added ? `${item.itemName} added to compare.` : `${item.itemName} removed from compare.`, "info");
            }}
            aria-pressed={compared}
          >
            <Scale className="w-3.5 h-3.5" /> {compared ? "In Compare" : "Compare"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}>
            <span className="text-[var(--color-primary)] font-semibold">Ask AI Concierge</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--color-border)] shadow-[var(--shadow-card)] bg-[var(--color-surface-subtle)] group">
            <img
              key={selectedIdx}
              src={item.images[selectedIdx] || item.images[0]}
              alt={item.itemName}
              className="w-full h-full object-cover animate-pop"
            />
            <div className="absolute top-4 right-4">
              <FavoriteButton itemId={item.id} itemName={item.itemName} size="lg" />
            </div>
            {soldOutToday && (
              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/80 text-white text-xs font-semibold backdrop-blur-sm">
                <CalendarX className="w-3.5 h-3.5" /> Sold out today
              </div>
            )}
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
              {item.isVegetarian && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-700/90 text-white backdrop-blur-sm">
                  <Leaf className="w-3 h-3" /> Vegetarian
                </span>
              )}
              {item.isSpicy && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-700/90 text-white backdrop-blur-sm">
                  <Flame className="w-3 h-3" /> Spicy
                </span>
              )}
              {item.prepTimeMinutes && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/65 text-white backdrop-blur-sm">
                  <Clock className="w-3 h-3" /> {item.prepTimeMinutes} min prep
                </span>
              )}
              {item.calories ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/65 text-white backdrop-blur-sm">
                  {item.calories} kcal
                </span>
              ) : null}
            </div>
          </div>
          {item.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
              {item.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                    i === selectedIdx ? "border-[var(--color-primary)] scale-105 shadow-md" : "border-[var(--color-border)] opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt={`${item.itemName} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Nutrition & allergens */}
          {(item.calories || (item.ingredients && item.ingredients.length > 0) || (item.allergens && item.allergens.length > 0)) && (
            <Card className="p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> Nutrition & Ingredients
              </p>
              {item.calories ? (
                <p className="text-sm">
                  <span className="font-mono-tabular font-bold">{item.calories}</span> kcal per serving
                </p>
              ) : null}
              {item.ingredients && item.ingredients.length > 0 && (
                <p className="text-xs text-[var(--color-ink-secondary)]">
                  <span className="font-semibold">Ingredients:</span> {item.ingredients.join(", ")}
                </p>
              )}
              {item.allergens && item.allergens.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.allergens.map((a) => (
                    <span key={a} className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-warning-bg)] text-[var(--color-warning)] border border-[var(--color-warning-border)]">
                      Contains {a}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.08 }} className="lg:col-span-6">
          <Card className="p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border)]">{item.category}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {item.location}</span>
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold leading-tight">{item.itemName}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <RatingStars value={item.rating || 0} count={item.ratingCount || 0} size="md" />
                {reviews.length > 0 && (
                  <span className="text-xs text-[var(--color-ink-muted)]">· {reviews.length} customer {reviews.length === 1 ? "review" : "reviews"}</span>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono-tabular text-3xl font-bold text-[var(--color-primary)]">{formatCurrency(unitPrice)}</span>
                  {selectedOptions.length > 0 && (
                    <span className="ml-2 text-xs text-[var(--color-ink-muted)]">base {formatCurrency(item.price)}</span>
                  )}
                </div>
                {item.vendor?.id && (
                  <Link href={`/kitchens/${item.vendor.id}`} className="text-right text-xs group max-w-[55%]">
                    <span className="font-semibold inline-flex items-center gap-1.5 group-hover:text-[var(--color-primary)] transition-colors">
                      <Store className="w-3.5 h-3.5" /> {item.vendor?.businessName || "Partner Kitchen"}
                    </span>
                    {item.vendor?.subscriptionPlan === "premium" && (
                      <span className="mt-0.5 flex items-center justify-end gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                        <Award className="w-3.5 h-3.5" /> Premium Partner
                      </span>
                    )}
                    <span className="mt-0.5 flex items-center justify-end gap-1 text-[var(--color-ink-muted)] group-hover:underline">
                      Visit storefront <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                )}
              </div>
            </div>

            <p className="text-sm text-[var(--color-ink-secondary)] border-y border-[var(--color-border)] py-4 leading-relaxed">{item.description}</p>

            {/* Vendor offers */}
            {vendorOffers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {vendorOffers.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => { setOfferCode(o.code); if (!showOrder) setShowOrder(true); }}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-full border border-dashed border-[var(--color-primary)]/50 bg-[var(--color-primary-soft)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors cursor-pointer"
                  >
                    <Tag className="w-3 h-3" />
                    {o.code} · {o.kind === "percent" ? `${o.value}% off` : `${formatCurrency(o.value)} off`}
                    {o.minSubtotal ? ` · min ${formatCurrency(o.minSubtotal)}` : ""}
                  </button>
                ))}
              </div>
            )}

            {/* Options selection */}
            {groups.length > 0 && (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4">
                <MenuOptionsPicker groups={groups} selection={selection} onChange={setSelection} />
              </div>
            )}

            {!canOrder ? (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 text-sm text-[var(--color-ink-muted)]">
                {user?.role !== "customer"
                  ? "Only Customer accounts may submit pizza orders. You can still save this dish to your favorites."
                  : "This item is not currently orderable."}
              </div>
            ) : !showOrder ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">Quantity</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono-tabular font-bold text-sm" aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={quantity >= 20}
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="w-8 h-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant="outline"
                    size="lg"
                    className="flex-1"
                    disabled={soldOutToday}
                    onClick={() => handleAddToCart(false)}
                  >
                    <ShoppingBag className="w-4 h-4" /> {soldOutToday ? "Sold Out Today" : `Add to Cart · ${formatCurrency(unitPrice * quantity)}`}
                  </Button>
                  <Button size="lg" className="flex-1" disabled={soldOutToday} onClick={() => setShowOrder(true)}>
                    Order This Dish <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">Quantity</p>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{formatCurrency(unitPrice)} each (max 20)</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-mono-tabular font-bold text-base" aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={quantity >= 20}
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-right ml-auto">
                    <p className="text-xs text-[var(--color-ink-muted)]">Items subtotal</p>
                    <p className="font-mono-tabular text-lg font-bold text-[var(--color-primary)]">{formatCurrency(itemsSubtotal)}</p>
                  </div>
                </div>

                {selectedOptions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedOptions.map((o) => (
                      <span key={`${o.groupId}_${o.choiceId}`} className="text-[11px] px-2 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-medium">
                        {o.groupName}: {o.choiceLabel}
                      </span>
                    ))}
                  </div>
                )}

                {addresses && addresses.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--color-ink-secondary)]">Use a saved address</p>
                    <div className="flex flex-wrap gap-2">
                      {addresses.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setDeliveryAddress(a.line)}
                          className="text-left text-xs px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors cursor-pointer max-w-full"
                        >
                          <span className="font-semibold block">{a.label}{a.isDefault ? " · Default" : ""}</span>
                          <span className="text-[var(--color-ink-muted)] line-clamp-1">{a.line}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField id="ord-date" label="Delivery Date" required>
                    <Input id="ord-date" type="date" required min={new Date().toISOString().slice(0, 10)} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
                  </FormField>
                  <FormField id="ord-slot" label="Delivery Time Slot">
                    <Select id="ord-slot" value={deliverySlot} onChange={(e) => setDeliverySlot(e.target.value)}>
                      <option value="">Any time</option>
                      {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </FormField>
                </div>
                {soldOutOnDate && (
                  <p className="text-xs font-semibold text-[var(--color-danger)] inline-flex items-center gap-1.5">
                    <CalendarX className="w-3.5 h-3.5" /> This dish is sold out on {deliveryDate}. Choose another date.
                  </p>
                )}
                <FormField id="ord-addr" label="Delivery Address" required>
                  <Input id="ord-addr" required minLength={5} value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Street address, apt, neighborhood" />
                </FormField>
                <FormField id="ord-msg" label="Special Instructions">
                  <Textarea id="ord-msg" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Optional kitchen notes..." />
                </FormField>

                {/* Offers + points */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField id="ord-offer" label="Offer Code">
                    <Input id="ord-offer" value={offerCode} onChange={(e) => setOfferCode(e.target.value.toUpperCase())} placeholder={vendorOffers[0]?.code || "e.g. SLICE10"} className="font-mono uppercase" />
                  </FormField>
                  {points > 0 && (
                    <FormField id="ord-points" label={`Redeem Slice Points (${points} available)`} hint="100 points = $1, up to 50% of subtotal">
                      <Input
                        id="ord-points"
                        type="number"
                        min={0}
                        step={100}
                        max={maxRedeemable - (maxRedeemable % 100)}
                        value={redeemPoints || ""}
                        onChange={(e) => setRedeemPoints(Math.max(0, Math.min(Number(e.target.value) || 0, maxRedeemable - (maxRedeemable % 100))))}
                        placeholder="0"
                      />
                    </FormField>
                  )}
                </div>

                {/* Gift toggle */}
                <div className="rounded-2xl border border-[var(--color-border)] p-3.5">
                  <button
                    type="button"
                    onClick={() => setGiftOpen((v) => !v)}
                    aria-expanded={giftOpen}
                    className="w-full flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Send as a gift</span>
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform ${giftOpen ? "rotate-90" : ""}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {giftOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-3 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <FormField id="gift-name" label="Recipient name">
                              <Input id="gift-name" value={giftName} onChange={(e) => setGiftName(e.target.value)} placeholder="Who is this for?" />
                            </FormField>
                            <FormField id="gift-phone" label="Recipient phone">
                              <Input id="gift-phone" value={giftPhone} onChange={(e) => setGiftPhone(e.target.value)} placeholder="Phone number" />
                            </FormField>
                          </div>
                          <FormField id="gift-note" label="Gift note">
                            <Input id="gift-note" value={giftNote} onChange={(e) => setGiftNote(e.target.value)} placeholder="Happy birthday! Enjoy the pizza 🎉" />
                          </FormField>
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input type="checkbox" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} className="accent-[var(--color-primary)] w-4 h-4" />
                            Hide prices on the gift receipt
                          </label>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Estimate */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-[var(--color-ink-muted)]">Items subtotal</span><span className="font-mono-tabular">{formatCurrency(itemsSubtotal)}</span></div>
                  {offerDiscount > 0 && (
                    <div className="flex justify-between text-[var(--color-success)]"><span>Offer {matchedOffer?.code}</span><span className="font-mono-tabular">−{formatCurrency(offerDiscount)}</span></div>
                  )}
                  {offerCode.trim() && !matchedOffer && (
                    <p className="text-[var(--color-warning)]">Offer code not valid for this order.</p>
                  )}
                  {pointsDiscount > 0 && (
                    <div className="flex justify-between text-[var(--color-success)]"><span>Slice Points ({redeemable})</span><span className="font-mono-tabular">−{formatCurrency(pointsDiscount)}</span></div>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-[var(--color-border)] font-semibold text-sm">
                    <span>Estimated total (COD)</span>
                    <span className="font-mono-tabular text-[var(--color-primary)]">{formatCurrency(estimatedTotal)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" type="button" onClick={() => setShowOrder(false)}>Cancel</Button>
                  <Button type="submit" loading={submitting} className="flex-1" disabled={soldOutOnDate}>Confirm Pizza Order</Button>
                </div>
                <p className="text-[11px] text-[var(--color-ink-muted)] text-center">
                  Cash on Delivery · Freshly baked to order · Free cancellation while Pending · Earn Slice Points when accepted
                </p>
              </form>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-4 p-6 space-y-4 h-fit">
          <h2 className="font-display text-xl font-bold">Guest Ratings</h2>
          <div className="flex items-end gap-3">
            <span className="font-display text-5xl font-bold leading-none">{item.rating ? item.rating.toFixed(1) : "—"}</span>
            <div className="pb-1">
              <RatingStars value={item.rating || 0} size="md" />
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">{item.ratingCount || 0} verified {item.ratingCount === 1 ? "rating" : "ratings"}</p>
            </div>
          </div>
          <div className="space-y-1.5">
            {reviewBreakdown.map((row) => {
              const pct = reviews.length ? Math.round((row.count / reviews.length) * 100) : 0;
              return (
                <div key={row.star} className="flex items-center gap-2 text-xs">
                  <span className="w-8 inline-flex items-center gap-0.5 text-[var(--color-ink-muted)]">{row.star} <Star className="w-3 h-3 fill-amber-400 text-amber-500" /></span>
                  <div className="flex-1 h-1.5 rounded-full bg-[var(--color-surface-muted)] overflow-hidden">
                    <div className="h-full rounded-full gradient-primary transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-6 text-right tabular-nums text-[var(--color-ink-muted)]">{row.count}</span>
                </div>
              );
            })}
          </div>
          {user?.role === "customer" ? (
            <Button onClick={openReviewForm} className="w-full" variant={myReview ? "outline" : "primary"}>
              {myReview ? <><Pencil className="w-4 h-4" /> Edit Your Review</> : <><MessageSquarePlus className="w-4 h-4" /> Write a Review</>}
            </Button>
          ) : user ? (
            <p className="text-xs text-[var(--color-ink-muted)]">Only customer accounts can leave reviews.</p>
          ) : (
            <Button onClick={() => router.push(`/sign-in?redirect=${encodeURIComponent(`/menu/${item.id}`)}`)} className="w-full" variant="outline">
              Sign in to review
            </Button>
          )}
          {user?.role === "customer" && (
            <p className="text-[11px] text-[var(--color-ink-muted)] text-center inline-flex w-full items-center justify-center gap-1">
              <Coins className="w-3 h-3" /> You have {points} Slice Points
            </p>
          )}
        </Card>

        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-display text-xl font-bold">What Diners Are Saying</h2>
          {reviews.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <MessageSquarePlus className="w-7 h-7 text-[var(--color-primary)] mx-auto" />
              <p className="mt-2 font-semibold">No reviews yet</p>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">Be the first customer to share how this dish tasted.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {reviews.map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.3 }}
                >
                  <Card className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full gradient-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {(r.customerName || "G").slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-semibold flex flex-wrap items-center gap-1.5">
                            {r.customerName || "PizzaHub Guest"}
                            {r.verified && (
                              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--color-success-bg)] text-[var(--color-success)]">Verified order</span>
                            )}
                            {r.customerId === user?.id && (
                              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)]">You</span>
                            )}
                          </p>
                          <p className="text-[11px] text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</p>
                        </div>
                      </div>
                      <RatingStars value={r.rating} size="sm" />
                    </div>
                    {r.comment && <p className="mt-3 text-sm text-[var(--color-ink-secondary)] leading-relaxed">{r.comment}</p>}
                    {r.vendorReply && (
                      <div className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
                        <p className="text-[11px] font-semibold text-[var(--color-primary)] inline-flex items-center gap-1">
                          <Store className="w-3 h-3" /> Response from {item.vendor?.businessName || "the kitchen"}
                          <span className="font-normal text-[var(--color-ink-muted)]">· {formatDate(r.vendorReply.createdAt)}</span>
                        </p>
                        <p className="mt-1 text-xs text-[var(--color-ink-secondary)] leading-relaxed">{r.vendorReply.text}</p>
                      </div>
                    )}
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently viewed */}
      {recent.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--color-primary)]" />
            <h2 className="font-display text-xl font-bold">Recently Viewed</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 -mx-1 px-1">
            {recent.map((r) => (
              <Link
                key={r.id}
                href={`/menu/${r.id}`}
                className="shrink-0 w-44 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden hover:border-[var(--color-primary)] hover:-translate-y-0.5 transition-all"
              >
                <img src={r.image || "/images/hero_artisan_pizza_1796964880318.webp"} alt={r.itemName} className="w-full h-24 object-cover" />
                <div className="p-2.5">
                  <p className="text-xs font-semibold truncate">{r.itemName}</p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">{formatCurrency(r.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related dishes */}
      {related.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">You might also crave</p>
              <h2 className="mt-1 font-display text-2xl font-bold">More from {item.category}</h2>
            </div>
            <Link href={`/browse-menu?category=${encodeURIComponent(item.category)}`} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((r) => <MenuItemCard key={r.id} item={r} />)}
          </div>
        </section>
      )}

      {/* Review Dialog */}
      <Dialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title={myReview ? "Update Your Review" : "Share Your Review"}
        description={item.itemName}
      >
        <form onSubmit={submitReview} className="space-y-5">
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-secondary)] mb-2">Your rating</p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  className="p-1 transition-transform hover:scale-125 cursor-pointer"
                >
                  <Star className={`w-7 h-7 ${star <= reviewRating ? "fill-amber-400 text-amber-500" : "text-[var(--color-border-strong)]"}`} />
                </button>
              ))}
              <span className="ml-2 text-sm font-semibold">{reviewRating}.0</span>
            </div>
          </div>
          <FormField id="rev-comment" label="Your comment" hint="Tell other diners about taste, portion size and crust.">
            <Textarea
              id="rev-comment"
              rows={4}
              maxLength={600}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="The truffle mushroom pizza was earthy, cheesy and perfectly crisp…"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewOpen(false)}>Cancel</Button>
            <Button type="submit" loading={reviewBusy}>
              <CheckCircle2 className="w-4 h-4" /> {myReview ? "Update Review" : "Publish Review"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
