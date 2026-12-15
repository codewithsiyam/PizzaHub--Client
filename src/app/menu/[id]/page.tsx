"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Award, Minus, Plus, ShoppingBag } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import type { AppUser, MenuItem } from "@/types";
import { Button, Card, ErrorState, FormField, Input, Skeleton, Textarea } from "@/components/ui/primitives";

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

  const [showOrder, setShowOrder] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [deliveryDate, setDeliveryDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(`/menu/${itemId}`)}`);
    }
  }, [isPending, user, itemId, router]);

  useEffect(() => {
    if (isPending || !user || !itemId) return;
    setLoading(true);
    apiFetch<{ item: MenuItem }>(`/api/menu/${encodeURIComponent(itemId)}`, { requireAuth: true })
      .then((res) => setItem(res.item))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Item unavailable."))
      .finally(() => setLoading(false));
  }, [isPending, user, itemId]);

  if (isPending || loading) {
    return <div className="max-w-6xl mx-auto px-4 py-10"><Skeleton className="h-[420px] rounded-2xl" /></div>;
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/browse-menu")}>
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </Button>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--color-border)]">
            <img src={item.images[selectedIdx] || item.images[0]} alt={item.itemName} className="w-full h-full object-cover" />
          </div>
          {item.images.length > 1 && (
            <div className="flex gap-2">
              {item.images.map((img, i) => (
                <button key={i} type="button" onClick={() => setSelectedIdx(i)} className={`w-20 h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${i === selectedIdx ? "border-[var(--color-primary)]" : "border-[var(--color-border)]"}`}>
                  <img src={img} alt={`${item.itemName} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <Card className="lg:col-span-6 p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] flex items-center gap-2">
              <span>{item.category}</span> · <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {item.location}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">{item.itemName}</h1>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono-tabular text-2xl font-bold">{formatCurrency(item.price)}</span>
              <div className="text-right text-xs">
                <p className="font-semibold">{item.vendor?.businessName || "Partner Kitchen"}</p>
                {item.vendor?.subscriptionPlan === "premium" && (
                  <p className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                    <Award className="w-3.5 h-3.5" /> Premium Partner
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="text-sm text-[var(--color-ink-secondary)] border-y border-[var(--color-border)] py-4">{item.description}</p>

          {!canOrder ? (
            <p className="text-sm text-[var(--color-ink-muted)]">
              {user?.role !== "customer" ? "Only Customer accounts may submit pizza orders." : "This item is not currently orderable."}
            </p>
          ) : !showOrder ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={() => {
                  addItem(item, 1);
                  showToast(`${item.itemName} added to your Cash on Delivery cart.`, "success");
                }}
              >
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </Button>
              <Button size="lg" className="flex-1" onClick={() => setShowOrder(true)}>
                Order This Dish
              </Button>
            </div>
          ) : (
            <form onSubmit={handleOrder} className="space-y-4">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 flex flex-wrap items-center justify-between gap-4">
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
                    className="w-9 h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-mono-tabular font-bold text-base" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= 20}
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-9 h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-right ml-auto">
                  <p className="text-xs text-[var(--color-ink-muted)]">Subtotal</p>
                  <p className="font-mono-tabular text-lg font-bold text-[var(--color-primary)]">
                    {formatCurrency(item.price * quantity)}
                  </p>
                </div>
              </div>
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
      </div>
    </div>
  );
}
