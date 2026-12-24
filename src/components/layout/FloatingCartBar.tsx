"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag, ArrowUp, ArrowRight } from "lucide-react";
import { useCart } from "@/providers/CartProvider";
import { formatCurrency } from "@/lib/format";

export function FloatingCartBar() {
  const { totalQuantity, subtotal } = useCart();
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hideCartBar = pathname === "/cart" || pathname.startsWith("/dashboard");

  return (
    <>
      <AnimatePresence>
        {showTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            className="fixed bottom-20 right-5 z-40 w-10 h-10 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur text-[var(--color-ink)] shadow-lg flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!hideCartBar && totalQuantity > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 24, x: "-50%" }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
          >
            <Link
              href="/cart"
              className="group flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl gradient-primary text-white shadow-[var(--shadow-glow)] hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="relative w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                  <span key={totalQuantity} className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[var(--color-primary)] text-[10px] font-bold flex items-center justify-center animate-pop">
                    {totalQuantity}
                  </span>
                </span>
                <div className="text-left">
                  <p className="text-xs font-medium text-white/85">
                    {totalQuantity} {totalQuantity === 1 ? "item" : "items"} in COD Cart
                  </p>
                  <p className="font-mono-tabular text-sm font-bold">{formatCurrency(subtotal)}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                View Cart <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
