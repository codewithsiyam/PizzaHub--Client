"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { MenuItem, Order } from "@/types";
import { playSound } from "@/lib/sound";

export interface CartOption {
  groupId: string;
  groupName: string;
  choiceId: string;
  choiceLabel: string;
  priceDelta: number;
}

export interface CartItem {
  /** Unique line id — equals itemId when no options are selected. */
  lineId: string;
  itemId: string;
  vendorId: string;
  vendorName: string;
  itemName: string;
  image: string;
  unitPrice: number;
  quantity: number;
  selectedOptions?: CartOption[];
}

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  addItem: (item: MenuItem, quantity?: number, selectedOptions?: CartOption[]) => void;
  addFromOrder: (order: Order) => number;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "pizzahub_cart_v1";

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function makeLineId(itemId: string, optionChoiceIds: string[]): string {
  if (!optionChoiceIds.length) return itemId;
  return `${itemId}::${[...optionChoiceIds].sort().join(",")}`;
}

function normalizeStored(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is CartItem => Boolean(x) && typeof x === "object" && typeof (x as CartItem).itemId === "string")
    .map((x) => ({
      ...x,
      lineId: x.lineId || x.itemId,
      unitPrice: Number(x.unitPrice) || 0,
      quantity: Math.max(1, Math.min(20, Math.floor(Number(x.quantity) || 1))),
    }));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setItems(normalizeStored(JSON.parse(raw)));
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const persist = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const addItem = useCallback((item: MenuItem, quantity = 1, selectedOptions: CartOption[] = []) => {
    const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
    const opts = [...selectedOptions].sort((a, b) => a.choiceId.localeCompare(b.choiceId));
    const choiceIds = opts.map((o) => o.choiceId);
    const lineId = makeLineId(item.id, choiceIds);
    const delta = opts.reduce((sum, o) => sum + (Number(o.priceDelta) || 0), 0);
    const basePrice = Number(item.price);
    setItems((prev) => {
      const existing = prev.find((i) => i.lineId === lineId);
      const next = existing
        ? prev.map((i) =>
            i.lineId === lineId ? { ...i, quantity: Math.min(20, i.quantity + qty) } : i
          )
        : [
            ...prev,
            {
              lineId,
              itemId: item.id,
              vendorId: item.vendorId,
              vendorName: item.vendor?.businessName || item.vendor?.name || "Partner Kitchen",
              itemName: item.itemName,
              image: item.images[0] || "",
              unitPrice: Number(Math.max(0.01, basePrice + delta).toFixed(2)),
              quantity: qty,
              ...(opts.length
                ? {
                    selectedOptions: opts.map((o) => ({
                      groupId: o.groupId,
                      groupName: o.groupName,
                      choiceId: o.choiceId,
                      choiceLabel: o.choiceLabel,
                      priceDelta: Number(o.priceDelta) || 0,
                    })),
                  }
                : {}),
            } as CartItem,
          ];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    playSound("pop");
  }, []);

  const addFromOrder = useCallback((order: Order) => {
    const lines =
      order.items && order.items.length > 0
        ? order.items.map((line) => ({
            itemId: line.itemId,
            quantity: Math.max(1, Math.min(20, line.quantity || 1)),
            itemName: line.itemName,
            unitPrice: Number(line.unitPrice || (line.quantity ? line.lineSubtotal / line.quantity : 0)),
            image: line.image || order.item?.images?.[0] || "",
            selectedOptions: line.selectedOptions,
          }))
        : [
            {
              itemId: order.itemId || order.item?.id || "",
              quantity: Math.max(1, Math.min(20, order.quantity || 1)),
              itemName: order.item?.itemName || "Menu Item",
              unitPrice: Number(order.unitPrice ?? order.item?.price ?? order.subtotal ?? 0),
              image: order.item?.images?.[0] || "",
              selectedOptions: undefined,
            },
          ];
    const usable = lines.filter((l) => l.itemId);
    if (usable.length === 0) return 0;
    setItems((prev) => {
      let next = [...prev];
      for (const line of usable) {
        const existing = next.find((i) => i.lineId === line.itemId);
        if (existing) {
          next = next.map((i) =>
            i.lineId === line.itemId
              ? { ...i, quantity: Math.min(20, i.quantity + line.quantity) }
              : i
          );
        } else {
          next.push({
            lineId: line.itemId,
            itemId: line.itemId,
            vendorId: order.vendorId,
            vendorName: order.vendor?.businessName || order.vendor?.name || "Partner Kitchen",
            itemName: line.itemName,
            image: line.image,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            ...(line.selectedOptions?.length
              ? {
                  selectedOptions: line.selectedOptions.map((o) => ({
                    groupId: o.groupName,
                    groupName: o.groupName,
                    choiceId: o.choiceLabel,
                    choiceLabel: o.choiceLabel,
                    priceDelta: o.priceDelta,
                  })),
                }
              : {}),
          });
        }
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    return usable.reduce((sum, l) => sum + l.quantity, 0);
  }, []);

  const updateQuantity = useCallback(
    (lineId: string, quantity: number) => {
      const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
      persist(items.map((i) => (i.lineId === lineId ? { ...i, quantity: qty } : i)));
    },
    [items, persist]
  );

  const removeItem = useCallback(
    (lineId: string) => {
      persist(items.filter((i) => i.lineId !== lineId));
    },
    [items, persist]
  );

  const clearCart = useCallback(() => {
    persist([]);
  }, [persist]);

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));

  return (
    <CartContext.Provider
      value={{ items, totalQuantity, subtotal, addItem, addFromOrder, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}
