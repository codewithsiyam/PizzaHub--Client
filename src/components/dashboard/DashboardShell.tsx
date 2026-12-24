"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Menu, ShieldAlert, X, ArrowLeft, Sparkles } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import type { AppUser, UserRole } from "@/types";
import { Button, Skeleton, StatusBadge } from "@/components/ui/primitives";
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

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [activeTab]);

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
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="mx-auto w-14 h-14 rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger)] flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </span>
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
      <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] relative overflow-hidden">
        <div className="absolute -right-6 -top-8 w-24 h-24 rounded-full bg-[var(--color-primary)]/10 blur-xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          {user.image ? (
            <img src={user.image} alt={user.name || "User"} className="w-10 h-10 rounded-xl object-cover border border-[var(--color-border)] shrink-0" />
          ) : (
            <span className="w-10 h-10 rounded-xl gradient-primary text-white text-sm font-bold flex items-center justify-center shrink-0">
              {(user.name || "U").slice(0, 2).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user.businessName || user.name}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <StatusBadge status={user.role} />
              {user.role === "vendor" && <StatusBadge status={user.subscriptionPlan || "free"} />}
            </div>
          </div>
        </div>
      </div>

      <nav className="space-y-1" aria-label={`${title} sections`}>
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
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer",
                active
                  ? "gradient-primary text-white shadow-[0_8px_20px_-10px_rgba(200,50,34,0.7)]"
                  : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
              )}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="w-4 h-4" />
                {tab.label}
              </span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={cn(
                    "font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-md font-bold",
                    active ? "bg-white/20 text-white" : "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-3 border-t border-[var(--color-border)] space-y-1">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("pizzahub:open-ai"))}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" /> Ask AI Concierge
        </button>
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      <aside className="hidden lg:block w-72 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)]/70">
        <div className="sticky top-16">{navContent}</div>
      </aside>

      <div className="lg:hidden sticky top-16 z-30 flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-xl">
        <span className="font-display text-base font-bold">{title}</span>
        <Button variant="outline" size="sm" onClick={() => setMobileOpen(true)} aria-label="Open dashboard sections">
          <Menu className="w-4 h-4" /> Sections
        </Button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-label={`${title} sections`}
              className="lg:hidden fixed top-0 bottom-0 left-0 z-50 w-[82%] max-w-xs bg-[var(--color-surface)] border-r border-[var(--color-border)] shadow-2xl overflow-y-auto"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--color-border)]">
                <span className="font-display text-lg font-bold">{title}</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sections"
                  className="p-2 rounded-xl hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {navContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div key={activeTab} className="animate-fade-up">{children}</div>
      </div>
    </div>
  );
}
