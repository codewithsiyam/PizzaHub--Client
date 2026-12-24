"use client";

import React from "react";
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
} from "lucide-react";
import type { Order } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Button, Dialog, StatusBadge } from "@/components/ui/primitives";
import { useCart } from "@/providers/CartProvider";
import { useToast } from "@/providers/AppProviders";
import { useRouter } from "next/navigation";

function orderLines(order: Order) {
  if (order.items && order.items.length > 0) {
    return order.items.map((line) => ({
      name: line.itemName,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineTotal: line.lineSubtotal,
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
  const lines = order ? orderLines(order) : [];
  const total = order ? order.subtotal ?? lines.reduce((s, l) => s + l.lineTotal, 0) : 0;

  const handleReorder = () => {
    if (!order) return;
    const added = addFromOrder(order);
    if (added === 0) {
      showToast("These dishes are no longer available to reorder.", "error");
      return;
    }
    showToast(`${added} item${added === 1 ? "" : "s"} added to your cart.`, "success");
    onClose();
    router.push("/cart");
  };

  return (
    <Dialog
      open={Boolean(order)}
      onClose={onClose}
      title="Order Status Timeline"
      description={order ? `Order ID: ${order.id}` : undefined}
      size="lg"
    >
      {order && (
        <div className="space-y-5">
          <div className="print-receipt space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-bold tracking-tight">PizzaHub Receipt</p>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Order <span className="font-mono-tabular">{order.id}</span>
                </p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-[var(--color-border)] py-3.5">
              <p className="flex items-center gap-1.5 font-mono-tabular">
                <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Delivery: {order.deliveryDate}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" /> {order.deliveryAddress}
              </p>
              <p className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Kitchen:{" "}
                {order.vendor?.businessName || order.vendor?.name || "Partner Kitchen"}
              </p>
              <p className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Cash on Delivery ·{" "}
                {order.paymentStatus === "collected" ? "Collected" : "Pay on delivery"}
              </p>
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
                        <p className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">
                          {formatCurrency(line.unitPrice)} each
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center font-mono-tabular">{line.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                        {formatCurrency(line.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[var(--color-surface-subtle)]">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-sm font-semibold">
                      Total (COD)
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-base font-bold text-[var(--color-primary)]">
                      {formatCurrency(total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {order.message && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3 text-xs">
                <MessageSquare className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--color-ink)]">Special instructions</p>
                  <p className="text-[var(--color-ink-muted)] mt-0.5">{order.message}</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
              Status Timeline
            </h3>
            <ol className="space-y-3 border-l-2 border-[var(--color-border)] ml-2 pl-4">
              {(order.statusHistory || []).map((entry, idx) => {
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

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--color-border)] print:hidden">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </Button>
            <Button variant="outline" size="sm" onClick={handleReorder}>
              <RotateCcw className="w-3.5 h-3.5" /> Reorder
            </Button>
            <Button size="sm" onClick={onClose}>
              <ShoppingBag className="w-3.5 h-3.5" /> Done
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
