"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Pizza, ShoppingBag, Heart, LayoutDashboard } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { useCart } from "@/providers/CartProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import type { AppUser } from "@/types";
import { cn } from "@/lib/cn";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const { totalQuantity } = useCart();
  const { favorites } = useFavorites();

  const dashboardPath =
    user?.role === "admin"
      ? "/dashboard/admin"
      : user?.role === "vendor"
      ? "/dashboard/vendor"
      : "/dashboard/customer";

  const items = [
    { href: "/", label: "Home", icon: Home, active: pathname === "/" },
    {
      href: "/browse-menu",
      label: "Menu",
      icon: Pizza,
      active: pathname.startsWith("/browse-menu") || pathname.startsWith("/menu/") || pathname.startsWith("/kitchens/"),
    },
    { href: "/cart", label: "Cart", icon: ShoppingBag, active: pathname === "/cart", badge: totalQuantity },
    { href: "/favorites", label: "Saved", icon: Heart, active: pathname.startsWith("/favorites"), badge: favorites.length },
    {
      href: user ? dashboardPath : "/sign-in",
      label: user ? "Account" : "Sign In",
      icon: LayoutDashboard,
      active: pathname.startsWith("/dashboard") || pathname.startsWith("/profile-settings") || pathname === "/sign-in",
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-surface)]/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-18px_rgba(28,25,23,0.4)]"
    >
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors",
                item.active ? "text-[var(--color-primary)]" : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              )}
              aria-current={item.active ? "page" : undefined}
            >
              <span className="relative">
                <Icon className={cn("w-5 h-5", item.active && "scale-110 transition-transform")} />
                {Boolean(item.badge) && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--color-primary)] text-white text-[9px] font-bold flex items-center justify-center animate-pop">
                    {item.badge}
                  </span>
                )}
              </span>
              {item.label}
              {item.active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full gradient-primary" aria-hidden="true" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
