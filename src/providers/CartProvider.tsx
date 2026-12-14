"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { MenuItem } from "@/types";

export interface CartItem {
  itemId: string;
  vendorId: string;
  vendorName: string;
  itemName: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  addItem: (item: MenuItem, quantity?: number) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "pizzahub_cart_v1";

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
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

  const addItem = useCallback(
    (item: MenuItem, quantity = 1) => {
      const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
      setItems((prev) => {
        const existing = prev.find((i) => i.itemId === item.id);
        const next = existing
          ? prev.map((i) =>
              i.itemId === item.id
                ? { ...i, quantity: Math.min(20, i.quantity + qty) }
                : i
            )
          : [
              ...prev,
              {
                itemId: item.id,
                vendorId: item.vendorId,
                vendorName: item.vendor?.businessName || item.vendor?.name || "Partner Kitchen",
                itemName: item.itemName,
                image: item.images[0] || "",
                unitPrice: Number(item.price),
                quantity: qty,
              },
            ];
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    []
  );

  const updateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
      persist(items.map((i) => (i.itemId === itemId ? { ...i, quantity: qty } : i)));
    },
    [items, persist]
  );

  const removeItem = useCallback(
    (itemId: string) => {
      persist(items.filter((i) => i.itemId !== itemId));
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
      value={{ items, totalQuantity, subtotal, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}
