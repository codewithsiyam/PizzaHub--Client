"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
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
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/format";
import { useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import type { AppUser, MenuItem, MenuItemReview } from "@/types";
import {
  Button,
  Card,
  Dialog,
  ErrorState,
  FormField,
  Input,
  RatingStars,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { FavoriteButton } from "@/components/menu/FavoriteButton";
import { MenuItemCard } from "@/components/menu/MenuItemCard";

export default function ItemDetailsPage() {
  const params = useParams<{ id: string }>();
  const itemId = params?.id || "";
  const { data: session, isPending } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const router = useRouter();
  const { showToast } = useToast();
  const { addItem } = useCart();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [related, setRelated] = useState<MenuItem[]>([]);

  // Order form
  const [showOrder, setShowOrder] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [deliveryDate, setDeliveryDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [addresses, setAddresses] = useState<AppUser["addresses"]>([]);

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
      .then((res) => setAddresses(res.user.addresses || []))
      .catch(() => {});
  }, [user]);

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
  const canOrder = user?.role === "customer" && !isOwn && item.status === "approved";

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canOrder || submitting) return;
    setSubmitting(true);
    try {
      await apiFetch("/api/orders", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({
          itemId: item.id,
          quantity,
          deliveryDate,
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
        }),
      });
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

  const reviews = item.reviews || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")}>
          <ArrowLeft className="w-4 h-4" /> Back to Menu
        </Button>
        <Button variant="ghost" size="sm" onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}>
          <span className="text-[var(--color-primary)] font-semibold">Ask AI Concierge</span>
        </Button>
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
                <span className="font-mono-tabular text-3xl font-bold text-[var(--color-primary)]">{formatCurrency(item.price)}</span>
                {item.vendor?.id && (
                  <Link
                    href={`/kitchens/${item.vendor.id}`}
                    className="text-right text-xs group max-w-[55%]"
                  >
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

            {!canOrder ? (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 text-sm text-[var(--color-ink-muted)]">
                {user?.role !== "customer"
                  ? "Only Customer accounts may submit pizza orders. You can still save this dish to your favorites."
                  : "This item is not currently orderable."}
              </div>
            ) : !showOrder ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    addItem(item, quantity);
                    showToast(`${item.itemName} × ${quantity} added to your Cash on Delivery cart.`, "success");
                  }}
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Cart
                </Button>
                <Button size="lg" className="flex-1" onClick={() => setShowOrder(true)}>
                  Order This Dish <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">Quantity</p>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{formatCurrency(item.price)} each (max 20)</p>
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
                    <p className="text-xs text-[var(--color-ink-muted)]">Subtotal</p>
                    <p className="font-mono-tabular text-lg font-bold text-[var(--color-primary)]">{formatCurrency(item.price * quantity)}</p>
                  </div>
                </div>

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

                <FormField id="ord-date" label="Delivery Date" required>
                  <Input id="ord-date" type="date" required min={new Date().toISOString().slice(0, 10)} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
                </FormField>
                <FormField id="ord-addr" label="Delivery Address" required>
                  <Input id="ord-addr" required minLength={5} value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Street address, apt, neighborhood" />
                </FormField>
                <FormField id="ord-msg" label="Special Instructions">
                  <Textarea id="ord-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Optional kitchen notes..." />
                </FormField>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowOrder(false)}>Cancel</Button>
                  <Button type="submit" loading={submitting} className="flex-1">Confirm Pizza Order</Button>
                </div>
                <p className="text-[11px] text-[var(--color-ink-muted)] text-center">
                  Cash on Delivery · Freshly baked to order · Free cancellation while Pending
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
                          <p className="text-sm font-semibold flex items-center gap-1.5">
                            {r.customerName || "PizzaHub Guest"}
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
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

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
