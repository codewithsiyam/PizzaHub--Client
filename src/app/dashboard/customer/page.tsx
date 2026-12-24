"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Settings,
  Eye,
  XCircle,
  Heart,
  RotateCcw,
  RefreshCw,
  Clock,
  CheckCircle2,
  ChefHat,
  MapPin,
  TrendingUp,
  Coins,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import type { MenuItem, Order, OrderStatus } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { useCart } from "@/providers/CartProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { OrderTimelineModal } from "@/components/dashboard/OrderTimelineModal";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { Button, Card, ConfirmDialog, EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

interface CustomerOrdersRes {
  orders: Order[];
  loyaltyPoints?: number;
  stats: { totalOrders: number; pendingOrders: number; acceptedOrders: number; rejectedOrders: number; cancelledOrders: number; loyaltyPoints?: number };
}

const STATUS_FILTERS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { addFromOrder, totalQuantity } = useCart();
  const { favorites, hydrated } = useFavorites();
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState<CustomerOrdersRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [favItems, setFavItems] = useState<MenuItem[]>([]);
  const [favLoading, setFavLoading] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await apiFetch<CustomerOrdersRes>("/api/orders/customer", { requireAuth: true });
        if (mounted.current) setData(res);
      } catch (err) {
        if (!silent) showToast(err instanceof ApiError ? err.message : "Failed to load orders.", "error");
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  // Auto-refresh silently while there are pending orders
  const pendingCount = data?.stats.pendingOrders || 0;
  useEffect(() => {
    if (pendingCount <= 0) return;
    const id = window.setInterval(() => load(true), 12000);
    const onFocus = () => load(true);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [pendingCount, load]);

  const loadFavorites = useCallback(async () => {
    if (!hydrated) return;
    if (favorites.length === 0) {
      setFavItems([]);
      return;
    }
    setFavLoading(true);
    try {
      const res = await apiFetch<{ items: MenuItem[] }>(
        `/api/menu?ids=${encodeURIComponent(favorites.slice(0, 60).join(","))}&limit=24&sort=newest`
      );
      if (mounted.current) setFavItems(res.items);
    } catch {
      // ignore
    } finally {
      if (mounted.current) setFavLoading(false);
    }
  }, [favorites, hydrated]);

  useEffect(() => {
    if (activeTab === "favorites") loadFavorites();
  }, [activeTab, loadFavorites]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(cancelTarget.id)}/cancel`, {
        method: "PATCH",
        requireAuth: true,
      });
      showToast("Pending order cancelled.", "success");
      setCancelTarget(null);
      await load(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Cancel failed.", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = (order: Order) => {
    const added = addFromOrder(order);
    if (added === 0) {
      showToast("These dishes are no longer available to reorder.", "error");
      return;
    }
    showToast(`${added} item${added === 1 ? "" : "s"} added to your cart from order ${order.id}.`, "success");
    router.push("/cart");
  };

  const earnedPoints = data?.loyaltyPoints ?? data?.stats.loyaltyPoints ?? 0;
  const s = data?.stats || { totalOrders: 0, pendingOrders: 0, acceptedOrders: 0, rejectedOrders: 0, cancelledOrders: 0 };
  const chartData = [
    { name: "Pending", count: s.pendingOrders },
    { name: "Accepted", count: s.acceptedOrders },
    { name: "Rejected", count: s.rejectedOrders },
    { name: "Cancelled", count: s.cancelledOrders },
  ];

  const filteredOrders = useMemo(() => {
    const list = data?.orders || [];
    if (statusFilter === "all") return list;
    return list.filter((o) => o.status === statusFilter);
  }, [data, statusFilter]);

  const latestOrder = data?.orders?.[0];

  return (
    <DashboardShell
      requiredRole="customer"
      title="Customer Dashboard"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "orders", label: "My Orders", icon: ShoppingBag, badge: s.pendingOrders },
        { id: "favorites", label: "My Favorites", icon: Heart, badge: favorites.length },
        { id: "profile", label: "Profile Settings", icon: Settings },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Overview</h1>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                Track your Cash on Delivery orders and reorder your favourites in one tap.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => load(true)} loading={refreshing}>
                {!refreshing && <RefreshCw className="w-3.5 h-3.5" />} Refresh
              </Button>
              <Button onClick={() => router.push("/browse-menu")}>
                <ShoppingBag className="w-4 h-4" /> Order More Pizza
              </Button>
            </div>
          </div>

          <Card className="p-5 flex items-center justify-between gap-4 border-[var(--color-accent)]/40 bg-gradient-to-r from-[var(--color-accent-soft)] to-transparent">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)] inline-flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" /> Slice Points Wallet
              </p>
              <p className="mt-1 font-mono-tabular text-3xl font-bold">{earnedPoints}</p>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                Worth {formatCurrency(earnedPoints / 100)} off · earn 1 point per $1 on accepted orders
              </p>
            </div>
            <Button size="sm" onClick={() => router.push("/cart")} disabled={totalQuantity === 0}>
              Redeem in Cart
            </Button>
          </Card>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: "Total Orders", val: s.totalOrders, icon: ShoppingBag, tone: "text-[var(--color-info)] bg-[var(--color-info-bg)]" },
              { label: "Pending", val: s.pendingOrders, icon: Clock, tone: "text-[var(--color-warning)] bg-[var(--color-warning-bg)]" },
              { label: "Accepted", val: s.acceptedOrders, icon: CheckCircle2, tone: "text-[var(--color-success)] bg-[var(--color-success-bg)]" },
              { label: "Rejected", val: s.rejectedOrders, icon: XCircle, tone: "text-[var(--color-danger)] bg-[var(--color-danger-bg)]" },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <Card key={c.label} className="p-5 hover:-translate-y-0.5 transition-transform">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[var(--color-ink-muted)]">{c.label}</p>
                    <span className={cn("w-8 h-8 rounded-xl flex items-center justify-center", c.tone)}>
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-mono-tabular text-3xl font-bold">{c.val}</p>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Order Activity</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="name" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                        color: "var(--color-ink)",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="#C83222" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-6 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-semibold">Latest Order</h2>
                {latestOrder && <StatusBadge status={latestOrder.status} />}
              </div>
              {loading ? (
                <Skeleton className="h-40 w-full" />
              ) : latestOrder ? (
                <div className="flex-1 flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={latestOrder.item?.images?.[0] || latestOrder.items?.[0]?.image || "/images/hero_artisan_pizza_1796964880318.webp"}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)]"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {latestOrder.item?.itemName || latestOrder.items?.[0]?.itemName || "Menu Item"}
                        {(latestOrder.quantity ?? 1) > 1 ? ` × ${latestOrder.quantity}` : ""}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)] flex items-center gap-1 mt-0.5">
                        <ChefHat className="w-3 h-3" /> {latestOrder.vendor?.businessName || "Partner Kitchen"}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {latestOrder.deliveryDate}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3 flex items-center justify-between">
                    <span className="text-xs text-[var(--color-ink-muted)]">Order total (COD)</span>
                    <span className="font-mono-tabular font-bold text-[var(--color-primary)]">
                      {formatCurrency(latestOrder.subtotal ?? (latestOrder.unitPrice ?? latestOrder.item?.price ?? 0) * (latestOrder.quantity ?? 1))}
                    </span>
                  </div>
                  <div className="mt-auto flex gap-2 pt-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelectedOrder(latestOrder)}>
                      <Eye className="w-3.5 h-3.5" /> View Timeline
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => handleReorder(latestOrder)}>
                      <RotateCcw className="w-3.5 h-3.5" /> Reorder
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-6">
                  <span className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <p className="text-sm font-semibold">No orders yet</p>
                  <p className="text-xs text-[var(--color-ink-muted)] max-w-xs">
                    Your first hot slice is one tap away. Explore approved local kitchens.
                  </p>
                  <Button size="sm" className="mt-2" onClick={() => router.push("/browse-menu")}>
                    Browse Menu
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">My Orders</h1>
            <Button variant="outline" size="sm" onClick={() => load(true)} loading={refreshing}>
              {!refreshing && <RefreshCw className="w-3.5 h-3.5" />} Refresh
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => {
              const count =
                f.key === "all"
                  ? data?.orders.length || 0
                  : (data?.orders || []).filter((o) => o.status === f.key).length;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                    statusFilter === f.key
                      ? "gradient-primary text-white border-transparent shadow-md"
                      : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                  )}
                >
                  {f.label}
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", statusFilter === f.key ? "bg-white/20" : "bg-[var(--color-surface-muted)]")}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))}
            </div>
          ) : !data?.orders.length ? (
            <EmptyState title="No Orders Yet" description="Browse approved local pizzerias to submit your first order." action={<Button size="sm" onClick={() => router.push("/browse-menu")}>Browse Menu</Button>} />
          ) : filteredOrders.length === 0 ? (
            <EmptyState
              title={`No ${statusFilter} orders`}
              description="Try a different status filter to see your order history."
              action={<Button size="sm" variant="outline" onClick={() => setStatusFilter("all")}>Show All Orders</Button>}
            />
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <Card key={order.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[var(--color-primary)]/40 transition-colors">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={order.item?.images?.[0] || order.items?.[0]?.image || "/images/hero_artisan_pizza_1796964880318.webp"}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)] shrink-0 hidden sm:block"
                    />
                    <div className="space-y-1 min-w-0">
                      <p className="font-semibold">
                        {order.item?.itemName || order.items?.[0]?.itemName || "Menu Item"} × {order.quantity ?? 1} ·{" "}
                        <span className="font-mono-tabular">
                          {formatCurrency(order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1))}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {order.vendor?.businessName} · Delivery {order.deliveryDate} · {order.deliveryAddress}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Payment: Cash on Delivery (COD) · {order.paymentStatus === "collected" ? "Collected" : "Pending Collection"}
                      </p>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                      <Eye className="w-3.5 h-3.5" /> Timeline
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => handleReorder(order)}>
                      <RotateCcw className="w-3.5 h-3.5" /> Reorder
                    </Button>
                    {order.status === "pending" && (
                      <Button variant="danger" size="sm" onClick={() => setCancelTarget(order)}>
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "favorites" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">My Favorites</h1>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                {favorites.length} saved {favorites.length === 1 ? "dish" : "dishes"} ready to add to your cart.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => router.push("/favorites")}>
              <Heart className="w-3.5 h-3.5" /> Open Full Wishlist
            </Button>
          </div>
          {!hydrated || favLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[360px] rounded-2xl" />
              ))}
            </div>
          ) : favorites.length === 0 ? (
            <EmptyState
              icon={<Heart className="w-5 h-5" />}
              title="No favorites yet"
              description="Tap the heart on any dish card to save it here for quick reordering."
              action={<Button size="sm" onClick={() => router.push("/browse-menu")}>Explore Menu</Button>}
            />
          ) : favItems.length === 0 ? (
            <EmptyState
              icon={<Heart className="w-5 h-5" />}
              title="Saved dishes are currently unavailable"
              description="They may be awaiting Admin re-approval. Explore the menu for fresh picks."
              action={<Button size="sm" onClick={() => router.push("/browse-menu")}>Browse Menu</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {favItems.map((item) => (
                <MenuItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && <ProfileSettingsPanel />}
      <OrderTimelineModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        title="Cancel Pending Order?"
        description="Cancel this pending delivery request? This cannot be undone."
        confirmLabel="Cancel Order"
        destructive
        loading={cancelling}
      />
    </DashboardShell>
  );
}
