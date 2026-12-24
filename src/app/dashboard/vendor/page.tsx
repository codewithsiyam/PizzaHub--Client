"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  Pizza,
  PlusCircle,
  ClipboardList,
  Crown,
  Settings,
  Upload,
  Trash2,
  Check,
  X,
  Pencil,
  Copy,
  Power,
  Download,
  RefreshCw,
  TrendingUp,
  Wallet,
  Clock,
  Star,
  Flame,
  Leaf,
  AlertCircle,
  ImageIcon,
  RotateCcw,
  MessageSquare,
  Store,
  Percent,
  Repeat,
  Users,
  CalendarX,
  Tag,
  Receipt,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { PIZZA_CATEGORIES, type MenuItem, type MenuItemReview, type MenuOptionGroup, type Order, type OrderStatus, type PizzaCategory, type Transaction } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { VendorStorefrontPanel } from "@/components/dashboard/VendorStorefrontPanel";
import { OrderTimelineModal } from "@/components/dashboard/OrderTimelineModal";
import {
  DishExtrasFields,
  EMPTY_EXTRAS,
  MenuOptionsEditor,
  extrasToPayload,
  type DishExtrasDraft,
} from "@/components/dashboard/MenuOptionsEditor";
import { downloadCsv } from "@/lib/csv";
import { playSound } from "@/lib/sound";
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

interface VendorAnalytics {
  acceptedRevenue: number;
  codCollected: number;
  codPending: number;
  acceptanceRate: number;
  cancellationRate?: number;
  repeatCustomerRate?: number;
  uniqueCustomers?: number;
  repeatCustomers?: number;
  avgOrderValue?: number;
  range?: number;
  daily: { date: string; label: string; orders: number; revenue: number }[];
  topItems: { itemId: string; name: string; quantity: number; revenue: number }[];
  hourly?: { hour: number; label: string; orders: number }[];
  peakHours?: { hour: number; label: string; orders: number }[];
}

interface VendorMenuRes {
  items: MenuItem[];
  stats: { totalItems: number; activeItems: number; pendingItems: number; rejectedItems?: number; inactiveItems: number; subscriptionPlan: "free" | "premium"; maxActiveItems: number | null };
}
interface VendorOrdersRes {
  orders: Order[];
  stats: { totalOrders: number; pendingOrders: number; acceptedOrders: number; rejectedOrders: number };
  analytics?: VendorAnalytics;
}
interface SubRes {
  subscriptionPlan: "free" | "premium";
  subscriptionExpiresAt: string | null;
  cancelAtPeriodEnd: boolean;
  transactions: Transaction[];
}

const ORDER_FILTERS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

const tooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: 12,
  color: "var(--color-ink)",
  fontSize: 12,
};

function orderAmount(order: Order): number {
  return order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function VendorDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [menuData, setMenuData] = useState<VendorMenuRes | null>(null);
  const [ordersData, setOrdersData] = useState<VendorOrdersRes | null>(null);
  const [subData, setSubData] = useState<SubRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<MenuItem | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editForm, setEditForm] = useState({
    itemName: "",
    price: "",
    description: "",
    location: "",
    prepTimeMinutes: "",
    isVegetarian: false,
    isSpicy: false,
  });
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [vendorRange, setVendorRange] = useState<7 | 30 | 90>(7);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [soldOutBusyId, setSoldOutBusyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);
  const prevPendingRef = useRef<number | null>(null);

  // Add item form
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<PizzaCategory>("Classic Pizzas");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [prepTimeMinutes, setPrepTimeMinutes] = useState("");
  const [isVegetarian, setIsVegetarian] = useState(false);
  const [isSpicy, setIsSpicy] = useState(false);
  const [addOptions, setAddOptions] = useState<MenuOptionGroup[]>([]);
  const [addExtras, setAddExtras] = useState<DishExtrasDraft>(EMPTY_EXTRAS);
  const [editOptions, setEditOptions] = useState<MenuOptionGroup[]>([]);
  const [editExtras, setEditExtras] = useState<DishExtrasDraft>(EMPTY_EXTRAS);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const mounted = useRef(true);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [m, o, s] = await Promise.all([
          apiFetch<VendorMenuRes>("/api/menu/vendor/mine", { requireAuth: true }),
          apiFetch<VendorOrdersRes>(`/api/orders/vendor?range=${vendorRange}`, { requireAuth: true }),
          apiFetch<SubRes>("/api/subscriptions/status", { requireAuth: true }),
        ]);
        if (!mounted.current) return;
        setMenuData(m);
        setOrdersData(o);
        setSubData(s);
      } catch (err) {
        if (!silent) showToast(err instanceof ApiError ? err.message : "Failed to load vendor dashboard.", "error");
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [showToast, vendorRange]
  );

  useEffect(() => {
    mounted.current = true;
    loadAll();
    return () => {
      mounted.current = false;
    };
  }, [loadAll]);

  // Honour ?tab=storefront deep links (Command Palette / notifications)
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab) setActiveTab(tab);
    const onOpenStorefront = () => setActiveTab("storefront");
    window.addEventListener("pizzahub:open-storefront-tab", onOpenStorefront);
    return () => window.removeEventListener("pizzahub:open-storefront-tab", onOpenStorefront);
  }, []);

  // Live polling for incoming orders + sound/toast alert when a new pending order arrives
  const pendingOrders = ordersData?.stats.pendingOrders || 0;
  useEffect(() => {
    if (prevPendingRef.current !== null && pendingOrders > prevPendingRef.current) {
      const diff = pendingOrders - prevPendingRef.current;
      showToast(`${diff === 1 ? "New order" : `${diff} new orders`} received — review and accept!`, "success");
      playSound("notify");
    }
    prevPendingRef.current = pendingOrders;
  }, [pendingOrders, showToast]);

  useEffect(() => {
    const id = window.setInterval(() => loadAll(true), 25000);
    const onFocus = () => loadAll(true);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadAll]);

  const resetAddForm = () => {
    setItemName("");
    setCategory("Classic Pizzas");
    setDescription("");
    setPrice("");
    setLocation("");
    setImages([]);
    setPrepTimeMinutes("");
    setIsVegetarian(false);
    setIsSpicy(false);
    setAddOptions([]);
    setAddExtras(EMPTY_EXTRAS);
  };

  const handleImgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Read failed"));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ url: string }>("/api/menu/upload/imgbb", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({ imageBase64: base64 }),
      });
      setImages((prev) => [...prev, res.url].slice(0, 5));
      showToast("Uploaded to ImgBB.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "ImgBB upload failed.", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      showToast("Upload a dish photo via ImgBB first.", "error");
      return;
    }
    setCreating(true);
    try {
      const payload: Record<string, unknown> = {
        itemName,
        category,
        description,
        price: Number(price),
        location,
        images,
      };
      if (prepTimeMinutes.trim()) payload.prepTimeMinutes = Number(prepTimeMinutes);
      payload.isVegetarian = isVegetarian;
      payload.isSpicy = isSpicy;
      Object.assign(payload, extrasToPayload(addExtras));
      if (addOptions.length > 0) payload.options = addOptions;
      await apiFetch("/api/menu/vendor", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify(payload),
      });
      showToast("Dish submitted with Pending status for Admin approval.", "success");
      resetAddForm();
      setActiveTab("menu");
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to create item.", "error");
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (item: MenuItem) => {
    setEditTarget(item);
    setEditForm({
      itemName: item.itemName,
      price: String(item.price),
      description: item.description,
      location: item.location,
      prepTimeMinutes: item.prepTimeMinutes ? String(item.prepTimeMinutes) : "",
      isVegetarian: Boolean(item.isVegetarian),
      isSpicy: Boolean(item.isSpicy),
    });
    setEditOptions(item.options || []);
    setEditExtras({
      calories: item.calories ? String(item.calories) : "",
      allergens: (item.allergens || []).join(", "),
      ingredients: (item.ingredients || []).join(", "),
    });
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || editBusy) return;
    setEditBusy(true);
    try {
      const payload: Record<string, unknown> = {
        itemName: editForm.itemName.trim(),
        description: editForm.description.trim(),
        price: Number(editForm.price),
        location: editForm.location.trim(),
        isVegetarian: editForm.isVegetarian,
        isSpicy: editForm.isSpicy,
      };
      if (editForm.prepTimeMinutes.trim()) payload.prepTimeMinutes = Number(editForm.prepTimeMinutes);
      Object.assign(payload, extrasToPayload(editExtras));
      payload.options = editOptions;
      const res = await apiFetch<{ item: MenuItem }>(`/api/menu/vendor/${encodeURIComponent(editTarget.id)}`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify(payload),
      });
      showToast(
        res.item?.status === "pending" && editTarget.status === "approved"
          ? "Dish updated and sent back for Admin re-approval."
          : "Dish updated successfully.",
        "success"
      );
      setEditTarget(null);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to update item.", "error");
    } finally {
      setEditBusy(false);
    }
  };

  const toggleAvailability = async (item: MenuItem) => {
    const action = item.status === "approved" ? "deactivate" : "activate";
    setStatusBusyId(item.id);
    try {
      await apiFetch(`/api/menu/vendor/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ availabilityAction: action }),
      });
      showToast(action === "deactivate" ? "Dish deactivated and hidden from customers." : "Dish activated.", "success");
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update availability.", "error");
    } finally {
      setStatusBusyId(null);
    }
  };

  const duplicateItem = (item: MenuItem) => {
    setItemName(`${item.itemName} (Copy)`.slice(0, 120));
    setCategory(item.category);
    setDescription(item.description);
    setPrice(String(item.price));
    setLocation(item.location);
    setImages(item.images || []);
    setPrepTimeMinutes(item.prepTimeMinutes ? String(item.prepTimeMinutes) : "");
    setIsVegetarian(Boolean(item.isVegetarian));
    setIsSpicy(Boolean(item.isSpicy));
    setAddOptions(
      (item.options || []).map((g) => ({
        ...g,
        choices: g.choices.map((c) => ({ ...c })),
      }))
    );
    setAddExtras({
      calories: item.calories ? String(item.calories) : "",
      allergens: (item.allergens || []).join(", "),
      ingredients: (item.ingredients || []).join(", "),
    });
    setActiveTab("add");
    showToast("Dish copied into the Add form. Submit for Admin approval.", "info");
  };

  const handleDecision = async (orderId: string, status: "accepted" | "rejected", note?: string) => {
    setDecisionBusy(true);
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ status, ...(note?.trim() ? { note: note.trim() } : {}) }),
      });
      showToast(`Order ${status}.`, "success");
      setRejectTarget(null);
      setRejectNote("");
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to update order.", "error");
    } finally {
      setDecisionBusy(false);
    }
  };

  const markCodCollected = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/payment-collected`, {
        method: "PATCH",
        requireAuth: true,
      });
      showToast("Marked Cash on Delivery as collected.", "success");
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update payment status.", "error");
    }
  };

  const handleUpgrade = async () => {
    setCheckoutBusy(true);
    try {
      const res = await apiFetch<{ url: string }>("/api/subscriptions/create-checkout-session", {
        method: "POST",
        requireAuth: true,
      });
      if (res.url) window.location.href = res.url;
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Stripe checkout unavailable.", "error");
    } finally {
      setCheckoutBusy(false);
    }
  };

  const ms = menuData?.stats;
  const os = ordersData?.stats;
  const analytics = ordersData?.analytics;

  const chartData = [
    { name: "Active", count: ms?.activeItems || 0 },
    { name: "Pending", count: ms?.pendingItems || 0 },
    { name: "Pending Orders", count: os?.pendingOrders || 0 },
    { name: "Accepted Orders", count: os?.acceptedOrders || 0 },
  ];

  const filteredOrders = useMemo(() => {
    const list = ordersData?.orders || [];
    if (orderFilter === "all") return list;
    return list.filter((o) => o.status === orderFilter);
  }, [ordersData, orderFilter]);

  const pendingReviewCount = useMemo(
    () =>
      (menuData?.items || []).reduce(
        (sum, item) => sum + (item.reviews || []).filter((r) => !r.vendorReply).length,
        0
      ),
    [menuData]
  );

  const allReviews = useMemo(() => {
    const rows: { itemId: string; itemName: string; review: MenuItemReview }[] = [];
    for (const item of menuData?.items || []) {
      for (const review of item.reviews || []) {
        rows.push({ itemId: item.id, itemName: item.itemName, review });
      }
    }
    return rows.sort((a, b) => b.review.createdAt.localeCompare(a.review.createdAt));
  }, [menuData]);

  const exportCsv = () => {
    if (!ordersData || ordersData.orders.length === 0) {
      showToast("No orders to export yet.", "info");
      return;
    }
    downloadCsv(`pizzahub-orders-${todayIso()}.csv`, [
      ["Order ID", "Status", "Customer", "Items", "Quantity", "Total (USD)", "Payment", "Delivery Date", "Address", "Created At"],
      ...ordersData.orders.map((o) => [
        o.id,
        o.status,
        o.customer?.name || o.customerId,
        o.items?.length ? o.items.map((l) => `${l.itemName} x${l.quantity}`).join("; ") : o.item?.itemName || "Menu Item",
        o.quantity ?? o.items?.reduce((s, l) => s + l.quantity, 0) ?? 1,
        orderAmount(o).toFixed(2),
        o.paymentStatus === "collected" ? "COD Collected" : "COD Pending",
        o.deliveryDate,
        o.deliveryAddress,
        o.createdAt,
      ]),
    ]);
    showToast("Orders exported as CSV.", "success");
  };

  const exportMenuCsv = () => {
    const items = menuData?.items || [];
    if (items.length === 0) {
      showToast("No menu items to export yet.", "info");
      return;
    }
    downloadCsv(`pizzahub-menu-${todayIso()}.csv`, [
      ["Item ID", "Name", "Category", "Price", "Status", "Rating", "Rating Count", "Vegetarian", "Spicy", "Calories", "Allergens", "Ingredients", "Option Groups", "Sold Out Dates", "Created At"],
      ...items.map((i) => [
        i.id,
        i.itemName,
        i.category,
        i.price.toFixed(2),
        i.status,
        i.rating ?? 0,
        i.ratingCount ?? 0,
        i.isVegetarian ? "Yes" : "No",
        i.isSpicy ? "Yes" : "No",
        i.calories ?? "",
        (i.allergens || []).join("; "),
        (i.ingredients || []).join("; "),
        (i.options || []).map((g) => `${g.name} (${g.choices.map((c) => c.label).join("/")})`).join("; "),
        (i.soldOutDates || []).join("; "),
        i.createdAt,
      ]),
    ]);
    showToast("Menu exported as CSV.", "success");
  };

  const exportReviewsCsv = () => {
    if (allReviews.length === 0) {
      showToast("No customer reviews to export yet.", "info");
      return;
    }
    downloadCsv(`pizzahub-reviews-${todayIso()}.csv`, [
      ["Review ID", "Dish", "Customer", "Rating", "Comment", "Verified", "Your Reply", "Created At"],
      ...allReviews.map(({ itemId, itemName, review }) => [
        review.id,
        itemName,
        review.customerName || itemId,
        review.rating,
        review.comment,
        review.verified ? "Yes" : "No",
        review.vendorReply?.text || "",
        review.createdAt,
      ]),
    ]);
    showToast("Reviews exported as CSV.", "success");
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runBulkAction = async (action: "activate" | "deactivate" | "delete") => {
    if (selectedItemIds.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const res = await apiFetch<{ updated?: number; skipped?: number }>("/api/menu/vendor/bulk-action", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({ ids: selectedItemIds, action }),
      });
      showToast(
        `${action === "delete" ? "Deleted" : action === "activate" ? "Activated" : "Deactivated"} ${res.updated ?? selectedItemIds.length} item(s)${res.skipped ? ` · ${res.skipped} skipped` : ""}.`,
        "success"
      );
      setSelectedItemIds([]);
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Bulk action failed.", "error");
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleSoldOutToday = async (item: MenuItem) => {
    const today = todayIso();
    const current = item.soldOutDates || [];
    const next = current.includes(today) ? current.filter((d) => d !== today) : [...current, today];
    setSoldOutBusyId(item.id);
    try {
      await apiFetch(`/api/menu/vendor/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ soldOutDates: next }),
      });
      showToast(
        next.includes(today) ? `${item.itemName} marked sold out for today.` : `${item.itemName} is back on today's menu.`,
        "success"
      );
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update sold-out status.", "error");
    } finally {
      setSoldOutBusyId(null);
    }
  };

  const submitReviewReply = async (itemId: string, reviewId: string) => {
    const text = (replyDrafts[reviewId] || "").trim();
    if (!text) {
      showToast("Write a short reply first.", "info");
      return;
    }
    setReplyBusyId(reviewId);
    try {
      await apiFetch(`/api/menu/${encodeURIComponent(itemId)}/reviews/${encodeURIComponent(reviewId)}/reply`, {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({ text }),
      });
      showToast("Reply posted to the customer review.", "success");
      setReplyDrafts((d) => ({ ...d, [reviewId]: "" }));
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not post reply.", "error");
    } finally {
      setReplyBusyId(null);
    }
  };

  const isPremium = (subData?.subscriptionPlan || ms?.subscriptionPlan) === "premium";

  return (
    <DashboardShell
      requiredRole="vendor"
      title="Vendor Studio"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "menu", label: "My Menu Items", icon: Pizza },
        { id: "add", label: "Add Menu Item", icon: PlusCircle },
        { id: "orders", label: "Customer Orders", icon: ClipboardList, badge: os?.pendingOrders },
        { id: "reviews", label: "Reviews", icon: MessageSquare, badge: pendingReviewCount },
        { id: "storefront", label: "Storefront", icon: Store },
        { id: "subscription", label: "Subscription", icon: Crown },
        { id: "profile", label: "Profile Settings", icon: Settings },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Vendor Overview</h1>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                Live performance for your kitchen — orders, revenue, COD collection, and top dishes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => loadAll(true)} loading={refreshing}>
                {!refreshing && <RefreshCw className="w-3.5 h-3.5" />} Refresh
              </Button>
              <Button onClick={() => setActiveTab("add")}>
                <PlusCircle className="w-4 h-4" /> Add New Dish
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Active Items", val: `${ms?.activeItems ?? 0}${ms?.maxActiveItems ? ` / ${ms.maxActiveItems}` : ""}`, icon: Pizza, tone: "text-[var(--color-primary)] bg-[var(--color-primary-soft)]" },
                  { label: "Pending Orders", val: os?.pendingOrders ?? 0, icon: Clock, tone: "text-[var(--color-warning)] bg-[var(--color-warning-bg)]" },
                  { label: "Accepted Revenue", val: formatCurrency(analytics?.acceptedRevenue ?? 0), icon: TrendingUp, tone: "text-[var(--color-success)] bg-[var(--color-success-bg)]" },
                  { label: "Acceptance Rate", val: `${analytics?.acceptanceRate ?? 0}%`, icon: Check, tone: "text-[var(--color-info)] bg-[var(--color-info-bg)]" },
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
                      <p className="mt-2 font-mono-tabular text-2xl font-bold truncate">{c.val}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Avg Order Value", val: formatCurrency(analytics?.avgOrderValue ?? 0), sub: `Last ${vendorRange} days`, icon: Receipt, tone: "text-[var(--color-primary)] bg-[var(--color-primary-soft)]" },
                  { label: "Repeat Customers", val: `${analytics?.repeatCustomerRate ?? 0}%`, sub: `${analytics?.repeatCustomers ?? 0} of ${analytics?.uniqueCustomers ?? 0} customers`, icon: Repeat, tone: "text-[var(--color-success)] bg-[var(--color-success-bg)]" },
                  { label: "Cancellation Rate", val: `${analytics?.cancellationRate ?? 0}%`, sub: "Customer-cancelled share", icon: Percent, tone: "text-[var(--color-danger)] bg-[var(--color-danger-bg)]" },
                  { label: "Peak Hour", val: analytics?.peakHours?.[0]?.label || "—", sub: analytics?.peakHours?.[0] ? `${analytics.peakHours[0].orders} orders` : "No orders yet", icon: Users, tone: "text-[var(--color-info)] bg-[var(--color-info-bg)]" },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <Card key={c.label} className="p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-[var(--color-ink-muted)]">{c.label}</p>
                        <span className={cn("w-8 h-8 rounded-xl flex items-center justify-center", c.tone)}>
                          <Icon className="w-4 h-4" />
                        </span>
                      </div>
                      <p className="mt-2 font-mono-tabular text-xl sm:text-2xl font-bold truncate">{c.val}</p>
                      <p className="text-[11px] text-[var(--color-ink-muted)] mt-1 truncate">{c.sub}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <Card className="xl:col-span-8 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold">Last {vendorRange} Days</h2>
                      <p className="text-xs text-[var(--color-ink-muted)]">Orders received and accepted revenue</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-0.5" role="group" aria-label="Analytics date range">
                        {([7, 30, 90] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            aria-pressed={vendorRange === r}
                            onClick={() => setVendorRange(r)}
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
                              vendorRange === r ? "gradient-primary text-white" : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                            )}
                          >
                            {r}d
                          </button>
                        ))}
                      </div>
                      <span className="hidden md:inline-flex items-center gap-1.5 text-xs">
                        <Wallet className="w-3.5 h-3.5 text-[var(--color-success)]" /> COD Collected {formatCurrency(analytics?.codCollected ?? 0)}
                      </span>
                    </div>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.daily?.length ? analytics.daily : [{ label: "—", orders: 0, revenue: 0 }]}>
                        <defs>
                          <linearGradient id="vendorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#C83222" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#C83222" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="vendorOrd" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D97706" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="label" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis yAxisId="left" allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis yAxisId="right" orientation="right" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${v}`} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area yAxisId="left" type="monotone" dataKey="orders" name="Orders" stroke="#D97706" strokeWidth={2} fill="url(#vendorOrd)" isAnimationActive={false} />
                        <Area yAxisId="right" type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#C83222" strokeWidth={2} fill="url(#vendorRev)" isAnimationActive={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="xl:col-span-4 p-6 flex flex-col">
                  <h2 className="font-display text-lg font-semibold mb-1">Top Dishes</h2>
                  <p className="text-xs text-[var(--color-ink-muted)] mb-4">By quantity ordered across all requests</p>
                  {analytics?.topItems?.length ? (
                    <div className="space-y-3 flex-1">
                      {analytics.topItems.map((t, idx) => (
                        <div key={t.itemId} className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{t.name}</p>
                            <p className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">
                              {t.quantity} ordered · {formatCurrency(t.revenue)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-6">
                      <Star className="w-7 h-7 text-[var(--color-ink-muted)]" />
                      <p className="text-sm text-[var(--color-ink-muted)]">Order insights will appear here once customers start ordering.</p>
                    </div>
                  )}
                </Card>
              </div>

              <Card className="p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Kitchen Activity Snapshot</h2>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="name" stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" fill="#D97706" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <Card className="xl:col-span-12 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-display text-lg font-semibold">Peak Ordering Hours</h2>
                    <p className="text-xs text-[var(--color-ink-muted)]">Order volume by hour of day (Asia/Dhaka) · last {vendorRange} days</p>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.hourly?.length ? analytics.hourly : Array.from({ length: 24 }, (_, h) => ({ hour: h, label: `${String(h).padStart(2, "0")}:00`, orders: 0 }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="label" stroke="#78716C" fontSize={10} interval={2} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="orders" name="Orders" fill="#C83222" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "menu" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">My Menu Items</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                {isPremium
                  ? "Premium kitchen · unlimited active dishes."
                  : `Free plan · ${ms?.activeItems ?? 0} of 3 active dishes used.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportMenuCsv}>
                <Download className="w-3.5 h-3.5" /> Export Menu CSV
              </Button>
              <Button size="sm" onClick={() => setActiveTab("add")}>
                <PlusCircle className="w-3.5 h-3.5" /> Add New Dish
              </Button>
            </div>
          </div>

          {(menuData?.items.length || 0) > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="accent-[var(--color-primary)] w-4 h-4"
                  checked={selectedItemIds.length > 0 && selectedItemIds.length === (menuData?.items.length || 0)}
                  onChange={(e) =>
                    setSelectedItemIds(e.target.checked ? (menuData?.items || []).map((i) => i.id) : [])
                  }
                />
                {selectedItemIds.length > 0 ? `${selectedItemIds.length} selected` : "Select all"}
              </label>
              {selectedItemIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 ml-auto">
                  <Button variant="success" size="sm" loading={bulkBusy} onClick={() => runBulkAction("activate")}>
                    <Power className="w-3.5 h-3.5" /> Activate
                  </Button>
                  <Button variant="outline" size="sm" loading={bulkBusy} onClick={() => runBulkAction("deactivate")}>
                    <Power className="w-3.5 h-3.5" /> Deactivate
                  </Button>
                  <Button variant="danger" size="sm" loading={bulkBusy} onClick={() => runBulkAction("delete")}>
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-2xl" />
              ))}
            </div>
          ) : !menuData?.items.length ? (
            <EmptyState
              icon={<Pizza className="w-5 h-5" />}
              title="No dishes yet"
              description="Submit your first dish. New items always start as Pending until an Admin approves them."
              action={<Button size="sm" onClick={() => setActiveTab("add")}>Add First Dish</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {menuData.items.map((item) => {
                const soldOutToday = (item.soldOutDates || []).includes(todayIso());
                const checked = selectedItemIds.includes(item.id);
                return (
                <Card key={item.id} className={cn("overflow-hidden flex flex-col transition-shadow", checked && "ring-2 ring-[var(--color-primary)]")}>
                  <div className="relative h-36 bg-[var(--color-surface-subtle)]">
                    {item.images?.[0] ? (
                      <img src={item.images[0]} alt={item.itemName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--color-ink-muted)]">
                        <ImageIcon className="w-7 h-7" />
                      </div>
                    )}
                    <label className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectItem(item.id)}
                        aria-label={`Select ${item.itemName}`}
                        className="accent-[var(--color-primary)] w-4 h-4 rounded bg-white/90"
                      />
                      <StatusBadge status={item.status} />
                    </label>
                    <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1.5">
                      <FavoritelessPrice price={item.price} />
                      {soldOutToday && (
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-[var(--color-danger)] text-white shadow">
                          <CalendarX className="w-3 h-3" /> Sold out today
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                      <span className="truncate">{item.category}</span>
                      <RatingStars value={item.rating || 0} count={item.ratingCount || 0} size="xs" />
                    </div>
                    <h3 className="font-display text-lg font-semibold leading-snug">{item.itemName}</h3>
                    <p className="text-xs text-[var(--color-ink-muted)] line-clamp-2">{item.description}</p>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {item.prepTimeMinutes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)]">
                          <Clock className="w-3 h-3" /> {item.prepTimeMinutes} min
                        </span>
                      )}
                      {item.isVegetarian && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-herb-soft)] text-[var(--color-herb)]">
                          <Leaf className="w-3 h-3" /> Veg
                        </span>
                      )}
                      {item.isSpicy && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-danger-bg)] text-[var(--color-danger)]">
                          <Flame className="w-3 h-3" /> Spicy
                        </span>
                      )}
                      {(item.options?.length || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                          {(item.options || []).length} option group{(item.options || []).length === 1 ? "" : "s"}
                        </span>
                      )}
                      {(item.reviews?.length || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)]">
                          <MessageSquare className="w-3 h-3" /> {item.reviews!.length}
                        </span>
                      )}
                    </div>
                    {item.status === "rejected" && item.moderationNote && (
                      <div className="flex items-start gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-2.5 text-[11px] text-[var(--color-danger)]">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span><strong>Admin note:</strong> {item.moderationNote}</span>
                      </div>
                    )}
                    {item.status === "pending" && (
                      <p className="text-[11px] text-[var(--color-warning)]">Awaiting Admin review before customers can see it.</p>
                    )}
                    <div className="mt-auto pt-3 flex flex-wrap gap-1.5">
                      {(item.status === "approved" || item.status === "inactive") && (
                        <Button
                          variant={item.status === "approved" ? "outline" : "success"}
                          size="sm"
                          loading={statusBusyId === item.id}
                          onClick={() => toggleAvailability(item)}
                        >
                          {item.status === "approved" ? <><Power className="w-3.5 h-3.5" /> Deactivate</> : <><Power className="w-3.5 h-3.5" /> Activate</>}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </Button>
                      {item.status === "approved" && (
                        <Button
                          variant={soldOutToday ? "success" : "outline"}
                          size="sm"
                          loading={soldOutBusyId === item.id}
                          onClick={() => toggleSoldOutToday(item)}
                        >
                          <CalendarX className="w-3.5 h-3.5" /> {soldOutToday ? "Back Today" : "Sold Out Today"}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => duplicateItem(item)}>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "add" && (
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Add Menu Item</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Every new dish starts in Pending and goes live after Admin approval.
              </p>
            </div>
            {(itemName || description || price || images.length > 0) && (
              <Button variant="ghost" size="sm" onClick={resetAddForm}>
                <RotateCcw className="w-3.5 h-3.5" /> Clear form
              </Button>
            )}
          </div>
          <Card className="p-6">
            <form onSubmit={handleCreate} className="space-y-4">
              <FormField id="v-name" label="Item Name" required>
                <Input id="v-name" required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Truffle Mushroom Pizza" />
              </FormField>
              <FormField id="v-cat" label="Category" required hint="Choose from the 6 official PizzaHub categories.">
                <Select id="v-cat" value={category} onChange={(e) => setCategory(e.target.value as PizzaCategory)}>
                  {PIZZA_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </FormField>
              <FormField id="v-desc" label="Description" required hint="Minimum 10 characters.">
                <Textarea id="v-desc" rows={3} required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Wood-fired crust, earthy mushrooms, mozzarella…" />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField id="v-price" label="Price ($)" required>
                  <Input id="v-price" type="number" step="0.01" min="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
                </FormField>
                <FormField id="v-loc" label="Location" required>
                  <Input id="v-loc" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Downtown" />
                </FormField>
                <FormField id="v-prep" label="Prep Time (min)" hint="5–180 minutes">
                  <Input id="v-prep" type="number" min="5" max="180" value={prepTimeMinutes} onChange={(e) => setPrepTimeMinutes(e.target.value)} placeholder="25" />
                </FormField>
              </div>

              <div className="flex flex-wrap gap-3">
                <label className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors",
                  isVegetarian ? "border-[var(--color-herb)] bg-[var(--color-herb-soft)] text-[var(--color-herb)]" : "border-[var(--color-border)] text-[var(--color-ink-secondary)]"
                )}>
                  <input type="checkbox" checked={isVegetarian} onChange={(e) => setIsVegetarian(e.target.checked)} className="accent-current w-3.5 h-3.5" />
                  <Leaf className="w-3.5 h-3.5" /> Vegetarian
                </label>
                <label className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors",
                  isSpicy ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]" : "border-[var(--color-border)] text-[var(--color-ink-secondary)]"
                )}>
                  <input type="checkbox" checked={isSpicy} onChange={(e) => setIsSpicy(e.target.checked)} className="accent-current w-3.5 h-3.5" />
                  <Flame className="w-3.5 h-3.5" /> Spicy
                </label>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-secondary)] mb-1.5">Dish Photos (ImgBB) <span className="text-[var(--color-primary)]">*</span></p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {images.map((url, i) => (
                    <div key={url} className="relative w-20 h-16 rounded-xl overflow-hidden border border-[var(--color-border)] group">
                      <img src={url} alt={`Dish image ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove image"
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <label className="flex flex-col items-center gap-2 border-2 border-dashed border-[var(--color-border-strong)] rounded-xl p-5 cursor-pointer hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors">
                  <Upload className="w-5 h-5 text-[var(--color-ink-muted)]" />
                  <span className="text-sm font-medium">{uploading ? "Uploading to ImgBB..." : images.length >= 5 ? "Maximum 5 images attached" : `Upload Dish Image via ImgBB (${images.length}/5)`}</span>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">JPEG, PNG, WEBP or GIF · up to 5 MB</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImgUpload} disabled={uploading || images.length >= 5} className="hidden" />
                </label>
              </div>

              <MenuOptionsEditor groups={addOptions} onChange={setAddOptions} />
              <DishExtrasFields value={addExtras} onChange={setAddExtras} />

              <Button type="submit" loading={creating} disabled={uploading || images.length === 0} className="w-full">
                Submit for Admin Approval
              </Button>
            </form>
          </Card>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Orders</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Accept or reject pending requests. Pending orders auto-refresh every 25 seconds with a sound alert for new orders.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => loadAll(true)} loading={refreshing}>
                {!refreshing && <RefreshCw className="w-3.5 h-3.5" />} Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <Download className="w-3.5 h-3.5" /> Export CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ORDER_FILTERS.map((f) => {
              const count =
                f.key === "all"
                  ? ordersData?.orders.length || 0
                  : (ordersData?.orders || []).filter((o) => o.status === f.key).length;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setOrderFilter(f.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                    orderFilter === f.key
                      ? "gradient-primary text-white border-transparent shadow-md"
                      : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                  )}
                >
                  {f.label}
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", orderFilter === f.key ? "bg-white/20" : "bg-[var(--color-surface-muted)]")}>{count}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
            </div>
          ) : !ordersData?.orders.length ? (
            <EmptyState title="No Incoming Orders Yet" description="When customers place Cash on Delivery requests, they will appear here in real time." />
          ) : filteredOrders.length === 0 ? (
            <EmptyState
              title={`No ${orderFilter} orders`}
              description="Try a different status filter."
              action={<Button size="sm" variant="outline" onClick={() => setOrderFilter("all")}>Show All Orders</Button>}
            />
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <Card key={order.id} className="p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={order.item?.images?.[0] || order.items?.[0]?.image || "/images/hero_artisan_pizza_1796964880318.webp"}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)] shrink-0 hidden sm:block"
                    />
                    <div className="space-y-1 min-w-0">
                      <p className="font-semibold">
                        {order.item?.itemName || order.items?.[0]?.itemName || "Menu Item"} × {order.quantity ?? 1} ·{" "}
                        <span className="font-mono-tabular">{formatCurrency(orderAmount(order))}</span>{" "}
                        · {order.customer?.name}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {order.deliveryDate} · {order.deliveryAddress}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Payment: Cash on Delivery (COD) · {order.paymentStatus === "collected" ? "Collected" : "Pending Collection"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={order.status} />
                        <span className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                      Timeline
                    </Button>
                    {order.status === "accepted" && order.paymentStatus !== "collected" && (
                      <Button size="sm" variant="outline" onClick={() => markCodCollected(order.id)}>
                        Mark COD Collected
                      </Button>
                    )}
                    {order.status === "pending" && (
                      <>
                        <Button variant="success" size="sm" onClick={() => handleDecision(order.id, "accepted")}>
                          <Check className="w-3.5 h-3.5" /> Accept
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => { setRejectTarget(order); setRejectNote(""); }}>
                          <X className="w-3.5 h-3.5" /> Reject
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Reviews</h1>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                Reply to reviews on your dishes. One public reply per review builds trust with future customers.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={exportReviewsCsv}>
              <Download className="w-3.5 h-3.5" /> Export Reviews CSV
            </Button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
            </div>
          ) : allReviews.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="w-5 h-5" />}
              title="No reviews yet"
              description="When customers rate your approved dishes, their reviews will show up here for you to reply."
            />
          ) : (
            <div className="space-y-3">
              {allReviews.map(({ itemId, itemName, review }) => (
                <Card key={review.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">
                        {itemName} <span className="text-[var(--color-ink-muted)] font-normal">· by {review.customerName || "Customer"}</span>
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <RatingStars value={review.rating} count={0} size="xs" />
                        {review.verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--color-success-bg)] text-[var(--color-success)]">
                            <Check className="w-3 h-3" /> Verified order
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--color-ink-muted)] font-mono-tabular">{formatDateTime(review.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">{review.comment}</p>
                  {review.vendorReply ? (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--color-primary)] mb-1">Your reply · {formatDateTime(review.vendorReply.createdAt)}</p>
                      <p className="text-sm text-[var(--color-ink-secondary)]">{review.vendorReply.text}</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <FormField id={`reply-${review.id}`} label="Reply to this review" hint="Max 500 characters.">
                        <Textarea
                          id={`reply-${review.id}`}
                          rows={2}
                          maxLength={500}
                          value={replyDrafts[review.id] || ""}
                          onChange={(e) => setReplyDrafts((d) => ({ ...d, [review.id]: e.target.value }))}
                          placeholder="Thanks for the feedback! Hope to bake for you again soon."
                        />
                      </FormField>
                      <Button
                        size="sm"
                        loading={replyBusyId === review.id}
                        onClick={() => submitReviewReply(itemId, review.id)}
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Post Reply
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "storefront" && (
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Storefront</h1>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Tell your brand story, set opening hours, add delivery zones and publish promo codes customers can apply at checkout.
            </p>
          </div>
          <VendorStorefrontPanel />
        </div>
      )}

      {activeTab === "subscription" && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Subscription Plan</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 space-y-3">
              <div className="flex justify-between"><h2 className="font-display text-xl font-bold">Free Plan</h2>{subData?.subscriptionPlan === "free" && <StatusBadge status="active" />}</div>
              <p className="text-sm text-[var(--color-ink-muted)]">Up to 3 active menu items, vendor dashboard, and order management.</p>
            </Card>
            <Card className="p-6 space-y-4 border-2 border-[var(--color-primary)] relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-[var(--color-primary)]/10" aria-hidden="true" />
              <div className="flex justify-between"><h2 className="font-display text-xl font-bold">Premium Plan</h2>{subData?.subscriptionPlan === "premium" && <StatusBadge status="premium" />}</div>
              <p className="text-sm text-[var(--color-ink-muted)]">Unlimited active items, Premium badge, and featured placement. Verified via Stripe webhook.</p>
              {subData?.subscriptionPlan !== "premium" ? (
                <Button loading={checkoutBusy} onClick={handleUpgrade} className="w-full">Upgrade to Premium</Button>
              ) : (
                <p className="text-xs font-mono-tabular text-[var(--color-ink-muted)]">
                  {subData.subscriptionExpiresAt
                    ? `${subData.cancelAtPeriodEnd ? "Cancels on" : "Renews on"} ${formatDate(subData.subscriptionExpiresAt)}`
                    : "Active Premium subscription"}
                </p>
              )}
            </Card>
          </div>

          {subData && subData.transactions.length > 0 && (
            <Card className="p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold">Billing History</h3>
              <div className="divide-y divide-[var(--color-border)] text-sm">
                {subData.transactions.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs text-[var(--color-ink-muted)]">
                      {formatDate(tx.createdAt)} · <span className="capitalize">{tx.plan}</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular font-semibold">
                        {formatCurrency(tx.amount, tx.currency)}
                      </span>
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === "profile" && <ProfileSettingsPanel />}

      <OrderTimelineModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />

      {/* Reject order reason dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onClose={() => { if (!decisionBusy) { setRejectTarget(null); setRejectNote(""); } }}
        title="Reject Order Request"
        description={rejectTarget ? `Order ${rejectTarget.id} · ${rejectTarget.customer?.name || "Customer"}` : undefined}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-ink-secondary)]">
            Let the customer know why this order cannot be fulfilled. The note is shown in their order timeline.
          </p>
          <FormField id="reject-note" label="Rejection reason" hint="Max 300 characters. Optional but recommended.">
            <Textarea
              id="reject-note"
              rows={3}
              maxLength={300}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="e.g. Kitchen is fully booked for this delivery date, or out of stock."
            />
          </FormField>
          <div className="flex flex-wrap gap-1.5">
            {["Out of stock for this date", "Kitchen fully booked", "Delivery address outside our zone"].map((preset) => (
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
            <Button variant="outline" size="sm" disabled={decisionBusy} onClick={() => { setRejectTarget(null); setRejectNote(""); }}>
              Keep Pending
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={decisionBusy}
              onClick={() => rejectTarget && handleDecision(rejectTarget.id, "rejected", rejectNote)}
            >
              <X className="w-3.5 h-3.5" /> Reject Order
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Edit item dialog */}
      <Dialog
        open={Boolean(editTarget)}
        onClose={() => { if (!editBusy) setEditTarget(null); }}
        title="Edit Menu Item"
        description={editTarget ? `Current status: ${editTarget.status}` : undefined}
        size="lg"
      >
        {editTarget && (
          <form onSubmit={submitEdit} className="space-y-4">
            <div className="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3.5 py-2.5 text-xs text-[var(--color-warning)]">
              Changing the name, description, or price of an approved dish sends it back to Pending for Admin re-approval.
            </div>
            <FormField id="e-name" label="Item Name" required>
              <Input id="e-name" required minLength={2} maxLength={120} value={editForm.itemName} onChange={(e) => setEditForm((f) => ({ ...f, itemName: e.target.value }))} />
            </FormField>
            <FormField id="e-desc" label="Description" required>
              <Textarea id="e-desc" rows={3} required minLength={10} maxLength={1200} value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField id="e-price" label="Price ($)" required>
                <Input id="e-price" type="number" step="0.01" min="0.01" required value={editForm.price} onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))} />
              </FormField>
              <FormField id="e-loc" label="Location" required>
                <Input id="e-loc" required minLength={2} value={editForm.location} onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))} />
              </FormField>
              <FormField id="e-prep" label="Prep Time (min)">
                <Input id="e-prep" type="number" min="5" max="180" value={editForm.prepTimeMinutes} onChange={(e) => setEditForm((f) => ({ ...f, prepTimeMinutes: e.target.value }))} />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={editForm.isVegetarian} onChange={(e) => setEditForm((f) => ({ ...f, isVegetarian: e.target.checked }))} className="accent-[var(--color-primary)] w-4 h-4" />
                <Leaf className="w-3.5 h-3.5 text-[var(--color-herb)]" /> Vegetarian
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={editForm.isSpicy} onChange={(e) => setEditForm((f) => ({ ...f, isSpicy: e.target.checked }))} className="accent-[var(--color-primary)] w-4 h-4" />
                <Flame className="w-3.5 h-3.5 text-[var(--color-danger)]" /> Spicy
              </label>
            </div>
            <div className="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3.5 py-2.5 text-xs text-[var(--color-warning)]">
              Changing option groups, nutrition, allergens or ingredients also requires Admin re-approval. Sold-out dates do not.
            </div>
            <MenuOptionsEditor groups={editOptions} onChange={setEditOptions} />
            <DishExtrasFields value={editExtras} onChange={setEditExtras} />
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" disabled={editBusy} onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={editBusy}><Check className="w-3.5 h-3.5" /> Save Changes</Button>
            </div>
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await apiFetch(`/api/menu/vendor/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE", requireAuth: true });
            showToast("Item deleted.", "success");
            setDeleteTarget(null);
            await loadAll(true);
          } catch (err) {
            showToast(err instanceof ApiError ? err.message : "Delete failed.", "error");
          } finally {
            setDeleting(false);
          }
        }}
        title="Delete Menu Item?"
        description={`Delete "${deleteTarget?.itemName}"? Customers will no longer see it.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
      />
    </DashboardShell>
  );
}

function FavoritelessPrice({ price }: { price: number }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold font-mono-tabular bg-black/65 text-white backdrop-blur-sm">
      {formatCurrency(price)}
    </span>
  );
}
