"use client";

import React from "react";
import { Calendar, MapPin } from "lucide-react";
import type { Order } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Dialog, StatusBadge } from "@/components/ui/primitives";

export function OrderTimelineModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(order)}
      onClose={onClose}
      title="Order Status Timeline"
      description={order ? `Order ID: ${order.id}` : undefined}
    >
      {order && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-base font-semibold">{order.item?.itemName || "Menu Item"}</p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {order.vendor?.businessName || "Partner Kitchen"} · {formatCurrency(order.item?.price)}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-[var(--color-border)] py-3.5">
            <p className="flex items-center gap-1.5 font-mono-tabular">
              <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {order.deliveryDate}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {order.deliveryAddress}
            </p>
          </div>
          <ol className="space-y-3 border-l-2 border-[var(--color-border)] ml-2 pl-4">
            {(order.statusHistory || []).map((entry, idx) => (
              <li key={idx} className="relative">
                <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold capitalize">{entry.status}</span>
                  <span className="font-mono-tabular text-[var(--color-ink-muted)]">
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  {entry.note || `Updated by ${entry.actorRole}`}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Dialog>
  );
}
