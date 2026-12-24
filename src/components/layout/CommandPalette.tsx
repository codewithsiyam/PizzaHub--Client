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
  Scale,
  Volume2,
  VolumeX,
  Wand2,
  Mic,
  Gift,
  Coins,
} from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { PIZZA_CATEGORIES, type AppUser } from "@/types";
import { Dialog } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { isSoundEnabled, setSoundEnabled, playSound } from "@/lib/sound";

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
  const [soundOn, setSoundOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pizzahub:open-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pizzahub:open-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setSoundOn(isSoundEnabled());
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
        id: "compare",
        label: "Compare Dishes",
        hint: "Side-by-side comparison tray",
        icon: Scale,
        run: () => {
          setOpen(false);
          window.dispatchEvent(new CustomEvent("pizzahub:open-compare"));
        },
      },
      {
        id: "quiz",
        label: "Craving Quiz",
        hint: "Answer 3 quick questions for a personalized match",
        icon: Wand2,
        run: () => go("/browse-menu?quiz=1"),
      },
      {
        id: "voice",
        label: "Voice Search",
        hint: "Open menu and tap the microphone",
        icon: Mic,
        run: () => go("/browse-menu?voice=1"),
      },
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
      {
        id: "sound",
        label: soundOn ? "Mute Sound Effects" : "Enable Sound Effects",
        hint: soundOn ? "Currently on" : "Currently muted (default)",
        icon: soundOn ? VolumeX : Volume2,
        run: () => {
          const next = !soundOn;
          setSoundEnabled(next);
          setSoundOn(next);
          if (next) playSound("pop");
        },
      },
    ];
    if (user) {
      base.push(
        { id: "dashboard", label: "My Dashboard", hint: "Role-based control center", icon: LayoutDashboard, run: () => go(dashboardPath) },
        { id: "profile", label: "Profile Settings", hint: "Profile, addresses & preferences", icon: Settings, run: () => go("/profile-settings") }
      );
      if (user.role === "customer") {
        base.push({
          id: "loyalty",
          label: "Slice Points & Rewards",
          hint: "Redeem points at checkout",
          icon: Coins,
          run: () => go("/dashboard/customer"),
        });
      }
      if (user.role === "vendor") {
        base.push({
          id: "storefront-settings",
          label: "Storefront & Offers",
          hint: "Hours, promo codes and story",
          icon: Gift,
          run: () => {
            setOpen(false);
            window.dispatchEvent(new CustomEvent("pizzahub:open-storefront-tab"));
            router.push("/dashboard/vendor?tab=storefront");
          },
        });
      }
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
  }, [user, dashboardPath, soundOn]);

  const q = query.trim().toLowerCase();
  const matched = commands.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || (c.hint || "").toLowerCase().includes(q)
  );
  const displayed = useMemo<Cmd[]>(() => {
    if (!q) return matched;
    return [
      ...matched,
      {
        id: "search_menu",
        label: `Search menu for “${query.trim()}”`,
        hint: "Full menu search",
        icon: Search,
        run: () => go(`/browse-menu?search=${encodeURIComponent(query.trim())}`),
      },
    ];
  }, [matched, q, query]);

  useEffect(() => {
    if (activeIdx >= displayed.length) setActiveIdx(0);
  }, [activeIdx, displayed.length]);

  const runActive = () => {
    const cmd = displayed[activeIdx];
    if (cmd) cmd.run();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runActive();
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Quick Command Palette" description="Jump anywhere, compare dishes, toggle sound, launch the craving quiz, or search the menu.">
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
                setActiveIdx((i) => Math.min(displayed.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                runActive();
              }
            }}
            placeholder="Type a page, action, category, or dish name…"
            aria-label="Command palette search"
            className="w-full h-12 pl-10 pr-3 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-soft)]"
          />
        </form>
        <div className="max-h-80 overflow-y-auto -mx-1 px-1 space-y-1">
          {displayed.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)] text-center py-6">No matching commands. Try searching for a dish.</p>
          ) : (
            displayed.map((cmd, idx) => {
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
            run
          </span>
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" /> K to toggle
          </span>
        </div>
      </div>
    </Dialog>
  );
}
