"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2, Truck, ArrowLeft } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import type { AppUser } from "@/types";
import { Button, Card, EmptyState, FormField, Input, Textarea } from "@/components/ui/primitives";

export default function CartPage() {
  const { items, totalQuantity, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const router = useRouter();
  const { showToast } = useToast();

  const [deliveryDate, setDeliveryDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const vendorCount = new Set(items.map((i) => i.vendorId)).size;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/sign-in?redirect=/cart");
      return;
    }
    if (user.role !== "customer") {
      showToast("Only Customer accounts can place pizza orders.", "error");
      return;
    }
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    try {
      await apiFetch("/api/orders/cart", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({
          items: items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })),
          deliveryDate,
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
        }),
      });
      clearCart();
      showToast("Cash on Delivery order placed! Track it in My Orders.", "success");
      router.push("/dashboard/customer");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not place order.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 space-y-6">
        <EmptyState
          title="Your Pizza Cart is Empty"
          description="Browse our approved artisan pizzas, sides, and drinks to add items to your Cash on Delivery order."
          action={
            <Link
              href="/browse-menu"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[var(--color-primary)] text-white text-sm font-semibold"
            >
              Browse Pizza Menu
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/browse-menu"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
          <h1 className="font-display text-3xl font-bold">Order Cart ({totalQuantity})</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          {vendorCount > 1 && (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3.5 text-xs text-[var(--color-ink-secondary)]">
              Your cart includes items from <strong>{vendorCount} kitchens</strong>. Separate kitchen orders will be created automatically so each kitchen can confirm their own dishes.
            </div>
          )}

          {items.map((item) => (
            <Card key={item.itemId} className="p-4 flex flex-wrap sm:flex-nowrap items-center gap-4">
              <img
                src={item.image}
                alt={item.itemName}
                className="w-20 h-16 rounded-xl object-cover border border-[var(--color-border)] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{item.itemName}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">{item.vendorName}</p>
                <p className="text-xs font-mono-tabular text-[var(--color-ink-muted)] mt-0.5">
                  {formatCurrency(item.unitPrice)} each
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Decrease ${item.itemName}`}
                  disabled={item.quantity <= 1}
                  onClick={() => updateQuantity(item.itemId, item.quantity - 1)}
                  className="w-8 h-8 rounded-lg border border-[var(--color-border)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center font-mono-tabular text-sm font-bold">{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Increase ${item.itemName}`}
                  disabled={item.quantity >= 20}
                  onClick={() => updateQuantity(item.itemId, item.quantity + 1)}
                  className="w-8 h-8 rounded-lg border border-[var(--color-border)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-right min-w-[72px]">
                <p className="font-mono-tabular font-bold">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${item.itemName}`}
                onClick={() => removeItem(item.itemId)}
                className="p-2 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>

        <Card className="lg:col-span-5 p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold">Order Summary</h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Review delivery details and confirm your Cash on Delivery order.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Items ({totalQuantity})</span>
              <span className="font-mono-tabular">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-[var(--color-border)]">
              <span className="font-semibold">Total (Cash on Delivery)</span>
              <span className="font-mono-tabular text-lg font-bold text-[var(--color-primary)]">
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] p-3.5 flex items-start gap-2.5 text-xs">
            <Truck className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[var(--color-ink)]">Payment Method: Cash on Delivery (COD)</p>
              <p className="text-[var(--color-ink-muted)] mt-0.5">
                Pay in cash when your order arrives. No online card payment is required.
              </p>
            </div>
          </div>

          <form onSubmit={handleCheckout} className="space-y-4">
            <FormField id="cart-date" label="Delivery Date" required>
              <Input
                id="cart-date"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
              />
            </FormField>
            <FormField id="cart-addr" label="Delivery Address" required>
              <Input
                id="cart-addr"
                required
                minLength={5}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street address, apt, neighborhood"
              />
            </FormField>
            <FormField id="cart-msg" label="Special Instructions">
              <Textarea
                id="cart-msg"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Optional kitchen or delivery notes..."
              />
            </FormField>
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              {user ? "Place Order (Cash on Delivery)" : "Sign In to Place Order"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
