"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Pizza,
  Receipt,
  Check,
  X,
  Trash2,
  Ban,
  Unlock,
  Search,
  RefreshCw,
  Eye,
  AlertCircle,
  CreditCard,
  ShoppingBag,
  TrendingUp,
  ShieldCheck,
  Filter,
  MessageSquare,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { AppUser, MenuItem, Order, Transaction } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrderTimelineModal } from "@/components/dashboard/OrderTimelineModal";
import {
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FormField,
  Input,
  RatingStars,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

interface AdminOverviewRes {
  stats: {
    totalUsers: number;
    totalVendors: number;
    totalCustomers: number;
    totalMenuItems: number;
    pendingMenuItems: number;
    approvedMenuItems?: number;
    totalOrders?: number;
    pendingOrders?: number;
    acceptedOrders?: number;
    totalTransactions: number;
    paidRevenue?: number;
  };
  charts: {
    menuByCategory: { name: string; count: number }[];
    ordersByStatus: { status: string; count: number }[];
    ordersTrend?: { date: string; label: string; orders: number; revenue: number }[];
    usersByRole?: { role: string; count: number }[];
  };
}

interface AdminUser extends AppUser {
  ordersCount?: number;
  createdAt?: string;
}

const PIE_COLORS = ["#C83222", "#D97706", "#15803D", "#1D4ED8"];
const MENU_STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "inactive", label: "Inactive" },
] as const;

const tooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: 12,
  color: "var(--color-ink)",
  fontSize: 12,
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState<AdminOverviewRes | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [userQuery, setUserQuery] = useState("");
  const [userRole, setUserRole] = useState("all");
  const [menuQuery, setMenuQuery] = useState("");
  const [menuStatus, setMenuStatusFilter] = useState<string>("all");
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatus, setOrderStatus] = useState("all");
  const [txQuery, setTxQuery] = useState("");

  // Modals / actions
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<MenuItem | null>(null);
  const [rejectBulkMode, setRejectBulkMode] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [blockTarget, setBlockTarget] = useState<AdminUser | null>(null);
  const [blockBusy, setBlockBusy] = useState(false);
  const [reviewDelete, setReviewDelete] = useState<{ itemId: string; reviewId: string; name: string } | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [ov, u, m, o, t] = await Promise.all([
          apiFetch<AdminOverviewRes>("/api/admin/overview", { requireAuth: true }),
          apiFetch<{ users: AdminUser[] }>("/api/admin/users", { requireAuth: true }),
          apiFetch<{ items: MenuItem[] }>("/api/admin/menu", { requireAuth: true }),
          apiFetch<{ orders: Order[] }>("/api/admin/orders", { requireAuth: true }),
          apiFetch<{ transactions: Transaction[] }>("/api/admin/transactions", { requireAuth: true }),
        ]);
        setOverview(ov);
        setUsers(u.users);
        setItems(m.items);
        setOrders(o.orders);
        setTxs(t.transactions);
      } catch (err) {
        if (!silent) showToast(err instanceof ApiError ? err.message : "Failed to load admin console.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresh detail item when items list changes
  useEffect(() => {
    if (!detailItem) return;
    const fresh = items.find((i) => i.id === detailItem.id);
    if (fresh && fresh !== detailItem) setDetailItem(fresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const toggleBlock = async () => {
    if (!blockTarget) return;
    setBlockBusy(true);
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(blockTarget.id)}/block`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ isBlocked: !blockTarget.isBlocked }),
      });
      showToast(blockTarget.isBlocked ? "User unblocked." : "User blocked.", "success");
      setBlockTarget(null);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update user.", "error");
    } finally {
      setBlockBusy(false);
    }
  };

  const setMenuStatus = async (id: string, status: "approved" | "rejected", note?: string) => {
    setStatusBusyId(id);
    try {
      await apiFetch(`/api/admin/menu/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ status, ...(note?.trim() ? { note: note.trim() } : {}) }),
      });
      showToast(`Item marked ${status}.`, "success");
      setRejectTarget(null);
      setRejectNote("");
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Update failed.", "error");
    } finally {
      setStatusBusyId(null);
    }
  };

  const openRejectSingle = (item: MenuItem) => {
    setRejectBulkMode(false);
    setRejectTarget(item);
    setRejectNote(item.moderationNote || "");
  };

  const openRejectBulk = () => {
    if (selectedIds.length === 0) return;
    setRejectBulkMode(true);
    setRejectTarget({ id: "bulk", itemName: `${selectedIds.length} selected items` } as MenuItem);
    setRejectNote("");
  };

  const submitReject = async () => {
    if (!rejectTarget) return;
    if (rejectBulkMode) {
      setBulkBusy(true);
      try {
        const res = await apiFetch<{ updated: number; skipped: { id: string; reason: string }[] }>(
          "/api/admin/menu/bulk-status",
          {
            method: "PATCH",
            requireAuth: true,
            body: JSON.stringify({ ids: selectedIds, status: "rejected", note: rejectNote.trim() || undefined }),
          }
        );
        showToast(
          `${res.updated} item${res.updated === 1 ? "" : "s"} rejected${res.skipped.length ? ` · ${res.skipped.length} skipped` : ""}.`,
          "success"
        );
        setRejectTarget(null);
        setRejectNote("");
        setSelectedIds([]);
        await loadAll(true);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : "Bulk reject failed.", "error");
      } finally {
        setBulkBusy(false);
      }
      return;
    }
    await setMenuStatus(rejectTarget.id, "rejected", rejectNote);
  };

  const bulkApprove = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await apiFetch<{ updated: number; skipped: { id: string; reason: string }[] }>(
        "/api/admin/menu/bulk-status",
        {
          method: "PATCH",
          requireAuth: true,
          body: JSON.stringify({ ids: selectedIds, status: "approved" }),
        }
      );
      if (res.skipped.length > 0) {
        showToast(
          `${res.updated} approved · ${res.skipped.length} skipped: ${res.skipped[0].reason}`,
          "info"
        );
      } else {
        showToast(`${res.updated} item${res.updated === 1 ? "" : "s"} approved.`, "success");
      }
      setSelectedIds([]);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Bulk approve failed.", "error");
    } finally {
      setBulkBusy(false);
    }
  };

  const deleteItem = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiFetch(`/api/admin/menu/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE", requireAuth: true });
      showToast("Menu item deleted.", "success");
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      if (detailItem?.id === deleteTarget.id) setDetailItem(null);
      setDeleteTarget(null);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Delete failed.", "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  const deleteReview = async () => {
    if (!reviewDelete) return;
    setReviewBusy(true);
    try {
      await apiFetch(
        `/api/admin/menu/${encodeURIComponent(reviewDelete.itemId)}/reviews/${encodeURIComponent(reviewDelete.reviewId)}`,
        { method: "DELETE", requireAuth: true }
      );
      showToast("Review removed and rating recalculated.", "success");
      setReviewDelete(null);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not remove review.", "error");
    } finally {
      setReviewBusy(false);
    }
  };

  const s = overview?.stats;

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (userRole !== "all" && u.role !== userRole) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        (u.businessName || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, userQuery, userRole]);

  const filteredItems = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (menuStatus !== "all" && item.status !== menuStatus) return false;
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.vendor?.businessName || "").toLowerCase().includes(q)
      );
    });
  }, [items, menuQuery, menuStatus]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatus !== "all" && o.status !== orderStatus) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.item?.itemName || "").toLowerCase().includes(q) ||
        (o.customer?.name || "").toLowerCase().includes(q) ||
        (o.customer?.email || "").toLowerCase().includes(q) ||
        (o.vendor?.businessName || "").toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q)
      );
    });
  }, [orders, orderQuery, orderStatus]);

  const filteredTxs = useMemo(() => {
    const q = txQuery.trim().toLowerCase();
    if (!q) return txs;
    return txs.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        (t.vendor?.businessName || t.vendor?.name || "").toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        t.stripeSessionId.toLowerCase().includes(q)
    );
  }, [txs, txQuery]);

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((i) => selectedIds.includes(i.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredItems.some((i) => i.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredItems.map((i) => i.id)])));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pendingReviewCount = items.reduce((sum, i) => sum + (i.reviews?.length || 0), 0);

  return (
    <DashboardShell
      requiredRole="admin"
      title="Admin Console"
      activeTab={activeTab}
      onTabChange={(id) => {
        setActiveTab(id);
        if (id !== "menu") setSelectedIds([]);
      }}
      tabs={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "users", label: "Manage Users", icon: Users },
        { id: "menu", label: "Manage Menu Items", icon: Pizza, badge: s?.pendingMenuItems },
        { id: "orders", label: "All Orders", icon: Receipt, badge: s?.pendingOrders ?? orders.length },
        { id: "transactions", label: "Transactions", icon: CreditCard },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Platform Administration</h1>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                Marketplace health at a glance — users, menu moderation, live orders, and Premium revenue.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => loadAll(true)} loading={refreshing}>
              {!refreshing && <RefreshCw className="w-3.5 h-3.5" />} Refresh
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Total Users", val: s?.totalUsers ?? 0, sub: `${s?.totalVendors ?? 0} vendors · ${s?.totalCustomers ?? 0} customers`, icon: Users, tone: "text-[var(--color-info)] bg-[var(--color-info-bg)]" },
                  { label: "Total Menu Items", val: s?.totalMenuItems ?? 0, sub: `${s?.approvedMenuItems ?? 0} approved · ${s?.pendingMenuItems ?? 0} pending`, icon: Pizza, tone: "text-[var(--color-primary)] bg-[var(--color-primary-soft)]" },
                  { label: "Total Orders", val: s?.totalOrders ?? orders.length, sub: `${s?.pendingOrders ?? 0} pending · ${s?.acceptedOrders ?? 0} accepted`, icon: ShoppingBag, tone: "text-[var(--color-warning)] bg-[var(--color-warning-bg)]" },
                  { label: "Premium Revenue", val: formatCurrency(s?.paidRevenue ?? 0), sub: `${s?.totalTransactions ?? 0} transactions`, icon: TrendingUp, tone: "text-[var(--color-success)] bg-[var(--color-success-bg)]" },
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
                      <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold truncate">{c.val}</p>
                      <p className="text-[11px] text-[var(--color-ink-muted)] mt-1 truncate">{c.sub}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <Card className="xl:col-span-8 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold">Orders Trend</h2>
                      <p className="text-xs text-[var(--color-ink-muted)]">Daily orders and accepted order value · last 7 days</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Strictly read-only orders
                    </span>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview?.charts.ordersTrend?.length ? overview.charts.ordersTrend : [{ label: "—", orders: 0, revenue: 0 }]}>
                        <defs>
                          <linearGradient id="adminOrders" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D97706" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="adminRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#C83222" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#C83222" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="label" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis yAxisId="left" allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis yAxisId="right" orientation="right" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${v}`} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area yAxisId="left" type="monotone" dataKey="orders" name="Orders" stroke="#D97706" strokeWidth={2} fill="url(#adminOrders)" isAnimationActive={false} />
                        <Area yAxisId="right" type="monotone" dataKey="revenue" name="Accepted revenue ($)" stroke="#C83222" strokeWidth={2} fill="url(#adminRev)" isAnimationActive={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="xl:col-span-4 p-6">
                  <h2 className="font-display text-lg font-semibold mb-1">Community Mix</h2>
                  <p className="text-xs text-[var(--color-ink-muted)] mb-2">Registered users by role</p>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(overview?.charts.usersByRole || []).map((r) => ({ name: r.role, value: r.count }))}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={48}
                          outerRadius={78}
                          paddingAngle={3}
                          isAnimationActive={false}
                        >
                          {(overview?.charts.usersByRole || []).map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs">
                    {(overview?.charts.usersByRole || []).map((r, idx) => (
                      <span key={r.role} className="inline-flex items-center gap-1.5 capitalize text-[var(--color-ink-secondary)]">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                        {r.role} · <strong className="font-mono-tabular">{r.count}</strong>
                      </span>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6">
                  <h2 className="font-display text-lg font-semibold mb-4">Menu Items by Category</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview?.charts.menuByCategory || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="name" stroke="#78716C" fontSize={10} tickLine={false} axisLine={false} interval={0} />
                        <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" fill="#C83222" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                <Card className="p-6">
                  <h2 className="font-display text-lg font-semibold mb-4">Orders by Status</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview?.charts.ordersByStatus || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="status" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" fill="#D97706" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "users" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Manage Users</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                {filteredUsers.length} of {users.length} users · {pendingReviewCount} customer reviews across menu
              </p>
            </div>
          </div>

          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search by name, email, kitchen, phone…"
                className="pl-10"
                aria-label="Search users"
              />
            </div>
            <Select value={userRole} onChange={(e) => setUserRole(e.target.value)} aria-label="Filter by role" className="sm:w-44">
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="vendor">Vendors</option>
              <option value="admin">Admins</option>
            </Select>
          </Card>

          {filteredUsers.length === 0 ? (
            <EmptyState icon={<Users className="w-5 h-5" />} title="No users match your filters" description="Try a different search term or role." />
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((u) => (
                <Card key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {u.image ? (
                      <img src={u.image} alt={u.name} className="w-11 h-11 rounded-xl object-cover border border-[var(--color-border)] shrink-0" />
                    ) : (
                      <span className="w-11 h-11 rounded-xl gradient-primary text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {(u.name || "U").slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {u.name}{" "}
                        <span className="text-xs font-normal text-[var(--color-ink-muted)]">({u.email})</span>
                      </p>
                      {u.businessName && <p className="text-xs text-[var(--color-ink-secondary)]">{u.businessName}</p>}
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <StatusBadge status={u.role} />
                        <StatusBadge status={u.isBlocked ? "blocked" : "active"} />
                        {u.role === "vendor" && <StatusBadge status={u.subscriptionPlan || "free"} />}
                        <span className="text-[11px] text-[var(--color-ink-muted)] inline-flex items-center gap-1">
                          <ShoppingBag className="w-3 h-3" /> {u.ordersCount ?? 0} orders
                        </span>
                        {u.createdAt && (
                          <span className="text-[11px] text-[var(--color-ink-muted)]">Joined {formatDate(u.createdAt)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {u.role !== "admin" && (
                    <Button
                      variant={u.isBlocked ? "outline" : "danger"}
                      size="sm"
                      onClick={() => setBlockTarget(u)}
                    >
                      {u.isBlocked ? <><Unlock className="w-3.5 h-3.5" /> Unblock</> : <><Ban className="w-3.5 h-3.5" /> Block</>}
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "menu" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Manage Menu Items</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Review vendor submissions. New items are Pending until approved. Free vendors are limited to 3 active dishes.
              </p>
            </div>
          </div>

          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={menuQuery}
                  onChange={(e) => setMenuQuery(e.target.value)}
                  placeholder="Search dish, kitchen, category or location…"
                  className="pl-10"
                  aria-label="Search menu items"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] rounded-xl border border-[var(--color-border)] px-3">
                <Filter className="w-3.5 h-3.5" /> {filteredItems.length} shown
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {MENU_STATUS_FILTERS.map((f) => {
                const count = f.key === "all" ? items.length : items.filter((i) => i.status === f.key).length;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setMenuStatusFilter(f.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                      menuStatus === f.key
                        ? "gradient-primary text-white border-transparent shadow-md"
                        : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                    )}
                  >
                    {f.label}
                    <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", menuStatus === f.key ? "bg-white/20" : "bg-[var(--color-surface-muted)]")}>{count}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          {filteredItems.length > 0 && (
            <div className={cn(
              "sticky top-[4.2rem] z-20 rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 backdrop-blur-xl transition-colors",
              selectedIds.length > 0
                ? "border-[var(--color-primary)]/40 bg-[var(--color-surface)]/90 shadow-md"
                : "border-[var(--color-border)] bg-[var(--color-surface)]/75"
            )}>
              <label className="inline-flex items-center gap-2.5 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 accent-[var(--color-primary)]"
                />
                {selectedIds.length > 0 ? `${selectedIds.length} selected` : "Select all shown"}
              </label>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="success" loading={bulkBusy} onClick={bulkApprove}>
                    <Check className="w-3.5 h-3.5" /> Approve Selected
                  </Button>
                  <Button size="sm" variant="danger" disabled={bulkBusy} onClick={openRejectBulk}>
                    <X className="w-3.5 h-3.5" /> Reject Selected
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>Clear</Button>
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState icon={<Search className="w-5 h-5" />} title="No menu items match" description="Clear the search or switch the status filter to see more dishes." action={<Button size="sm" variant="outline" onClick={() => { setMenuQuery(""); setMenuStatusFilter("all"); }}>Reset Filters</Button>} />
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <Card
                    key={item.id}
                    className={cn(
                      "p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors",
                      checked && "border-[var(--color-primary)]/50 bg-[var(--color-primary-soft)]/40"
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(item.id)}
                        aria-label={`Select ${item.itemName}`}
                        className="mt-1.5 w-4 h-4 accent-[var(--color-primary)] shrink-0 cursor-pointer"
                      />
                      <img
                        src={item.images?.[0] || "/images/hero_artisan_pizza_1796964880318.webp"}
                        alt={item.itemName}
                        className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)] shrink-0 hidden sm:block"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">
                          {item.itemName} · <span className="font-mono-tabular">{formatCurrency(item.price)}</span>
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {item.category} · {item.location} · {item.vendor?.businessName || "Partner Kitchen"}
                          {item.vendor?.subscriptionPlan === "premium" ? " · Premium" : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={item.status} />
                          <RatingStars value={item.rating || 0} count={item.ratingCount || 0} size="xs" />
                          {(item.reviews?.length || 0) > 0 && (
                            <span className="text-[11px] text-[var(--color-ink-muted)] inline-flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" /> {item.reviews!.length} reviews
                            </span>
                          )}
                        </div>
                        {item.status === "rejected" && item.moderationNote && (
                          <p className="text-[11px] text-[var(--color-danger)] inline-flex items-start gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" /> Note: {item.moderationNote}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0 lg:pl-4">
                      <Button variant="outline" size="sm" onClick={() => setDetailItem(item)}>
                        <Eye className="w-3.5 h-3.5" /> Details
                      </Button>
                      {item.status !== "approved" && (
                        <Button
                          variant="success"
                          size="sm"
                          loading={statusBusyId === item.id}
                          onClick={() => setMenuStatus(item.id, "approved")}
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </Button>
                      )}
                      {item.status !== "rejected" && (
                        <Button variant="outline" size="sm" onClick={() => openRejectSingle(item)}>
                          <X className="w-3.5 h-3.5" /> Reject
                        </Button>
                      )}
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Orders <span className="text-base font-sans font-medium text-[var(--color-ink-muted)]">(Read-Only)</span></h1>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Admin console is audit-only for orders. Kitchens accept or reject requests; customers may cancel while pending.
            </p>
          </div>

          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Search order ID, customer, kitchen, dish or address…"
                className="pl-10"
                aria-label="Search orders"
              />
            </div>
            <Select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} aria-label="Filter by order status" className="sm:w-44">
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </Card>

          {filteredOrders.length === 0 ? (
            <EmptyState icon={<Receipt className="w-5 h-5" />} title={orders.length === 0 ? "No Customer Orders Yet" : "No orders match"} description={orders.length === 0 ? "Orders placed by customers will appear here." : "Try clearing the search or status filter."} action={orders.length > 0 ? <Button size="sm" variant="outline" onClick={() => { setOrderQuery(""); setOrderStatus("all"); }}>Reset Filters</Button> : undefined} />
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <Card key={order.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">
                      {order.item?.itemName || order.items?.[0]?.itemName || "Menu Item"} × {order.quantity ?? 1} ·{" "}
                      <span className="font-mono-tabular">
                        {formatCurrency(order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1))}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      Customer: {order.customer?.name || order.customerId} · Kitchen: {order.vendor?.businessName || order.vendorId}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      Delivery {order.deliveryDate} · COD ({order.paymentStatus === "collected" ? "Collected" : "Pending Collection"}) · {formatDateTime(order.createdAt)}
                    </p>
                    <StatusBadge status={order.status} />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                    <Eye className="w-3.5 h-3.5" /> Timeline
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "transactions" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Transactions <span className="text-base font-sans font-medium text-[var(--color-ink-muted)]">(Read-Only)</span></h1>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Vendor Premium subscription ledger. Transactions are immutable and strictly read-only.
            </p>
          </div>
          <Card className="p-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                placeholder="Search transaction, kitchen or session ID…"
                className="pl-10"
                aria-label="Search transactions"
              />
            </div>
          </Card>
          {filteredTxs.length === 0 ? (
            <EmptyState icon={<CreditCard className="w-5 h-5" />} title={txs.length === 0 ? "No Subscription Transactions Yet" : "No transactions match"} />
          ) : (
            <div className="space-y-3">
              {filteredTxs.map((tx) => (
                <Card key={tx.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{tx.vendor?.businessName || tx.vendor?.name || tx.vendorId} · <span className="capitalize">{tx.plan}</span></p>
                    <p className="font-mono-tabular text-xs text-[var(--color-ink-muted)]">
                      {tx.id} · {formatDateTime(tx.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold">{formatCurrency(tx.amount, tx.currency)}</span>
                    <StatusBadge status={tx.status} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Order timeline */}
      <OrderTimelineModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />

      {/* Item detail dialog */}
      <Dialog
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.itemName || "Menu Item"}
        description={detailItem ? `${detailItem.category} · ${detailItem.vendor?.businessName || "Partner Kitchen"}` : undefined}
        size="xl"
      >
        {detailItem && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-2xl overflow-hidden border border-[var(--color-border)] aspect-[4/3] bg-[var(--color-surface-subtle)]">
                <img
                  src={detailItem.images?.[0] || "/images/hero_artisan_pizza_1796964880318.webp"}
                  alt={detailItem.itemName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={detailItem.status} />
                  {detailItem.vendor?.subscriptionPlan === "premium" && <StatusBadge status="premium" />}
                  <RatingStars value={detailItem.rating || 0} count={detailItem.ratingCount || 0} size="sm" />
                </div>
                <p className="text-[var(--color-ink-secondary)] leading-relaxed">{detailItem.description}</p>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-2.5">
                    <dt className="text-[var(--color-ink-muted)]">Price</dt>
                    <dd className="font-mono-tabular font-bold text-base mt-0.5">{formatCurrency(detailItem.price)}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-2.5">
                    <dt className="text-[var(--color-ink-muted)]">Location</dt>
                    <dd className="font-medium mt-0.5">{detailItem.location}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-2.5">
                    <dt className="text-[var(--color-ink-muted)]">Vendor ID</dt>
                    <dd className="font-mono-tabular text-[11px] mt-0.5 break-all">{detailItem.vendorId}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-2.5">
                    <dt className="text-[var(--color-ink-muted)]">Submitted</dt>
                    <dd className="font-medium mt-0.5">{formatDate(detailItem.createdAt)}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {detailItem.prepTimeMinutes && <span className="px-2 py-1 rounded-full bg-[var(--color-surface-muted)]">{detailItem.prepTimeMinutes} min prep</span>}
                  {detailItem.isVegetarian && <span className="px-2 py-1 rounded-full bg-[var(--color-herb-soft)] text-[var(--color-herb)]">Vegetarian</span>}
                  {detailItem.isSpicy && <span className="px-2 py-1 rounded-full bg-[var(--color-danger-bg)] text-[var(--color-danger)]">Spicy</span>}
                </div>
                {detailItem.moderationNote && (
                  <p className="text-xs rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning)] px-3 py-2">
                    Moderation note: {detailItem.moderationNote}
                  </p>
                )}
              </div>
            </div>

            {detailItem.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                {detailItem.images.map((img, i) => (
                  <img key={`${img}_${i}`} src={img} alt={`${detailItem.itemName} ${i + 1}`} className="w-20 h-16 rounded-xl object-cover border border-[var(--color-border)] shrink-0" />
                ))}
              </div>
            )}

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-lg font-semibold">Customer Reviews</h4>
                <span className="text-xs text-[var(--color-ink-muted)]">{detailItem.reviews?.length || 0} total</span>
              </div>
              {!detailItem.reviews?.length ? (
                <p className="text-sm text-[var(--color-ink-muted)] rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-4 text-center">
                  No reviews submitted for this dish yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {detailItem.reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/60 p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">{r.customerName || "PizzaHub Guest"}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <RatingStars value={r.rating} size="xs" />
                            <span className="text-[11px] text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</span>
                          </div>
                        </div>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setReviewDelete({ itemId: detailItem.id, reviewId: r.id, name: r.customerName || "this customer" })}
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </Button>
                      </div>
                      {r.comment && <p className="mt-2 text-sm text-[var(--color-ink-secondary)]">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
              {detailItem.status !== "approved" && (
                <Button variant="success" size="sm" loading={statusBusyId === detailItem.id} onClick={() => setMenuStatus(detailItem.id, "approved")}>
                  <Check className="w-3.5 h-3.5" /> Approve
                </Button>
              )}
              {detailItem.status !== "rejected" && (
                <Button variant="outline" size="sm" onClick={() => { setDetailItem(null); openRejectSingle(detailItem); }}>
                  <X className="w-3.5 h-3.5" /> Reject
                </Button>
              )}
              <Button size="sm" onClick={() => setDetailItem(null)}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Reject dialog (single or bulk) */}
      <Dialog
        open={Boolean(rejectTarget)}
        onClose={() => { if (statusBusyId !== "bulk" && !bulkBusy) { setRejectTarget(null); setRejectNote(""); } }}
        title={rejectBulkMode ? `Reject ${selectedIds.length} Selected Items` : "Reject Menu Item"}
        description={rejectTarget && !rejectBulkMode ? rejectTarget.itemName : "A clear note helps vendors fix and resubmit their dishes."}
        size="sm"
      >
        <div className="space-y-4">
          <FormField id="admin-reject-note" label="Moderation note" hint="Max 300 characters. Saved on the item and visible to the vendor.">
            <Textarea
              id="admin-reject-note"
              rows={3}
              maxLength={300}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="e.g. Photo does not show the actual dish; description is too short."
            />
          </FormField>
          <div className="flex flex-wrap gap-1.5">
            {["Unclear or low-quality dish photo", "Description needs more detail", "Price looks incorrect", "Duplicate listing"].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRejectNote(preset)}
                className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" disabled={bulkBusy || statusBusyId === rejectTarget?.id} onClick={() => { setRejectTarget(null); setRejectNote(""); }}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={bulkBusy || (Boolean(rejectTarget) && statusBusyId === rejectTarget?.id)}
              onClick={submitReject}
            >
              <X className="w-3.5 h-3.5" /> {rejectBulkMode ? `Reject ${selectedIds.length} Items` : "Reject Item"}
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteItem}
        title="Delete Menu Item?"
        description={`Permanently delete "${deleteTarget?.itemName}"? This also removes its embedded reviews and cannot be undone.`}
        confirmLabel="Delete Permanently"
        destructive
        loading={deleteBusy}
      />

      <ConfirmDialog
        open={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        onConfirm={toggleBlock}
        title={blockTarget?.isBlocked ? "Unblock this user?" : "Block this user?"}
        description={
          blockTarget?.isBlocked
            ? `Restore access for ${blockTarget?.name} (${blockTarget?.email})? They will be able to sign in and use PizzaHub again.`
            : `Block ${blockTarget?.name} (${blockTarget?.email})? Blocked users cannot place orders, manage menus, or access protected APIs.`
        }
        confirmLabel={blockTarget?.isBlocked ? "Unblock User" : "Block User"}
        destructive={!blockTarget?.isBlocked}
        loading={blockBusy}
      />

      <ConfirmDialog
        open={Boolean(reviewDelete)}
        onClose={() => setReviewDelete(null)}
        onConfirm={deleteReview}
        title="Remove this review?"
        description={`Delete the review by ${reviewDelete?.name}? The dish rating and rating count will be recalculated immediately.`}
        confirmLabel="Remove Review"
        destructive
        loading={reviewBusy}
      />
    </DashboardShell>
  );
}
