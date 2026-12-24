"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sun,
  Moon,
  ChevronDown,
  LayoutDashboard,
  Settings,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  Heart,
  Search,
  Command,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth/auth-client";
import { useTheme, useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import { Button } from "@/components/ui/primitives";
import type { AppUser } from "@/types";
import { cn } from "@/lib/cn";

export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="relative inline-flex items-center justify-center">
        <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="drop-shadow-sm transition-transform duration-500 group-hover:rotate-[14deg]">
          <path d="M16 3L29 26.5C24.8 28.8 20.5 29.5 16 29.5C11.5 29.5 7.2 28.8 3 26.5L16 3Z" fill="#C83222" />
          <path d="M3 26.5C7.2 28.8 11.5 29.5 16 29.5C20.5 29.5 24.8 28.8 29 26.5L27.2 23.2C23.6 25.1 19.9 25.7 16 25.7C12.1 25.7 8.4 25.1 4.8 23.2L3 26.5Z" fill="#D97706" />
          <circle cx="16" cy="14" r="2.2" fill="#FAF7F2" />
          <circle cx="12.5" cy="20" r="2" fill="#FAF7F2" />
          <circle cx="20" cy="20.5" r="2.1" fill="#FAF7F2" />
        </svg>
      </span>
      <span className={cn("font-display text-xl font-bold tracking-tight", inverted ? "text-white" : "text-[var(--color-ink)]")}>
        Pizza<span className="text-[var(--color-primary)]">Hub</span>
      </span>
    </span>
  );
}

export function Navbar() {
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const { totalQuantity } = useCart();
  const { favorites } = useFavorites();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [dropdownOpen]);

  const dashboardPath =
    user?.role === "admin"
      ? "/dashboard/admin"
      : user?.role === "vendor"
      ? "/dashboard/vendor"
      : "/dashboard/customer";

  const roleLabel =
    user?.role === "admin" ? "Admin Console" : user?.role === "vendor" ? "Vendor Studio" : "My Orders";

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await signOut();
    showToast("Signed out successfully.", "success");
    router.push("/");
  };

  const linkClass = (active: boolean) =>
    cn(
      "relative text-sm font-medium py-1.5 transition-colors whitespace-nowrap after:absolute after:left-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-[var(--color-primary)] after:transition-all after:duration-300",
      active
        ? "text-[var(--color-primary)] after:w-full"
        : "text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] after:w-0 hover:after:w-full"
    );

  const openPalette = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-all duration-300",
        scrolled
          ? "border-[var(--color-border)] bg-[var(--color-bg)]/85 backdrop-blur-xl shadow-[0_8px_30px_-18px_rgba(28,25,23,0.35)]"
          : "border-transparent bg-[var(--color-bg)]/70 backdrop-blur-md"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="group" aria-label="PizzaHub Home">
          <BrandMark />
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          <Link href="/" className={linkClass(pathname === "/")}>Home</Link>
          <Link href="/browse-menu" className={linkClass(pathname.startsWith("/browse-menu") || pathname.startsWith("/menu/") || pathname.startsWith("/kitchens/"))}>
            Browse Menu
          </Link>
          <Link href="/favorites" className={linkClass(pathname.startsWith("/favorites"))}>
            Favorites
            {favorites.length > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold">
                {favorites.length}
              </span>
            )}
          </Link>
          {user ? (
            <Link href={dashboardPath} className={linkClass(pathname.startsWith("/dashboard"))}>
              {roleLabel}
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className={linkClass(pathname === "/sign-in")}>Sign In</Link>
              <Link href="/sign-up" className={linkClass(pathname === "/sign-up")}>Sign Up</Link>
            </>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open quick search"
            className="group h-10 pl-3 pr-2 inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-ink-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-ink)] transition-all cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Quick search…</span>
            <kbd className="hidden xl:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-subtle)] font-mono text-[10px]">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </button>

          <Link
            href="/favorites"
            aria-label="Saved favorites"
            className="relative h-10 w-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all hover:-translate-y-0.5"
          >
            <Heart className={cn("w-4 h-4", favorites.length > 0 && "fill-[var(--color-primary)] text-[var(--color-primary)]")} />
            {favorites.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold flex items-center justify-center animate-pop">
                {favorites.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label="Order cart"
            className="relative h-10 w-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all hover:-translate-y-0.5"
          >
            <ShoppingBag className="w-4 h-4" />
            {totalQuantity > 0 && (
              <span key={totalQuantity} className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold flex items-center justify-center animate-pop">
                {totalQuantity}
              </span>
            )}
          </Link>

          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme" className="hover:rotate-12 transition-transform">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
                className="h-10 flex items-center gap-2 pl-1.5 pr-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] transition-colors cursor-pointer"
              >
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="w-7 h-7 rounded-full object-cover border border-[var(--color-border)]"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full gradient-primary text-white text-xs font-semibold flex items-center justify-center">
                    {(user.name || "U").slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="text-sm font-medium max-w-[110px] truncate">{user.name}</span>
                <ChevronDown className={cn("w-4 h-4 text-[var(--color-ink-muted)] transition-transform", dropdownOpen && "rotate-180")} />
              </button>
              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] py-2 z-50 animate-pop origin-top-right"
                >
                  <div className="px-3.5 pb-2.5 mb-1.5 border-b border-[var(--color-border)]">
                    <p className="text-sm font-semibold truncate">{user.businessName || user.name}</p>
                    <p className="text-[11px] text-[var(--color-ink-muted)] truncate">{user.email}</p>
                  </div>
                  <Link href={dashboardPath} className="flex items-center gap-2 px-3.5 py-2 text-sm hover:bg-[var(--color-surface-subtle)]">
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  <Link href="/favorites" className="flex items-center gap-2 px-3.5 py-2 text-sm hover:bg-[var(--color-surface-subtle)]">
                    <Heart className="w-4 h-4" /> Saved Favorites
                  </Link>
                  <Link href="/profile-settings" className="flex items-center gap-2 px-3.5 py-2 text-sm hover:bg-[var(--color-surface-subtle)]">
                    <Settings className="w-4 h-4" /> Profile Settings
                  </Link>
                  <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2 px-3.5 py-2 text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] text-left cursor-pointer">
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button onClick={() => router.push("/browse-menu")} className="ml-1">Explore Menu</Button>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-1.5">
          <Link
            href="/cart"
            aria-label="Order cart"
            className="relative h-10 w-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center"
          >
            <ShoppingBag className="w-4 h-4" />
            {totalQuantity > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold flex items-center justify-center">
                {totalQuantity}
              </span>
            )}
          </Link>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 space-y-1.5 animate-fade-up">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openPalette();
            }}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm text-[var(--color-ink-muted)] mb-2"
          >
            <Search className="w-4 h-4" /> Quick search…
          </button>
          <Link href="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium hover:bg-[var(--color-surface-subtle)]">Home</Link>
          <Link href="/browse-menu" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium hover:bg-[var(--color-surface-subtle)]">Browse Menu</Link>
          <Link href="/favorites" onClick={() => setMobileOpen(false)} className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium hover:bg-[var(--color-surface-subtle)]">
            Favorites {favorites.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold">{favorites.length}</span>}
          </Link>
          {user ? (
            <>
              <Link href={dashboardPath} onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium hover:bg-[var(--color-surface-subtle)]">{roleLabel}</Link>
              <Link href="/profile-settings" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium hover:bg-[var(--color-surface-subtle)]">Profile Settings</Link>
              <Button variant="danger" className="w-full mt-2" onClick={handleLogout}>Logout</Button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button variant="outline" onClick={() => { setMobileOpen(false); router.push("/sign-in"); }}>Sign In</Button>
              <Button onClick={() => { setMobileOpen(false); router.push("/sign-up"); }}>Sign Up</Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
