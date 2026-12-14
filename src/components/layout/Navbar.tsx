"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Moon, ChevronDown, LayoutDashboard, Settings, LogOut, Menu, X, ShoppingBag } from "lucide-react";
import { useSession, signOut } from "@/lib/auth/auth-client";
import { useTheme, useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import { Button } from "@/components/ui/primitives";
import type { AppUser } from "@/types";
import { cn } from "@/lib/cn";

export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M16 3L29 26.5C24.8 28.8 20.5 29.5 16 29.5C11.5 29.5 7.2 28.8 3 26.5L16 3Z" fill="#C83222" />
        <path d="M3 26.5C7.2 28.8 11.5 29.5 16 29.5C20.5 29.5 24.8 28.8 29 26.5L27.2 23.2C23.6 25.1 19.9 25.7 16 25.7C12.1 25.7 8.4 25.1 4.8 23.2L3 26.5Z" fill="#D97706" />
        <circle cx="16" cy="14" r="2.2" fill="#FAF7F2" />
        <circle cx="12.5" cy="20" r="2" fill="#FAF7F2" />
        <circle cx="20" cy="20.5" r="2.1" fill="#FAF7F2" />
      </svg>
      <span className={cn("font-display text-xl font-bold tracking-tight", inverted ? "text-white" : "text-[var(--color-ink)]")}>
        PizzaHub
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
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
      "text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap",
      active
        ? "text-[var(--color-primary)] border-[var(--color-primary)]"
        : "text-[var(--color-ink-secondary)] border-transparent hover:text-[var(--color-ink)]"
    );

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/">
          <BrandMark />
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          <Link href="/" className={linkClass(pathname === "/")}>Home</Link>
          <Link href="/browse-menu" className={linkClass(pathname.startsWith("/browse-menu") || pathname.startsWith("/menu/"))}>
            Browse Menu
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

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/cart"
            aria-label="Order cart"
            className="relative h-10 w-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center hover:border-[var(--color-primary)] transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            {totalQuantity > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold flex items-center justify-center">
                {totalQuantity}
              </span>
            )}
          </Link>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="h-10 flex items-center gap-2 pl-2 pr-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer"
              >
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="w-7 h-7 rounded-full object-cover border border-[var(--color-border)]"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-white text-xs font-semibold flex items-center justify-center">
                    {(user.name || "U").slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="text-sm font-medium max-w-[130px] truncate">{user.name}</span>
                <ChevronDown className="w-4 h-4 text-[var(--color-ink-muted)]" />
              </button>
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl py-1.5 z-50">
                  <Link href={dashboardPath} onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-3.5 py-2 text-sm hover:bg-[var(--color-surface-subtle)]">
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  <Link href="/profile-settings" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-3.5 py-2 text-sm hover:bg-[var(--color-surface-subtle)]">
                    <Settings className="w-4 h-4" /> Profile Settings
                  </Link>
                  <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2 px-3.5 py-2 text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] text-left cursor-pointer">
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button onClick={() => router.push("/browse-menu")}>Explore Menu</Button>
          )}
        </div>

        <div className="flex md:hidden items-center gap-1.5">
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 space-y-2">
          <Link href="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium">Home</Link>
          <Link href="/browse-menu" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium">Browse Menu</Link>
          {user ? (
            <>
              <Link href={dashboardPath} onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium">{roleLabel}</Link>
              <Link href="/profile-settings" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium">Profile Settings</Link>
              <Button variant="danger" className="w-full" onClick={handleLogout}>Logout</Button>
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
