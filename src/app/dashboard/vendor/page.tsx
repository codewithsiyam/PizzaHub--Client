"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, Pizza, PlusCircle, ClipboardList, Crown, Settings, Upload, Trash2, Check, X } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/format";
import { PIZZA_CATEGORIES, type MenuItem, type Order, type PizzaCategory, type Transaction } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { OrderTimelineModal } from "@/components/dashboard/OrderTimelineModal";
import { Button, Card, ConfirmDialog, EmptyState, FormField, Input, Select, StatusBadge, Textarea } from "@/components/ui/primitives";

interface VendorMenuRes {
  items: MenuItem[];
  stats: { totalItems: number; activeItems: number; pendingItems: number; inactiveItems: number; subscriptionPlan: "free" | "premium"; maxActiveItems: number | null };
}
interface VendorOrdersRes {
  orders: Order[];
  stats: { totalOrders: number; pendingOrders: number; acceptedOrders: number; rejectedOrders: number };
}
interface SubRes {
  subscriptionPlan: "free" | "premium";
  subscriptionExpiresAt: string | null;
  cancelAtPeriodEnd: boolean;
  transactions: Transaction[];
}

export default function VendorDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [menuData, setMenuData] = useState<VendorMenuRes | null>(null);
  const [ordersData, setOrdersData] = useState<VendorOrdersRes | null>(null);
  const [subData, setSubData] = useState<SubRes | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  // Add item form
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<PizzaCategory>("Classic Pizzas");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [m, o, s] = await Promise.all([
        apiFetch<VendorMenuRes>("/api/menu/vendor/mine", { requireAuth: true }),
        apiFetch<VendorOrdersRes>("/api/orders/vendor", { requireAuth: true }),
        apiFetch<SubRes>("/api/subscriptions/status", { requireAuth: true }),
      ]);
      setMenuData(m);
      setOrdersData(o);
      setSubData(s);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to load vendor dashboard.", "error");
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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
      setImages((prev) => [...prev, res.url]);
      showToast("Uploaded to ImgBB.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "ImgBB upload failed.", "error");
    } finally {
      setUploading(false);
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
      await apiFetch("/api/menu/vendor", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({ itemName, category, description, price: Number(price), location, images }),
      });
      showToast("Dish submitted with Pending status for Admin approval.", "success");
      setItemName("");
      setDescription("");
      setPrice("");
      setLocation("");
      setImages([]);
      setActiveTab("menu");
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to create item.", "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDecision = async (orderId: string, status: "accepted" | "rejected") => {
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ status }),
      });
      showToast(`Order ${status}.`, "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to update order.", "error");
    }
  };

  const markCodCollected = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/payment-collected`, {
        method: "PATCH",
        requireAuth: true,
      });
      showToast("Marked Cash on Delivery as collected.", "success");
      await loadAll();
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
  const chartData = [
    { name: "Active", count: ms?.activeItems || 0 },
    { name: "Pending", count: ms?.pendingItems || 0 },
    { name: "Pending Orders", count: os?.pendingOrders || 0 },
    { name: "Accepted Orders", count: os?.acceptedOrders || 0 },
  ];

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
        { id: "subscription", label: "Subscription", icon: Crown },
        { id: "profile", label: "Profile Settings", icon: Settings },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Vendor Overview</h1>
            <Button onClick={() => setActiveTab("add")}>Add New Dish</Button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Total Items", val: ms?.totalItems ?? 0 },
              { label: "Active Items", val: ms?.activeItems ?? 0 },
              { label: "Pending Orders", val: os?.pendingOrders ?? 0 },
              { label: "Accepted Orders", val: os?.acceptedOrders ?? 0 },
              { label: "Plan", val: (subData?.subscriptionPlan || "free").toUpperCase() },
            ].map((c) => (
              <Card key={c.label} className="p-5">
                <p className="text-xs text-[var(--color-ink-muted)]">{c.label}</p>
                <p className="mt-2 font-mono-tabular text-2xl font-bold">{c.val}</p>
              </Card>
            ))}
          </div>
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold mb-4">Kitchen Activity</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#78716C" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#D97706" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "menu" && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">My Menu Items</h1>
          {!menuData?.items.length ? (
            <EmptyState title="No dishes yet" action={<Button size="sm" onClick={() => setActiveTab("add")}>Add First Dish</Button>} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {menuData.items.map((item) => (
                <Card key={item.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--color-ink-muted)]">{item.category}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 className="font-display text-lg font-semibold">{item.itemName}</h3>
                  <p className="font-mono-tabular font-bold text-[var(--color-primary)]">{formatCurrency(item.price)}</p>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "add" && (
        <div className="max-w-2xl space-y-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Add Menu Item</h1>
          <Card className="p-6">
            <form onSubmit={handleCreate} className="space-y-4">
              <FormField id="v-name" label="Item Name" required>
                <Input id="v-name" required value={itemName} onChange={(e) => setItemName(e.target.value)} />
              </FormField>
              <FormField id="v-cat" label="Category" required>
                <Select id="v-cat" value={category} onChange={(e) => setCategory(e.target.value as PizzaCategory)}>
                  {PIZZA_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </FormField>
              <FormField id="v-desc" label="Description" required>
                <Textarea id="v-desc" rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField id="v-price" label="Price ($)" required>
                  <Input id="v-price" type="number" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
                </FormField>
                <FormField id="v-loc" label="Location" required>
                  <Input id="v-loc" required value={location} onChange={(e) => setLocation(e.target.value)} />
                </FormField>
              </div>
              <label className="flex flex-col items-center gap-2 border-2 border-dashed border-[var(--color-border-strong)] rounded-xl p-5 cursor-pointer">
                <Upload className="w-5 h-5 text-[var(--color-ink-muted)]" />
                <span className="text-sm font-medium">{uploading ? "Uploading to ImgBB..." : "Upload Dish Image via ImgBB"}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImgUpload} className="hidden" />
              </label>
              {images.length > 0 && <p className="text-xs text-[var(--color-success)]">{images.length} ImgBB image(s) attached.</p>}
              <Button type="submit" loading={creating} disabled={uploading} className="w-full">Submit for Admin Approval</Button>
            </form>
          </Card>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Orders</h1>
          {!ordersData?.orders.length ? (
            <EmptyState title="No Incoming Orders Yet" />
          ) : (
            <div className="space-y-3">
              {ordersData.orders.map((order) => (
                <Card key={order.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {order.item?.itemName} × {order.quantity ?? 1} ·{" "}
                      <span className="font-mono-tabular">
                        {formatCurrency(order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1))}
                      </span>{" "}
                      · {order.customer?.name}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{order.deliveryDate} · {order.deliveryAddress}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">Payment: Cash on Delivery (COD) · {order.paymentStatus === "collected" ? "Collected" : "Pending Collection"}</p>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>Timeline</Button>
                    {order.status === "accepted" && order.paymentStatus !== "collected" && (
                      <Button size="sm" variant="outline" onClick={() => markCodCollected(order.id)}>
                        Mark COD Collected
                      </Button>
                    )}
                    {order.status === "pending" && (
                      <>
                        <Button variant="success" size="sm" onClick={() => handleDecision(order.id, "accepted")}><Check className="w-3.5 h-3.5" /> Accept</Button>
                        <Button variant="danger" size="sm" onClick={() => handleDecision(order.id, "rejected")}><X className="w-3.5 h-3.5" /> Reject</Button>
                      </>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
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
            <Card className="p-6 space-y-4 border-2 border-[var(--color-primary)]">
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
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await apiFetch(`/api/menu/vendor/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE", requireAuth: true });
          showToast("Item deleted.", "success");
          setDeleteTarget(null);
          await loadAll();
        }}
        title="Delete Menu Item?"
        description={`Delete "${deleteTarget?.itemName}"?`}
        confirmLabel="Delete"
        destructive
      />
    </DashboardShell>
  );
}
