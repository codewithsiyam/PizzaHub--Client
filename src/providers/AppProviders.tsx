"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { consumePendingOtt, hasPendingOtt } from "@/lib/auth/auth-client";
import { CartProvider } from "./CartProvider";
import { FavoritesProvider } from "./FavoritesProvider";
import { CompareProvider } from "./CompareProvider";
import { FloatingCartBar } from "@/components/layout/FloatingCartBar";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { AiConcierge } from "@/components/layout/AiConcierge";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { InstallPrompt } from "@/components/layout/InstallPrompt";
import { Confetti } from "@/components/ui/Confetti";
import { CompareBar } from "@/components/menu/CompareBar";

type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within AppProviders");
  return ctx;
}

type ToastVariant = "success" | "error" | "info";
interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}
const ToastContext = createContext<{
  showToast: (message: string, variant?: ToastVariant) => void;
} | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within AppProviders");
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const saved = window.localStorage.getItem("pizzahub_theme");
    if (saved === "dark") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
    if (hasPendingOtt()) {
      void consumePendingOtt();
    }
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const applyTheme = useCallback((next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem("pizzahub_theme", next);
    setTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => unknown };
    const doc = document as ViewTransitionDoc;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (doc.startViewTransition && !reduce) {
      doc.startViewTransition(() => applyTheme(next));
    } else {
      applyTheme(next);
    }
  }, [theme, applyTheme]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <ToastContext.Provider value={{ showToast }}>
        <FavoritesProvider>
          <CartProvider>
            <CompareProvider>
              <ScrollProgress />
              {children}
              <FloatingCartBar />
              <CommandPalette />
              <AiConcierge />
              <MobileBottomNav />
              <CompareBar />
              <InstallPrompt />
              <Confetti />
            </CompareProvider>
          </CartProvider>
        </FavoritesProvider>
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        >
          <AnimatePresence initial={false}>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto relative overflow-hidden flex items-start gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 shadow-[var(--shadow-elevated)] text-sm text-[var(--color-ink)]"
              >
                {t.variant === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" />
                )}
                {t.variant === "error" && (
                  <AlertCircle className="w-4 h-4 text-[var(--color-danger)] shrink-0 mt-0.5" />
                )}
                {t.variant === "info" && (
                  <Info className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                )}
                <p className="flex-1 leading-snug">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] p-0.5 cursor-pointer"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-0 h-0.5 animate-progress ${
                    t.variant === "success"
                      ? "bg-[var(--color-success)]"
                      : t.variant === "error"
                      ? "bg-[var(--color-danger)]"
                      : "bg-[var(--color-accent)]"
                  }`}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </ToastContext.Provider>
    </ThemeContext.Provider>
  );
}
