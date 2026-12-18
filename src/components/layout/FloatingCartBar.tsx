"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, ArrowUp, ArrowRight } from "lucide-react";
import { useCart } from "@/providers/CartProvider";
import { formatCurrency } from "@/lib/format";

export function FloatingCartBar() {
  const { totalQuantity, subtotal } = useCart();
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hideCartBar = pathname === "/cart" || pathname.startsWith("/dashboard");

  return (
    <>
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-20 right-5 z-40 w-10 h-10 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-lg flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {!hideCartBar && totalQuantity > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md">
          <Link
            href="/cart"
            className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-[var(--color-primary)] text-white shadow-2xl hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div className="text-left">
                <p className="text-xs font-medium text-white/85">
                  {totalQuantity} {totalQuantity === 1 ? "item" : "items"} in COD Cart
                </p>
                <p className="font-mono-tabular text-sm font-bold">{formatCurrency(subtotal)}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              View Cart <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      )}
    </>
  );
}
