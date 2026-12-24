"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles, Send, X, Bot, ChefHat, Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/primitives";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const QUICK_PROMPTS = [
  "Something spicy under $15",
  "Best vegetarian pizza for two",
  "A cozy dessert and drink combo",
  "Premium kitchen signature dish",
];

export function AiConcierge() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ciao! I'm your PizzaHub Concierge. Tell me your mood, budget, or dietary craving and I'll recommend a dish from our live approved menu.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("pizzahub:open-ai", onOpen);
    return () => window.removeEventListener("pizzahub:open-ai", onOpen);
  }, []);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      }, 80);
      return () => window.clearTimeout(t);
    }
  }, [messages, busy, open]);

  const ask = useCallback(
    async (raw: string) => {
      const q = raw.trim();
      if (!q || busy) return;
      setMessages((prev) => [...prev, { role: "user", text: q }]);
      setQuery("");
      setBusy(true);
      try {
        const res = await apiFetch<{ advice: string }>("/api/ai/menu-advisor", {
          method: "POST",
          body: JSON.stringify({ query: q }),
        });
        setMessages((prev) => [...prev, { role: "assistant", text: res.advice || "No recommendation available right now." }]);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : "The AI Concierge is taking a short break. Browse the menu while we warm the oven back up!";
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: `${msg}\n\nYou can still explore every approved dish from the Browse Menu page.`,
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open AI Pizza Concierge"
        className="group fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 h-12 pl-3 pr-4 rounded-full gradient-primary text-white text-sm font-semibold shadow-[var(--shadow-glow)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
      >
        <span className="relative w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
          <span className="absolute inset-0 rounded-full bg-white/30 animate-ping opacity-40" />
        </span>
        <span className="hidden sm:inline">Ask Concierge</span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-label="AI Pizza Concierge"
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md flex flex-col bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)] gradient-warm">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl gradient-primary text-white flex items-center justify-center shadow-md">
                    <ChefHat className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold leading-tight">AI Pizza Concierge</h2>
                    <p className="text-[11px] text-[var(--color-ink-muted)]">Grounded in the live approved menu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Concierge"
                  className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {messages.map((m, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {m.role === "assistant" && (
                      <span className="w-7 h-7 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </span>
                    )}
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                        m.role === "user"
                          ? "gradient-primary text-white rounded-br-md"
                          : "bg-[var(--color-surface-subtle)] text-[var(--color-ink)] border border-[var(--color-border)] rounded-bl-md"
                      }`}
                    >
                      {m.text}
                    </div>
                  </motion.div>
                ))}
                {busy && (
                  <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] pl-9">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Concierge is thinking…
                  </div>
                )}
              </div>

              <div className="px-4 pb-4 pt-2 border-t border-[var(--color-border)] space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={busy}
                      onClick={() => ask(p)}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    ask(query);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask about dishes, budget, cravings…"
                    maxLength={500}
                    className="flex-1 h-11 px-3.5 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-soft)]"
                  />
                  <Button type="submit" size="icon" loading={busy} disabled={!query.trim()} aria-label="Send message">
                    {!busy && <Send className="w-4 h-4" />}
                  </Button>
                </form>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
