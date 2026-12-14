"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, ShoppingBag, Settings, Eye, XCircle } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/format";
import type { Order } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { OrderTimelineModal } from "@/components/dashboard/OrderTimelineModal";
import { Button, Card, ConfirmDialog, EmptyState, StatusBadge } from "@/components/ui/primitives";

interface CustomerOrdersRes {
  orders: Order[];
  stats: { totalOrders: number; pendingOrders: number; acceptedOrders: number; rejectedOrders: number; cancelledOrders: number };
}

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState<CustomerOrdersRes | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<CustomerOrdersRes>("/api/orders/customer", { requireAuth: true });
      setData(res);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to load orders.", "error");
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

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
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Cancel failed.", "error");
    } finally {
      setCancelling(false);
    }
  };

  const s = data?.stats || { totalOrders: 0, pendingOrders: 0, acceptedOrders: 0, rejectedOrders: 0, cancelledOrders: 0 };
  const chartData = [
    { name: "Pending", count: s.pendingOrders },
    { name: "Accepted", count: s.acceptedOrders },
    { name: "Rejected", count: s.rejectedOrders },
    { name: "Cancelled", count: s.cancelledOrders },
  ];

  return (
    <DashboardShell
      requiredRole="customer"
      title="Customer Dashboard"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "orders", label: "My Orders", icon: ShoppingBag, badge: s.pendingOrders },
        { id: "profile", label: "Profile Settings", icon: Settings },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Overview</h1>
            <Button onClick={() => router.push("/browse-menu")}>Order More Pizza</Button>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: "Total Orders", val: s.totalOrders },
              { label: "Pending", val: s.pendingOrders },
              { label: "Accepted", val: s.acceptedOrders },
              { label: "Rejected", val: s.rejectedOrders },
            ].map((c) => (
              <Card key={c.label} className="p-5">
                <p className="text-xs text-[var(--color-ink-muted)]">{c.label}</p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold">{c.val}</p>
              </Card>
            ))}
          </div>
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold mb-4">Order Activity</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#78716C" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#C83222" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">My Orders</h1>
          {!data?.orders.length ? (
            <EmptyState title="No Orders Yet" description="Browse approved local pizzerias to submit your first order." />
          ) : (
            <div className="space-y-3">
              {data.orders.map((order) => (
                <Card key={order.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {order.item?.itemName || "Menu Item"} × {order.quantity ?? 1} ·{" "}
                      <span className="font-mono-tabular">
                        {formatCurrency(order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1))}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{order.vendor?.businessName} · Delivery {order.deliveryDate} · {order.deliveryAddress}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">Payment: Cash on Delivery (COD) · {order.paymentStatus === "collected" ? "Collected" : "Pending Collection"}</p>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                      <Eye className="w-3.5 h-3.5" /> Timeline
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
