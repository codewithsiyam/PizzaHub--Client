"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, ShieldAlert, X } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import type { AppUser, UserRole } from "@/types";
import { Button, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

export interface DashboardTabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardShell({
  requiredRole,
  title,
  tabs,
  activeTab,
  onTabChange,
  children,
}: {
  requiredRole: UserRole;
  title: string;
  tabs: DashboardTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isPending, user, pathname, router]);

  if (isPending) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <Skeleton className="h-[460px] rounded-2xl" />
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== requiredRole) {
    const own =
      user.role === "admin"
        ? "/dashboard/admin"
        : user.role === "vendor"
        ? "/dashboard/vendor"
        : "/dashboard/customer";
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-[var(--color-danger)] mx-auto" />
        <h1 className="font-display text-2xl font-bold">Access Restricted</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Your role (<strong>{user.role}</strong>) cannot open the <strong>{requiredRole}</strong> dashboard.
        </p>
        <Button onClick={() => router.replace(own)}>Go to My Dashboard</Button>
      </div>
    );
  }

  const navContent = (
    <div className="p-4 space-y-5">
      <div className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
        <p className="text-sm font-semibold truncate">{user.businessName || user.name}</p>
        <p className="text-xs text-[var(--color-ink-muted)] capitalize">{user.role}</p>
      </div>
      <nav className="space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onTabChange(tab.id);
                setMobileOpen(false);
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer",
                active
                  ? "bg-[var(--color-primary)] text-white"
                  : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)]"
              )}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="w-4 h-4" />
                {tab.label}
              </span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span className="font-mono-tabular text-xs px-1.5 py-0.5 rounded bg-black/15">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      <aside className="hidden lg:block w-68 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)]">
        {navContent}
      </aside>
      <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <span className="font-display text-base font-bold">{title}</span>
        <Button variant="outline" size="sm" onClick={() => setMobileOpen((o) => !o)}>
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />} Sections
        </Button>
      </div>
      {mobileOpen && (
        <div className="lg:hidden border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          {navContent}
        </div>
      )}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</div>
    </div>
  );
}
