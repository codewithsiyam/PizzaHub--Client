"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  Pizza,
  ShoppingBag,
  Heart,
  LayoutDashboard,
  Settings,
  Sparkles,
  ArrowRight,
  Command,
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { PIZZA_CATEGORIES, type AppUser } from "@/types";
import { Dialog } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

interface Cmd {
  id: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const go = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const dashboardPath =
    user?.role === "admin"
      ? "/dashboard/admin"
      : user?.role === "vendor"
      ? "/dashboard/vendor"
      : "/dashboard/customer";

  const commands = useMemo<Cmd[]>(() => {
    const base: Cmd[] = [
      { id: "home", label: "Home", hint: "Go to storefront", icon: Home, run: () => go("/") },
      { id: "browse", label: "Browse Pizza Menu", hint: "Search all approved dishes", icon: Pizza, run: () => go("/browse-menu") },
      { id: "cart", label: "Order Cart", hint: "Review your Cash on Delivery cart", icon: ShoppingBag, run: () => go("/cart") },
      { id: "favorites", label: "Saved Favorites", hint: "Your wishlist of dishes", icon: Heart, run: () => go("/favorites") },
      {
        id: "ai",
        label: "Ask AI Concierge",
        hint: "Get a personalized dish recommendation",
        icon: Sparkles,
        run: () => {
          setOpen(false);
          window.dispatchEvent(new CustomEvent("pizzahub:open-ai"));
        },
      },
    ];
    if (user) {
      base.push(
        { id: "dashboard", label: "My Dashboard", hint: "Role-based control center", icon: LayoutDashboard, run: () => go(dashboardPath) },
        { id: "profile", label: "Profile Settings", hint: "Profile, addresses & preferences", icon: Settings, run: () => go("/profile-settings") }
      );
    }
    for (const cat of PIZZA_CATEGORIES) {
      base.push({
        id: `cat_${cat}`,
        label: `Category: ${cat}`,
        hint: "Filter menu by category",
        icon: Pizza,
        run: () => go(`/browse-menu?category=${encodeURIComponent(cat)}`),
      });
    }
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, dashboardPath]);

  const q = query.trim().toLowerCase();
  const filtered = commands.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || (c.hint || "").toLowerCase().includes(q)
  );

  const runActive = () => {
    if (q && filtered.length === 0) {
      setOpen(false);
      router.push(`/browse-menu?search=${encodeURIComponent(query.trim())}`);
      return;
    }
    const cmd = filtered[activeIdx];
    if (cmd) cmd.run();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q) {
      setOpen(false);
      router.push(`/browse-menu?search=${encodeURIComponent(query.trim())}`);
    } else {
      runActive();
    }
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Quick Command Palette" description="Jump anywhere, filter by category, or search the menu.">
      <div className="space-y-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (q && filtered.length === 0) {
                  setOpen(false);
                  router.push(`/browse-menu?search=${encodeURIComponent(query.trim())}`);
                } else {
                  runActive();
                }
              }
            }}
            placeholder="Type a page, category, or dish name…"
            className="w-full h-12 pl-10 pr-3 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-soft)]"
          />
        </form>
        <div className="max-h-72 overflow-y-auto -mx-1 px-1 space-y-1">
          {filtered.length === 0 ? (
            <button
              type="button"
              onClick={runActive}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-dashed border-[var(--color-border-strong)] text-sm hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-[var(--color-primary)]" />
                Search menu for <strong>&ldquo;{query.trim()}&rdquo;</strong>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--color-ink-muted)]" />
            </button>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={cmd.run}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm transition-colors cursor-pointer",
                    idx === activeIdx
                      ? "bg-[var(--color-primary)] text-white"
                      : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)]"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate font-medium">{cmd.label}</span>
                  </span>
                  {cmd.hint && (
                    <span
                      className={cn(
                        "text-[11px] truncate hidden sm:block",
                        idx === activeIdx ? "text-white/75" : "text-[var(--color-ink-muted)]"
                      )}
                    >
                      {cmd.hint}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)] text-[11px] text-[var(--color-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-subtle)] font-mono">↑↓</kbd>
            navigate
            <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-subtle)] font-mono">Enter</kbd>
            open
          </span>
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" /> K to toggle
          </span>
        </div>
      </div>
    </Dialog>
  );
}
