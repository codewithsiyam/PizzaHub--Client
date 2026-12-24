"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  ArrowLeft,
  MapPin,
  Calendar,
  MessageSquare,
  ShieldCheck,
  ChefHat,
  ArrowRight,
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import type { AddressEntry, AppUser } from "@/types";
import { Button, Card, EmptyState, FormField, Input, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const STEPS = [
  { n: 1, label: "Cart", icon: ShoppingBag },
  { n: 2, label: "Delivery", icon: MapPin },
  { n: 3, label: "Confirm COD", icon: ShieldCheck },
];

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
  const [addresses, setAddresses] = useState<AddressEntry[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  const vendorCount = new Set(items.map((i) => i.vendorId)).size;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch<{ user: AppUser }>("/api/profile", { requireAuth: true })
      .then((res) => {
        if (cancelled) return;
        const list = res.user.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setDeliveryAddress((prev) => prev || def.line);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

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
    if (deliveryAddress.trim().length < 5) {
      showToast("Please enter a complete delivery address (at least 5 characters).", "error");
      return;
    }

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
          icon={<ShoppingBag className="w-5 h-5" />}
          title="Your Pizza Cart is Empty"
          description="Browse our approved artisan pizzas, sides, and drinks to add items to your Cash on Delivery order."
          action={
            <Link href="/browse-menu">
              <Button size="lg">
                Browse Pizza Menu <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/browse-menu"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] mb-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            Order Cart <span className="text-[var(--color-primary)]">({totalQuantity})</span>
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] mt-1">
            {vendorCount} {vendorCount === 1 ? "kitchen" : "kitchens"} · Cash on Delivery · No card needed
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={clearCart} className="self-start sm:self-auto text-[var(--color-danger)]">
          <Trash2 className="w-3.5 h-3.5" /> Clear Cart
        </Button>
      </div>

      {/* Steps indicator */}
      <ol className="flex items-center gap-2 sm:gap-3 text-xs overflow-x-auto hide-scrollbar pb-1">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <li key={step.n} className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span className={cn(
                "inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-semibold",
                idx === 0
                  ? "gradient-primary text-white border-transparent shadow-sm"
                  : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)]"
              )}>
                <Icon className="w-3.5 h-3.5" /> {step.n}. {step.label}
              </span>
              {idx < STEPS.length - 1 && <span className="w-6 sm:w-10 h-px bg-[var(--color-border-strong)]" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          {vendorCount > 1 && (
            <div className="rounded-2xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--color-warning)]">
              <ChefHat className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your cart includes items from <strong>{vendorCount} kitchens</strong>. Separate kitchen orders will be created automatically so each kitchen can confirm their own dishes.
              </span>
            </div>
          )}

          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.div
                key={item.itemId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20, height: 0, marginTop: 0 }}
                transition={{ duration: 0.22 }}
              >
                <Card className="p-4 flex flex-wrap sm:flex-nowrap items-center gap-4 hover:border-[var(--color-primary)]/35 transition-colors">
                  <Link href={`/menu/${item.itemId}`} className="shrink-0">
                    <img
                      src={item.image || "/images/hero_artisan_pizza_1796964880318.webp"}
                      alt={item.itemName}
                      className="w-20 h-16 rounded-xl object-cover border border-[var(--color-border)] hover:scale-[1.03] transition-transform"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={`/menu/${item.itemId}`} className="font-semibold truncate block hover:text-[var(--color-primary)] transition-colors">
                      {item.itemName}
                    </Link>
                    <p className="text-xs text-[var(--color-ink-muted)]">{item.vendorName}</p>
                    <p className="text-xs font-mono-tabular text-[var(--color-ink-muted)] mt-0.5">
                      {formatCurrency(item.unitPrice)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-xl p-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.itemName}`}
                      disabled={item.quantity <= 1}
                      onClick={() => updateQuantity(item.itemId, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono-tabular text-sm font-bold" aria-live="polite">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.itemName}`}
                      disabled={item.quantity >= 20}
                      onClick={() => updateQuantity(item.itemId, item.quantity + 1)}
                      className="w-7 h-7 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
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
                    className="p-2 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>

          <Card className="p-4 flex items-center gap-3 text-xs text-[var(--color-ink-muted)] border-dashed">
            <Truck className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
            <span>Hungry for more? <Link href="/browse-menu" className="font-semibold text-[var(--color-primary)] hover:underline">Keep browsing approved dishes</Link> — your cart is saved on this device.</span>
          </Card>
        </div>

        <Card className="lg:col-span-5 p-6 space-y-5 lg:sticky lg:top-24">
          <div>
            <h2 className="font-display text-xl font-bold">Order Summary</h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Review delivery details and confirm your Cash on Delivery order.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Items ({totalQuantity})</span>
              <span className="font-mono-tabular">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Delivery</span>
              <span className="text-[var(--color-success)] font-semibold">Pay on delivery</span>
            </div>
            <div className="flex justify-between items-center pt-2.5 border-t border-[var(--color-border)]">
              <span className="font-semibold">Total (Cash on Delivery)</span>
              <span className="font-mono-tabular text-2xl font-bold text-[var(--color-primary)]">
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] p-3.5 flex items-start gap-2.5 text-xs">
            <span className="w-8 h-8 rounded-xl bg-[var(--color-herb-soft)] text-[var(--color-herb)] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </span>
            <div>
              <p className="font-semibold text-[var(--color-ink)]">Payment Method: Cash on Delivery (COD)</p>
              <p className="text-[var(--color-ink-muted)] mt-0.5">
                Pay in cash when your order arrives. No online card payment is required for pizza orders.
              </p>
            </div>
          </div>

          <form onSubmit={handleCheckout} className="space-y-4">
            {addresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--color-ink-secondary)]">Saved addresses</p>
                <div className="grid grid-cols-1 gap-2">
                  {addresses.map((a) => {
                    const active = selectedAddressId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(a.id);
                          setDeliveryAddress(a.line);
                        }}
                        aria-pressed={active}
                        className={cn(
                          "text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer",
                          active
                            ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-sm"
                            : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/60"
                        )}
                      >
                        <span className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className={cn("w-3.5 h-3.5", active ? "text-[var(--color-primary)]" : "text-[var(--color-ink-muted)]")} />
                            {a.label}
                          </span>
                          {a.isDefault && <span className="text-[10px] uppercase tracking-wide text-[var(--color-primary)]">Default</span>}
                        </span>
                        <span className="block text-[11px] text-[var(--color-ink-muted)] mt-1 line-clamp-2">{a.line}</span>
                      </button>
                    );
                  })}
                </div>
                <Link href="/profile-settings" className="inline-block text-[11px] font-semibold text-[var(--color-primary)] hover:underline">
                  Manage address book
                </Link>
              </div>
            )}

            <FormField id="cart-date" label="Delivery Date" required>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="cart-date"
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="pl-10"
                />
              </div>
            </FormField>
            <FormField id="cart-addr" label="Delivery Address" required>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="cart-addr"
                  required
                  minLength={5}
                  value={deliveryAddress}
                  onChange={(e) => {
                    setDeliveryAddress(e.target.value);
                    setSelectedAddressId(null);
                  }}
                  placeholder="Street address, apt, neighborhood"
                  className="pl-10"
                />
              </div>
            </FormField>
            <FormField id="cart-msg" label="Special Instructions">
              <div className="relative">
                <MessageSquare className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-3 pointer-events-none" />
                <Textarea
                  id="cart-msg"
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Optional kitchen or delivery notes..."
                  className="pl-10"
                />
              </div>
            </FormField>
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              {user ? (
                <>Place Order · {formatCurrency(subtotal)} <ArrowRight className="w-4 h-4" /></>
              ) : (
                "Sign In to Place Order"
              )}
            </Button>
            <p className="text-[11px] text-[var(--color-ink-muted)] text-center leading-relaxed">
              Cash on Delivery only · Order requests are sent to each kitchen for acceptance · Free cancellation while Pending
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
