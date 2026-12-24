"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  MapPin,
  Printer,
  MessageSquare,
  Package,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Send,
  Flame,
  Truck,
  Gift,
  Coins,
  Tag,
  ChefHat,
} from "lucide-react";
import type { Order, OrderMessage, PrepStage } from "@/types";
import { PREP_STAGES, PREP_STAGE_LABELS } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useSession } from "@/lib/auth/auth-client";
import { Button, Dialog, StatusBadge } from "@/components/ui/primitives";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import { useRouter } from "next/navigation";

const STAGE_ICONS: Record<PrepStage, React.ComponentType<{ className?: string }>> = {
  queued: Clock,
  baking: Flame,
  packed: Package,
  out_for_delivery: Truck,
};

function orderLines(order: Order) {
  if (order.items && order.items.length > 0) {
    return order.items.map((line) => ({
      name: line.itemName,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineTotal: line.lineSubtotal,
      options: line.selectedOptions || [],
    }));
  }
  const qty = order.quantity ?? 1;
  const unit = order.unitPrice ?? order.item?.price ?? 0;
  return [
    {
      name: order.item?.itemName || "Menu Item",
      quantity: qty,
      unitPrice: unit,
      lineTotal: order.subtotal ?? unit * qty,
      options: [],
    },
  ];
}

export function OrderTimelineModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  const { addFromOrder } = useCart();
  const { showToast } = useToast();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as unknown as { id?: string; role?: string } | undefined;
  const isVendor = user?.role === "vendor";
  const isAdmin = user?.role === "admin";

  const [live, setLive] = useState<Order | null>(order);
  const [chatText, setChatText] = useState("");
  const [sending, setSending] = useState(false);
  const [stageBusy, setStageBusy] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLive(order);
  }, [order]);

  // Poll order details while the modal is open for live status / chat
  useEffect(() => {
    if (!order?.id) return;
    let cancelled = false;
    const refresh = () => {
      apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(order.id)}`, { requireAuth: true })
        .then((res) => {
          if (!cancelled) setLive(res.order);
        })
        .catch(() => {});
    };
    refresh();
    const id = window.setInterval(refresh, 6000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [order?.id]);

  const active = live || order;
  const lines = active ? orderLines(active) : [];
  const total = active ? active.subtotal ?? lines.reduce((s, l) => s + l.lineTotal, 0) : 0;
  const messages = useMemo(() => active?.messages || [], [active]);

  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages.length]);

  const handleReorder = () => {
    if (!active) return;
    const added = addFromOrder(active);
    if (added === 0) {
      showToast("These dishes are no longer available to reorder.", "error");
      return;
    }
    showToast(`${added} item${added === 1 ? "" : "s"} added to your cart.`, "success");
    onClose();
    router.push("/cart");
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || sending || !chatText.trim()) return;
    setSending(true);
    try {
      const res = await apiFetch<{ message: OrderMessage }>(
        `/api/orders/${encodeURIComponent(active.id)}/messages`,
        { method: "POST", requireAuth: true, body: JSON.stringify({ text: chatText.trim() }) }
      );
      setLive((prev) => (prev ? { ...prev, messages: [...(prev.messages || []), res.message] } : prev));
      setChatText("");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not send message.", "error");
    } finally {
      setSending(false);
    }
  };

  const setStage = async (stage: PrepStage) => {
    if (!active || stageBusy) return;
    setStageBusy(true);
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(active.id)}/prep-stage`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ stage }),
      });
      setLive(res.order);
      showToast(`Order marked: ${PREP_STAGE_LABELS[stage]}.`, "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update prep stage.", "error");
    } finally {
      setStageBusy(false);
    }
  };

  const stageIdx = active?.prepStage ? PREP_STAGES.indexOf(active.prepStage) : -1;

  return (
    <Dialog
      open={Boolean(order)}
      onClose={onClose}
      title="Order Status Timeline"
      description={order ? `Order ID: ${order.id}` : undefined}
      size="lg"
    >
      {active && (
        <div className="space-y-5">
          <div className="print-receipt space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-bold tracking-tight">
                  {isVendor ? "PizzaHub Kitchen Ticket" : "PizzaHub Receipt"}
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Order <span className="font-mono-tabular">{active.id}</span>
                </p>
              </div>
              <StatusBadge status={active.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-[var(--color-border)] py-3.5">
              <p className="flex items-center gap-1.5 font-mono-tabular">
                <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Delivery: {active.deliveryDate}
                {active.deliverySlot ? ` · ${active.deliverySlot}` : ""}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" /> {active.deliveryAddress}
              </p>
              <p className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Kitchen:{" "}
                {active.vendor?.businessName || active.vendor?.name || "Partner Kitchen"}
              </p>
              <p className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Cash on Delivery ·{" "}
                {active.paymentStatus === "collected" ? "Collected" : "Pay on delivery"}
              </p>
              {active.customer && (
                <p className="flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Customer: {active.customer.name}
                  {active.customer.email ? ` · ${active.customer.email}` : ""}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--color-border)] overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-surface-subtle)] text-[11px] uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Item</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Qty</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {lines.map((line, idx) => (
                    <tr key={`${line.name}_${idx}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--color-ink)]">{line.name}</p>
                        {line.options.length > 0 && (
                          <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                            {line.options.map((o) => `${o.groupName}: ${o.choiceLabel}`).join(" · ")}
                          </p>
                        )}
                        {!active.gift?.hidePrices && (
                          <p className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">
                            {formatCurrency(line.unitPrice)} each
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-mono-tabular">{line.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                        {active.gift?.hidePrices ? "—" : formatCurrency(line.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[var(--color-surface-subtle)]">
                  {typeof active.itemsSubtotal === "number" && (active.offerDiscount || active.pointsDiscount) ? (
                    <>
                      <tr>
                        <td colSpan={2} className="px-4 pt-2.5 text-xs text-[var(--color-ink-muted)]">Items subtotal</td>
                        <td className="px-4 pt-2.5 text-right font-mono-tabular text-xs">{formatCurrency(active.itemsSubtotal)}</td>
                      </tr>
                      {Boolean(active.offerDiscount) && (
                        <tr>
                          <td colSpan={2} className="px-4 text-xs text-[var(--color-ink-muted)]">
                            <span className="inline-flex items-center gap-1"><Tag className="w-3 h-3" /> Offer {active.offerCode}</span>
                          </td>
                          <td className="px-4 text-right font-mono-tabular text-xs text-[var(--color-success)]">−{formatCurrency(active.offerDiscount || 0)}</td>
                        </tr>
                      )}
                      {Boolean(active.pointsDiscount) && (
                        <tr>
                          <td colSpan={2} className="px-4 text-xs text-[var(--color-ink-muted)]">
                            <span className="inline-flex items-center gap-1"><Coins className="w-3 h-3" /> Slice Points ({active.pointsRedeemed})</span>
                          </td>
                          <td className="px-4 text-right font-mono-tabular text-xs text-[var(--color-success)]">−{formatCurrency(active.pointsDiscount || 0)}</td>
                        </tr>
                      )}
                    </>
                  ) : null}
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-sm font-semibold">
                      Total (COD)
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-base font-bold text-[var(--color-primary)]">
                      {active.gift?.hidePrices ? "Gift" : formatCurrency(total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {active.gift && (active.gift.recipientName || active.gift.note || active.gift.recipientPhone) && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)] p-3 text-xs">
                <Gift className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--color-ink)]">Gift order</p>
                  {active.gift.recipientName && <p className="text-[var(--color-ink-secondary)] mt-0.5">To: {active.gift.recipientName}{active.gift.recipientPhone ? ` · ${active.gift.recipientPhone}` : ""}</p>}
                  {active.gift.note && <p className="text-[var(--color-ink-muted)] mt-0.5">“{active.gift.note}”</p>}
                </div>
              </div>
            )}

            {active.message && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3 text-xs">
                <MessageSquare className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--color-ink)]">Special instructions</p>
                  <p className="text-[var(--color-ink-muted)] mt-0.5">{active.message}</p>
                </div>
              </div>
            )}
            {Number(active.pointsEarned || 0) > 0 && (
              <p className="text-[11px] text-[var(--color-ink-muted)] inline-flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-[var(--color-accent)]" /> Customer earned {active.pointsEarned} Slice Points from this order.
              </p>
            )}
          </div>

          {/* Live kitchen prep tracker */}
          {active.status === "accepted" && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3 inline-flex items-center gap-1.5">
                <ChefHat className="w-3.5 h-3.5" /> Live Kitchen Progress
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {PREP_STAGES.map((stage, idx) => {
                  const Icon = STAGE_ICONS[stage];
                  const done = stageIdx >= idx;
                  const current = stageIdx === idx;
                  return (
                    <div key={stage} className="relative flex flex-col items-center text-center gap-1.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                          done
                            ? "gradient-primary text-white border-transparent shadow-sm"
                            : "border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)]"
                        } ${current ? "animate-pulse-soft ring-4 ring-[var(--color-primary-soft)]" : ""}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className={`text-[10px] font-semibold leading-tight ${done ? "text-[var(--color-ink)]" : "text-[var(--color-ink-muted)]"}`}>
                        {PREP_STAGE_LABELS[stage]}
                      </span>
                      {idx < PREP_STAGES.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`hidden sm:block absolute top-[18px] left-[calc(50%+22px)] right-[calc(-50%+22px)] h-0.5 rounded-full ${stageIdx > idx ? "gradient-primary" : "bg-[var(--color-border)]"}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              {isVendor && (
                <div className="flex flex-wrap gap-1.5 mt-3 print:hidden">
                  {PREP_STAGES.map((stage) => (
                    <Button
                      key={stage}
                      size="sm"
                      variant={active.prepStage === stage ? "primary" : "outline"}
                      loading={stageBusy && active.prepStage !== stage ? false : undefined}
                      disabled={stageBusy || active.prepStage === stage}
                      onClick={() => setStage(stage)}
                    >
                      {PREP_STAGE_LABELS[stage]}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
              Status Timeline
            </h3>
            <ol className="space-y-3 border-l-2 border-[var(--color-border)] ml-2 pl-4">
              {(active.statusHistory || []).map((entry, idx) => {
                const Icon =
                  entry.status === "accepted"
                    ? CheckCircle2
                    : entry.status === "rejected" || entry.status === "cancelled"
                    ? XCircle
                    : Clock;
                return (
                  <li key={idx} className="relative">
                    <span className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-[var(--color-surface)] border-2 border-[var(--color-primary)] flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                    </span>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold capitalize inline-flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {entry.status}
                      </span>
                      <span className="font-mono-tabular text-[var(--color-ink-muted)]">
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                      {entry.note || `Updated by ${entry.actorRole}`}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Order Chat */}
          <div className="print:hidden">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3 inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" /> Order Chat
            </h3>
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3 space-y-2 max-h-56 overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)] text-center py-3">
                  {isAdmin
                    ? "No messages between the customer and kitchen yet."
                    : "No messages yet. Ask the kitchen a question or share delivery notes."}
                </p>
              ) : (
                messages.map((m) => {
                  const mine = (isVendor && m.senderRole === "vendor") || (user?.role === "customer" && m.senderRole === "customer");
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                          mine
                            ? "gradient-primary text-white rounded-br-sm"
                            : "bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-ink)] rounded-bl-sm"
                        }`}
                      >
                        <p className={`text-[10px] font-semibold mb-0.5 ${mine ? "text-white/80" : "text-[var(--color-ink-muted)]"}`}>
                          {m.senderName} · {formatDateTime(m.createdAt)}
                        </p>
                        <p className="leading-relaxed break-words">{m.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            {!isAdmin && (
              <form onSubmit={sendMessage} className="mt-2 flex items-center gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  maxLength={500}
                  placeholder={isVendor ? "Reply to the customer…" : "Message the kitchen…"}
                  aria-label="Order chat message"
                  className="flex-1 h-10 px-3.5 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-soft)]"
                />
                <Button type="submit" size="sm" loading={sending} disabled={!chatText.trim()}>
                  <Send className="w-3.5 h-3.5" /> Send
                </Button>
              </form>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--color-border)] print:hidden">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> {isVendor ? "Print Kitchen Ticket" : "Print Receipt"}
            </Button>
            {!isAdmin && (
              <Button variant="outline" size="sm" onClick={handleReorder}>
                <RotateCcw className="w-3.5 h-3.5" /> Reorder
              </Button>
            )}
            <Button size="sm" onClick={onClose}>
              <ShoppingBag className="w-3.5 h-3.5" /> Done
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
