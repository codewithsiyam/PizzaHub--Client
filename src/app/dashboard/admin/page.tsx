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
  Download,
  Store,
  BadgeCheck,
  History,
  Globe,
  Star,
  Clock,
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
import { downloadCsv } from "@/lib/csv";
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

interface AdminReviewRow {
  reviewId: string;
  itemId: string;
  itemName: string;
  itemStatus?: string;
  vendorId?: string;
  vendorName: string;
  customerId?: string;
  customerName: string;
  rating: number;
  comment: string;
  verified: boolean;
  vendorReply: { text: string; createdAt: string } | null;
  createdAt: string;
}

interface AdminComplianceVendor {
  id: string;
  name: string;
  email: string;
  businessName: string;
  image?: string;
  isBlocked: boolean;
  subscriptionPlan: "free" | "premium";
  subscriptionExpiresAt: string | null;
  joinedAt: string | null;
  menu: { total: number; approved: number; pending: number; rejected: number; inactive: number; limit: number | null };
  orders: { total: number; accepted: number; pending: number; revenue: number };
  reviews: { count: number; avg: number; replied: number };
  autoAcceptOrders: boolean;
  isOpenHoursConfigured: boolean;
}

interface AdminSearchRes {
  users: { id: string; name: string; email: string; role: string; businessName?: string; isBlocked: boolean }[];
  items: { id: string; itemName: string; status: string; category: string; price: number; vendorId: string }[];
  orders: { id: string; status: string; subtotal: number; vendorId: string; customerId: string; deliveryDate: string; createdAt: string }[];
  transactions: { id: string; vendorId: string; plan: string; amount: number; currency: string; status: string; createdAt: string }[];
}

function adminTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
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
  const [adminRange, setAdminRange] = useState<7 | 30 | 90>(7);
  const [adminReviews, setAdminReviews] = useState<AdminReviewRow[]>([]);
  const [reviewQuery, setReviewQuery] = useState("");
  const [reviewMaxRating, setReviewMaxRating] = useState("all");
  const [compliance, setCompliance] = useState<AdminComplianceVendor[]>([]);
  const [globalQuery, setGlobalQuery] = useState("");
  const [globalResults, setGlobalResults] = useState<AdminSearchRes | null>(null);
  const [globalBusy, setGlobalBusy] = useState(false);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const reviewParams = new URLSearchParams();
      if (reviewQuery.trim()) reviewParams.set("search", reviewQuery.trim());
      if (reviewMaxRating !== "all") reviewParams.set("maxRating", reviewMaxRating);
      const rq = reviewParams.toString();
      try {
        const [ov, u, m, o, t, rv, vc] = await Promise.all([
          apiFetch<AdminOverviewRes>(`/api/admin/overview?range=${adminRange}`, { requireAuth: true }),
          apiFetch<{ users: AdminUser[] }>("/api/admin/users", { requireAuth: true }),
          apiFetch<{ items: MenuItem[] }>("/api/admin/menu", { requireAuth: true }),
          apiFetch<{ orders: Order[] }>("/api/admin/orders", { requireAuth: true }),
          apiFetch<{ transactions: Transaction[] }>("/api/admin/transactions", { requireAuth: true }),
          apiFetch<{ reviews: AdminReviewRow[]; total: number }>(`/api/admin/reviews${rq ? `?${rq}` : ""}`, { requireAuth: true }),
          apiFetch<{ vendors: AdminComplianceVendor[] }>("/api/admin/vendors/compliance", { requireAuth: true }),
        ]);
        setOverview(ov);
        setUsers(u.users);
        setItems(m.items);
        setOrders(o.orders);
        setTxs(t.transactions);
        setAdminReviews(rv.reviews || []);
        setCompliance(vc.vendors || []);
      } catch (err) {
        if (!silent) showToast(err instanceof ApiError ? err.message : "Failed to load admin console.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast, adminRange, reviewQuery, reviewMaxRating]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Global admin search (debounced)
  useEffect(() => {
    const q = globalQuery.trim();
    if (!q) {
      setGlobalResults(null);
      setGlobalBusy(false);
      return;
    }
    setGlobalBusy(true);
    const t = window.setTimeout(() => {
      apiFetch<AdminSearchRes>(`/api/admin/search?q=${encodeURIComponent(q)}`, { requireAuth: true })
        .then((res) => setGlobalResults(res))
        .catch(() => setGlobalResults(null))
        .finally(() => setGlobalBusy(false));
    }, 350);
    return () => window.clearTimeout(t);
  }, [globalQuery]);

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

  const exportUsersCsv = () => {
    if (filteredUsers.length === 0) return showToast("No users to export.", "info");
    downloadCsv(`pizzahub-users-${adminTodayIso()}.csv`, [
      ["User ID", "Name", "Email", "Role", "Business", "Phone", "Plan", "Blocked", "Orders", "Slice Points", "Joined"],
      ...filteredUsers.map((u) => [
        u.id, u.name, u.email, u.role, u.businessName || "", u.phone || "",
        u.role === "vendor" ? u.subscriptionPlan || "free" : "",
        u.isBlocked ? "Yes" : "No", u.ordersCount ?? 0, u.loyaltyPoints ?? 0, u.createdAt || "",
      ]),
    ]);
    showToast("Users exported as CSV.", "success");
  };

  const exportOrdersCsv = () => {
    if (filteredOrders.length === 0) return showToast("No orders to export.", "info");
    downloadCsv(`pizzahub-admin-orders-${adminTodayIso()}.csv`, [
      ["Order ID", "Status", "Customer", "Vendor", "Dish", "Quantity", "Total (USD)", "COD Status", "Payment", "Delivery Date", "Address", "Created At"],
      ...filteredOrders.map((o) => [
        o.id, o.status, o.customer?.name || o.customerId, o.vendor?.businessName || o.vendorId,
        o.item?.itemName || o.items?.[0]?.itemName || "",
        o.quantity ?? o.items?.reduce((s, l) => s + l.quantity, 0) ?? 1,
        (o.subtotal ?? (o.unitPrice ?? o.item?.price ?? 0) * (o.quantity ?? 1)).toFixed(2),
        o.paymentStatus === "collected" ? "Collected" : "Pending",
        o.paymentMethod || "Cash on Delivery", o.deliveryDate, o.deliveryAddress, o.createdAt,
      ]),
    ]);
    showToast("Orders exported as CSV.", "success");
  };

  const exportTxsCsv = () => {
    if (filteredTxs.length === 0) return showToast("No transactions to export.", "info");
    downloadCsv(`pizzahub-transactions-${adminTodayIso()}.csv`, [
      ["Transaction ID", "Vendor", "Plan", "Amount", "Currency", "Status", "Stripe Session", "Created At"],
      ...filteredTxs.map((tx) => [
        tx.id, tx.vendor?.businessName || tx.vendor?.name || tx.vendorId, tx.plan,
        tx.amount, tx.currency, tx.status, tx.stripeSessionId, tx.createdAt,
      ]),
    ]);
    showToast("Transactions exported as CSV.", "success");
  };

  const exportMenuCsv = () => {
    if (filteredItems.length === 0) return showToast("No menu items to export.", "info");
    downloadCsv(`pizzahub-admin-menu-${adminTodayIso()}.csv`, [
      ["Item ID", "Name", "Vendor", "Category", "Price", "Status", "Rating", "Reviews", "Moderation Note", "Created At"],
      ...filteredItems.map((i) => [
        i.id, i.itemName, i.vendor?.businessName || i.vendorId, i.category, i.price.toFixed(2),
        i.status, i.rating ?? 0, i.ratingCount ?? 0, i.moderationNote || "", i.createdAt,
      ]),
    ]);
    showToast("Menu exported as CSV.", "success");
  };

  const exportReviewsCsv = () => {
    if (adminReviews.length === 0) return showToast("No reviews to export.", "info");
    downloadCsv(`pizzahub-review-moderation-${adminTodayIso()}.csv`, [
      ["Review ID", "Dish", "Vendor", "Customer", "Rating", "Verified", "Comment", "Vendor Reply", "Created At"],
      ...adminReviews.map((r) => [
        r.reviewId, r.itemName, r.vendorName, r.customerName, r.rating, r.verified ? "Yes" : "No",
        r.comment, r.vendorReply?.text || "", r.createdAt,
      ]),
    ]);
    showToast("Reviews exported as CSV.", "success");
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
        { id: "reviews", label: "Reviews", icon: MessageSquare, badge: adminReviews.length || undefined },
        { id: "orders", label: "All Orders", icon: Receipt, badge: s?.pendingOrders ?? orders.length },
        { id: "transactions", label: "Transactions", icon: CreditCard },
        { id: "vendors", label: "Vendor Compliance", icon: Store },
        { id: "search", label: "Global Search", icon: Globe },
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
                      <p className="text-xs text-[var(--color-ink-muted)]">Daily orders and accepted order value · last {adminRange} days</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-0.5" role="group" aria-label="Overview date range">
                        {([7, 30, 90] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            aria-pressed={adminRange === r}
                            onClick={() => setAdminRange(r)}
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
                              adminRange === r ? "gradient-primary text-white" : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                            )}
                          >
                            {r}d
                          </button>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Strictly read-only orders
                      </span>
                    </div>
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
            <Button variant="outline" size="sm" onClick={exportUsersCsv}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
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
            <Button variant="outline" size="sm" onClick={exportMenuCsv}>
              <Download className="w-3.5 h-3.5" /> Export Menu CSV
            </Button>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Orders <span className="text-base font-sans font-medium text-[var(--color-ink-muted)]">(Read-Only)</span></h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Admin console is audit-only for orders. Kitchens accept or reject requests; customers may cancel while pending.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={exportOrdersCsv}>
              <Download className="w-3.5 h-3.5" /> Export Orders CSV
            </Button>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Transactions <span className="text-base font-sans font-medium text-[var(--color-ink-muted)]">(Read-Only)</span></h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Vendor Premium subscription ledger. Transactions are immutable and strictly read-only.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={exportTxsCsv}>
              <Download className="w-3.5 h-3.5" /> Export Transactions CSV
            </Button>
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

      {activeTab === "reviews" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Review Moderation</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                {adminReviews.length} review{adminReviews.length === 1 ? "" : "s"} shown across all dishes. Remove spam or abusive reviews; ratings recalculate instantly.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={exportReviewsCsv}>
              <Download className="w-3.5 h-3.5" /> Export Reviews CSV
            </Button>
          </div>

          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={reviewQuery}
                onChange={(e) => setReviewQuery(e.target.value)}
                placeholder="Search by dish, customer, comment or kitchen…"
                className="pl-10"
                aria-label="Search reviews"
              />
            </div>
            <Select value={reviewMaxRating} onChange={(e) => setReviewMaxRating(e.target.value)} aria-label="Filter by maximum rating" className="sm:w-48">
              <option value="all">All ratings</option>
              <option value="1">1 star only</option>
              <option value="2">Up to 2 stars</option>
              <option value="3">Up to 3 stars</option>
              <option value="4">Up to 4 stars</option>
            </Select>
          </Card>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : adminReviews.length === 0 ? (
            <EmptyState icon={<MessageSquare className="w-5 h-5" />} title="No reviews match" description="Reviews left on approved dishes appear here. Try clearing the search or rating filter." />
          ) : (
            <div className="space-y-3">
              {adminReviews.map((r) => (
                <Card key={r.reviewId} className="p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">
                        {r.itemName} <span className="font-normal text-[var(--color-ink-muted)]">· {r.vendorName}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <RatingStars value={r.rating} count={0} size="xs" />
                        <span className="text-xs text-[var(--color-ink-secondary)]">{r.customerName}</span>
                        {r.verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--color-success-bg)] text-[var(--color-success)]">
                            <BadgeCheck className="w-3 h-3" /> Verified order
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">{formatDateTime(r.createdAt)}</span>
                      </div>
                    </div>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setReviewDelete({ itemId: r.itemId, reviewId: r.reviewId, name: r.customerName })}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </Button>
                  </div>
                  {r.comment && <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">{r.comment}</p>}
                  {r.vendorReply && (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5 text-xs">
                      <p className="font-semibold text-[var(--color-primary)] mb-0.5">Vendor reply</p>
                      <p className="text-[var(--color-ink-secondary)]">{r.vendorReply.text}</p>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "vendors" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Vendor Compliance</h1>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Plan limits, menu approval counts, order activity, review engagement and storefront readiness for every partner kitchen.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
            </div>
          ) : compliance.length === 0 ? (
            <EmptyState icon={<Store className="w-5 h-5" />} title="No vendor kitchens yet" description="Registered vendor accounts will appear here with plan and menu compliance details." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {compliance.map((v) => {
                const overLimit = v.menu.limit !== null && v.menu.approved > v.menu.limit;
                const nearLimit = v.menu.limit !== null && v.menu.approved === v.menu.limit;
                return (
                  <Card key={v.id} className={cn("p-5 space-y-3", overLimit && "border-[var(--color-danger-border)]")}>
                    <div className="flex items-start gap-3">
                      {v.image ? (
                        <img src={v.image} alt={v.businessName} className="w-11 h-11 rounded-xl object-cover border border-[var(--color-border)] shrink-0" />
                      ) : (
                        <span className="w-11 h-11 rounded-xl gradient-primary text-white text-sm font-bold flex items-center justify-center shrink-0">
                          {(v.businessName || "V").slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{v.businessName}</p>
                        <p className="text-[11px] text-[var(--color-ink-muted)] truncate">{v.email}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          <StatusBadge status={v.subscriptionPlan} />
                          {v.isBlocked && <StatusBadge status="blocked" />}
                          {v.autoAcceptOrders && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--color-info-bg)] text-[var(--color-info)]">
                              Auto-accept
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-[var(--color-surface-subtle)] p-2.5">
                        <p className="text-[10px] uppercase tracking-wide text-[var(--color-ink-muted)]">Menu</p>
                        <p className={cn("font-mono-tabular font-bold text-base mt-0.5", overLimit ? "text-[var(--color-danger)]" : nearLimit ? "text-[var(--color-warning)]" : "")}>
                          {v.menu.approved}{v.menu.limit !== null ? ` / ${v.menu.limit}` : ""}
                        </p>
                        <p className="text-[10px] text-[var(--color-ink-muted)]">
                          {v.menu.pending} pending · {v.menu.rejected} rejected
                        </p>
                      </div>
                      <div className="rounded-xl bg-[var(--color-surface-subtle)] p-2.5">
                        <p className="text-[10px] uppercase tracking-wide text-[var(--color-ink-muted)]">Revenue</p>
                        <p className="font-mono-tabular font-bold text-base mt-0.5">{formatCurrency(v.orders.revenue)}</p>
                        <p className="text-[10px] text-[var(--color-ink-muted)]">
                          {v.orders.accepted} accepted · {v.orders.pending} pending
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--color-ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500" /> {v.reviews.count ? `${v.reviews.avg} avg` : "No reviews"} · {v.reviews.replied}/{v.reviews.count} replied
                      </span>
                      <span className={cn("inline-flex items-center gap-1", !v.isOpenHoursConfigured && "text-[var(--color-warning)]")}>
                        <Clock className="w-3 h-3" /> {v.isOpenHoursConfigured ? "Hours set" : "Hours not set"}
                      </span>
                      {v.subscriptionExpiresAt && (
                        <span className="inline-flex items-center gap-1">Renews {formatDate(v.subscriptionExpiresAt)}</span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "search" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Global Search</h1>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              One query across users, dishes, orders and transactions.
            </p>
          </div>
          <Card className="p-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search users, dishes, order IDs, transactions…"
                className="pl-10 h-12"
                aria-label="Global admin search"
                autoFocus
              />
            </div>
          </Card>

          {globalBusy ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
            </div>
          ) : !globalQuery.trim() ? (
            <EmptyState icon={<Globe className="w-5 h-5" />} title="Search the whole platform" description="Type a name, email, dish, order ID or transaction reference to see grouped results." />
          ) : !globalResults ||
            (globalResults.users.length === 0 && globalResults.items.length === 0 && globalResults.orders.length === 0 && globalResults.transactions.length === 0) ? (
            <EmptyState icon={<Search className="w-5 h-5" />} title="Nothing matched" description={`No users, dishes, orders or transactions matched “${globalQuery.trim()}”.`} />
          ) : (
            <div className="space-y-5">
              {globalResults.users.length > 0 && (
                <Card className="p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)] inline-flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Users ({globalResults.users.length})</p>
                  {globalResults.users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => { setUserQuery(u.email || u.name); setActiveTab("users"); }}
                      className="w-full text-left flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3.5 py-2.5 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/40 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium">{u.name} <span className="text-xs text-[var(--color-ink-muted)]">({u.email})</span></span>
                      <span className="flex items-center gap-1.5"><StatusBadge status={u.role} />{u.isBlocked && <StatusBadge status="blocked" />}</span>
                    </button>
                  ))}
                </Card>
              )}
              {globalResults.items.length > 0 && (
                <Card className="p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)] inline-flex items-center gap-1.5"><Pizza className="w-3.5 h-3.5" /> Menu Items ({globalResults.items.length})</p>
                  {globalResults.items.map((i) => {
                    const full = items.find((x) => x.id === i.id);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() => { if (full) { setDetailItem(full); } else { setMenuQuery(i.itemName); setActiveTab("menu"); } }}
                        className="w-full text-left flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3.5 py-2.5 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/40 transition-colors cursor-pointer"
                      >
                        <span className="text-sm font-medium">{i.itemName} <span className="text-xs text-[var(--color-ink-muted)]">· {i.category} · {formatCurrency(i.price)}</span></span>
                        <StatusBadge status={i.status} />
                      </button>
                    );
                  })}
                </Card>
              )}
              {globalResults.orders.length > 0 && (
                <Card className="p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)] inline-flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5" /> Orders ({globalResults.orders.length})</p>
                  {globalResults.orders.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => { const full = orders.find((x) => x.id === o.id); if (full) setSelectedOrder(full); else { setOrderQuery(o.id); setActiveTab("orders"); } }}
                      className="w-full text-left flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3.5 py-2.5 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/40 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-mono-tabular">{o.id} <span className="text-xs font-sans text-[var(--color-ink-muted)]">· {formatCurrency(o.subtotal)} · {formatDateTime(o.createdAt)}</span></span>
                      <StatusBadge status={o.status} />
                    </button>
                  ))}
                </Card>
              )}
              {globalResults.transactions.length > 0 && (
                <Card className="p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)] inline-flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> Transactions ({globalResults.transactions.length})</p>
                  {globalResults.transactions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { setTxQuery(t.id); setActiveTab("transactions"); }}
                      className="w-full text-left flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3.5 py-2.5 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/40 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-mono-tabular">{t.id} <span className="text-xs font-sans text-[var(--color-ink-muted)]">· {t.plan} · {formatCurrency(t.amount, t.currency)}</span></span>
                      <StatusBadge status={t.status} />
                    </button>
                  ))}
                </Card>
              )}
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
                {(detailItem.options?.length || 0) > 0 && (
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[var(--color-ink-secondary)]">Dish options</p>
                    {detailItem.options!.map((g) => (
                      <p key={g.id} className="text-[var(--color-ink-muted)]">
                        <span className="font-medium text-[var(--color-ink-secondary)]">{g.name}</span>
                        {g.required ? " (required)" : " (optional)"}: {g.choices.map((c) => `${c.label}${c.priceDelta ? ` ${c.priceDelta > 0 ? "+" : ""}$${c.priceDelta}` : ""}`).join(", ")}
                      </p>
                    ))}
                  </div>
                )}
                {(detailItem.calories || (detailItem.allergens?.length || 0) > 0 || (detailItem.ingredients?.length || 0) > 0) && (
                  <div className="text-[11px] text-[var(--color-ink-muted)] space-y-1">
                    {detailItem.calories ? <p><strong className="text-[var(--color-ink-secondary)]">Calories:</strong> {detailItem.calories} kcal</p> : null}
                    {(detailItem.allergens?.length || 0) > 0 && <p><strong className="text-[var(--color-ink-secondary)]">Allergens:</strong> {detailItem.allergens!.join(", ")}</p>}
                    {(detailItem.ingredients?.length || 0) > 0 && <p><strong className="text-[var(--color-ink-secondary)]">Ingredients:</strong> {detailItem.ingredients!.join(", ")}</p>}
                  </div>
                )}
              </div>
            </div>

            {(detailItem.moderationHistory?.length || 0) > 0 && (
              <div className="border-t border-[var(--color-border)] pt-4">
                <h4 className="font-display text-lg font-semibold inline-flex items-center gap-2 mb-3">
                  <History className="w-4 h-4 text-[var(--color-primary)]" /> Moderation History
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {[...detailItem.moderationHistory!].reverse().map((ev, idx) => (
                    <div key={`${ev.timestamp}_${idx}`} className="flex flex-wrap items-start gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/60 px-3 py-2 text-xs">
                      <StatusBadge status={ev.status} />
                      <span className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">{formatDateTime(ev.timestamp)}</span>
                      <span className="text-[11px] text-[var(--color-ink-muted)] capitalize">by {ev.actorRole}</span>
                      {ev.note && <p className="w-full text-[var(--color-ink-secondary)]">{ev.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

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
