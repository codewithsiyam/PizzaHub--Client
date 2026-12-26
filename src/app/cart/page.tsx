"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Tag,
  Coins,
  Gift,
  Share2,
  Users,
  Check,
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import { fireConfetti } from "@/components/ui/Confetti";
import { playSound } from "@/lib/sound";
import type { AddressEntry, AppUser, MenuItem } from "@/types";
import { Button, Card, EmptyState, FormField, Input, Select, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const STEPS = [
  { n: 1, label: "Cart", icon: ShoppingBag },
  { n: 2, label: "Delivery", icon: MapPin },
  { n: 3, label: "Confirm COD", icon: ShieldCheck },
];

const SLOTS = ["ASAP (next available)", "Lunch 12:00–14:00", "Afternoon 14:00–17:00", "Dinner 18:00–21:00", "Late 21:00–23:00"];

interface GroupLine {
  itemId: string;
  quantity: number;
  choiceIds: string[];
}

function encodeGroup(lines: GroupLine[]): string {
  try {
    const json = JSON.stringify(lines);
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch {
    return "";
  }
}

function decodeGroup(raw: string): GroupLine[] {
  try {
    const padded = raw.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(padded)));
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.itemId === "string")
      .map((x) => ({
        itemId: String(x.itemId),
        quantity: Math.max(1, Math.min(20, Number(x.quantity) || 1)),
        choiceIds: Array.isArray(x.choiceIds) ? x.choiceIds.map(String) : [],
      }));
  } catch {
    return [];
  }
}

export default function CartPage() {
  const { items, totalQuantity, subtotal, addItem, updateQuantity, removeItem, clearCart } = useCart();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const router = useRouter();
  const { showToast } = useToast();

  const [deliveryDate, setDeliveryDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [deliverySlot, setDeliverySlot] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "stripe">("cod");
  const [offerCode, setOfferCode] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftName, setGiftName] = useState("");
  const [giftPhone, setGiftPhone] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [hidePrices, setHidePrices] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addresses, setAddresses] = useState<AddressEntry[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const [groupBusy, setGroupBusy] = useState(false);
  const [groupLinkCopied, setGroupLinkCopied] = useState(false);

  const vendorCount = new Set(items.map((i) => i.vendorId)).size;

  // Load profile (addresses + Slice Points)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch<{ user: AppUser }>("/api/profile", { requireAuth: true })
      .then((res) => {
        if (cancelled) return;
        const list = res.user.addresses || [];
        setAddresses(list);
        setPoints(Number(res.user.loyaltyPoints || 0));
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

  // Import a shared group / Pizza Party cart from ?group=
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const raw = sp.get("group");
    if (!raw) return;
    sp.delete("group");
    const clean = `${window.location.pathname}${sp.toString() ? `?${sp.toString()}` : ""}`;
    window.history.replaceState({}, "", clean);
    const lines = decodeGroup(raw);
    if (lines.length === 0) return;
    setGroupBusy(true);
    const ids = Array.from(new Set(lines.map((l) => l.itemId))).join(",");
    apiFetch<{ items: MenuItem[] }>(`/api/menu?ids=${encodeURIComponent(ids)}&limit=25`)
      .then((res) => {
        const map = new Map(res.items.map((i) => [i.id, i]));
        let added = 0;
        for (const line of lines) {
          const item = map.get(line.itemId);
          if (!item) continue;
          const choiceSet = new Set(line.choiceIds);
          const opts = (item.options || []).flatMap((g) =>
            g.choices
              .filter((c) => choiceSet.has(c.id))
              .map((c) => ({
                groupId: g.id,
                groupName: g.name,
                choiceId: c.id,
                choiceLabel: c.label,
                priceDelta: Number(c.priceDelta) || 0,
              }))
          );
          addItem(item, line.quantity, opts);
          added += line.quantity;
        }
        if (added > 0) showToast(`Added ${added} shared item${added === 1 ? "" : "s"} to your group cart.`, "success");
        else showToast("Shared cart items are no longer available.", "error");
      })
      .catch(() => showToast("Could not load the shared group cart.", "error"))
      .finally(() => setGroupBusy(false));
  }, [addItem, showToast]);

  const maxRedeemable = Math.min(points, Math.floor(subtotal * 50)); // up to 50% of items subtotal, in points
  const usablePoints = Math.min(redeemPoints, maxRedeemable - (maxRedeemable % 100));
  const pointsDiscount = Number((usablePoints * 0.01).toFixed(2));
  const estimatedTotal = Number(Math.max(0, subtotal - pointsDiscount).toFixed(2));

  const copyGroupLink = async () => {
    if (items.length === 0) return;
    const lines: GroupLine[] = items.map((i) => ({
      itemId: i.itemId,
      quantity: i.quantity,
      choiceIds: (i.selectedOptions || []).map((o) => o.choiceId),
    }));
    const url = `${window.location.origin}/cart?group=${encodeGroup(lines)}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "PizzaHub Pizza Party Cart", text: "Join my PizzaHub group cart!", url });
      } else {
        await navigator.clipboard.writeText(url);
        setGroupLinkCopied(true);
        window.setTimeout(() => setGroupLinkCopied(false), 2200);
        showToast("Group cart link copied — share it with friends!", "success");
      }
    } catch {
      // share cancelled
    }
  };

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
      const res = await apiFetch<{ orders: unknown[]; checkoutUrl?: string }>("/api/orders/cart", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({
          items: items.map((i) => ({
            itemId: i.itemId,
            quantity: i.quantity,
            optionChoiceIds: (i.selectedOptions || []).map((o) => o.choiceId),
          })),
          deliveryDate,
          deliverySlot: deliverySlot.trim(),
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
          paymentMethod,
          offerCode: offerCode.trim(),
          redeemPoints: usablePoints,
          gift: {
            recipientName: giftName.trim(),
            recipientPhone: giftPhone.trim(),
            note: giftNote.trim(),
            hidePrices,
          },
        }),
      });
      clearCart();
      if (res.checkoutUrl) {
        showToast("Redirecting to Stripe Checkout...", "info");
        window.location.href = res.checkoutUrl;
        return;
      }
      fireConfetti();
      playSound("success");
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
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={copyGroupLink} disabled={groupBusy}>
            {groupLinkCopied ? <><Check className="w-3.5 h-3.5" /> Link Copied</> : <><Share2 className="w-3.5 h-3.5" /> Share Group Cart</>}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearCart} className="text-[var(--color-danger)]">
            <Trash2 className="w-3.5 h-3.5" /> Clear Cart
          </Button>
        </div>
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
                key={item.lineId}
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
                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.selectedOptions.map((o) => (
                          <span key={o.choiceId} className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-medium">
                            {o.groupName}: {o.choiceLabel}
                            {o.priceDelta ? ` (+${formatCurrency(o.priceDelta)})` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs font-mono-tabular text-[var(--color-ink-muted)] mt-0.5">
                      {formatCurrency(item.unitPrice)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-xl p-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.itemName}`}
                      disabled={item.quantity <= 1}
                      onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center disabled:opacity-40 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono-tabular text-sm font-bold" aria-live="polite">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.itemName}`}
                      disabled={item.quantity >= 20}
                      onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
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
                    onClick={() => removeItem(item.lineId)}
                    className="p-2 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>

          <Card className="p-4 flex items-start gap-3 text-xs text-[var(--color-ink-muted)] border-dashed">
            <Users className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <span>Planning a Pizza Party? <button type="button" onClick={copyGroupLink} className="font-semibold text-[var(--color-primary)] hover:underline cursor-pointer">Share this cart link</button> and friends can load the same dishes into their own cart.</span>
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
            {pointsDiscount > 0 && (
              <div className="flex justify-between text-[var(--color-success)]">
                <span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5" /> Slice Points ({usablePoints})</span>
                <span className="font-mono-tabular">−{formatCurrency(pointsDiscount)}</span>
              </div>
            )}
            {offerCode.trim() && (
              <p className="text-[11px] text-[var(--color-ink-muted)]">Offer code <span className="font-mono font-semibold">{offerCode.trim().toUpperCase()}</span> is applied per kitchen at checkout.</p>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Delivery</span>
              <span className="text-[var(--color-success)] font-semibold">Pay on delivery</span>
            </div>
            <div className="flex justify-between items-center pt-2.5 border-t border-[var(--color-border)]">
              <span className="font-semibold">Estimated Total (COD)</span>
              <span className="font-mono-tabular text-2xl font-bold text-[var(--color-primary)]">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod("cod")}
              className={`rounded-2xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                paymentMethod === "cod"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface)]"
              }`}
            >
              <p className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Cash on Delivery
              </p>
              <p className="text-[var(--color-ink-muted)] mt-0.5">Pay cash at your door</p>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("stripe")}
              className={`rounded-2xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                paymentMethod === "stripe"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface)]"
              }`}
            >
              <p className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Pay Online (Stripe)
              </p>
              <p className="text-[var(--color-ink-muted)] mt-0.5">Card checkout via Stripe</p>
            </button>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <FormField id="cart-slot" label="Time Slot">
                <Select id="cart-slot" value={deliverySlot} onChange={(e) => setDeliverySlot(e.target.value)}>
                  <option value="">Any time</option>
                  {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </FormField>
            </div>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField id="cart-offer" label="Offer Code">
                <div className="relative">
                  <Tag className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="cart-offer"
                    value={offerCode}
                    onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                    placeholder="Vendor promo code"
                    className="pl-10 font-mono uppercase"
                  />
                </div>
              </FormField>
              {points > 0 ? (
                <FormField id="cart-points" label={`Slice Points (${points} available)`}>
                  <div className="relative">
                    <Coins className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="cart-points"
                      type="number"
                      min={0}
                      step={100}
                      max={maxRedeemable - (maxRedeemable % 100)}
                      value={redeemPoints || ""}
                      onChange={(e) =>
                        setRedeemPoints(
                          Math.max(0, Math.min(Number(e.target.value) || 0, maxRedeemable - (maxRedeemable % 100)))
                        )
                      }
                      placeholder="0 (100 pts = $1)"
                      className="pl-10"
                    />
                  </div>
                </FormField>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] p-3 text-[11px] text-[var(--color-ink-muted)] flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[var(--color-primary)] shrink-0" /> Earn Slice Points when your orders are accepted.
                </div>
              )}
            </div>

            {/* Gift */}
            <div className="rounded-2xl border border-[var(--color-border)] p-3.5">
              <button
                type="button"
                onClick={() => setGiftOpen((v) => !v)}
                aria-expanded={giftOpen}
                className="w-full flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Send as a gift</span>
                <span className="text-[11px] text-[var(--color-ink-muted)] font-normal">{giftOpen ? "Hide" : "Add gift details"}</span>
              </button>
              {giftOpen && (
                <div className="pt-3 space-y-3 animate-fade-up">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="cart-gift-name" label="Recipient name">
                      <Input id="cart-gift-name" value={giftName} onChange={(e) => setGiftName(e.target.value)} placeholder="Who is this for?" />
                    </FormField>
                    <FormField id="cart-gift-phone" label="Recipient phone">
                      <Input id="cart-gift-phone" value={giftPhone} onChange={(e) => setGiftPhone(e.target.value)} placeholder="Phone number" />
                    </FormField>
                  </div>
                  <FormField id="cart-gift-note" label="Gift note">
                    <Input id="cart-gift-note" value={giftNote} onChange={(e) => setGiftNote(e.target.value)} placeholder="Happy birthday! Enjoy the pizza 🎉" />
                  </FormField>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} className="accent-[var(--color-primary)] w-4 h-4" />
                    Hide prices on the gift receipt
                  </label>
                </div>
              )}
            </div>

            <Button type="submit" size="lg" loading={submitting} className="w-full">
              {user ? (
                <>Place Order · {formatCurrency(estimatedTotal)} <ArrowRight className="w-4 h-4" /></>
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
