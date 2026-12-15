"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, Users, Pizza, Receipt, Check, X, Trash2, Ban, Unlock } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { apiFetch, ApiError } from "@/lib/api/client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { AppUser, MenuItem, Order, Transaction } from "@/types";
import { useToast } from "@/providers/AppProviders";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button, Card, EmptyState, StatusBadge } from "@/components/ui/primitives";

interface AdminOverviewRes {
  stats: { totalUsers: number; totalVendors: number; totalCustomers: number; totalMenuItems: number; pendingMenuItems: number; totalTransactions: number };
  charts: { menuByCategory: { name: string; count: number }[]; ordersByStatus: { status: string; count: number }[] };
}

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState<AdminOverviewRes | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);

  const loadAll = useCallback(async () => {
    try {
      const [ov, u, m, o, t] = await Promise.all([
        apiFetch<AdminOverviewRes>("/api/admin/overview", { requireAuth: true }),
        apiFetch<{ users: AppUser[] }>("/api/admin/users", { requireAuth: true }),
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
      showToast(err instanceof ApiError ? err.message : "Failed to load admin console.", "error");
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleBlock = async (u: AppUser) => {
    await apiFetch(`/api/admin/users/${encodeURIComponent(u.id)}/block`, {
      method: "PATCH",
      requireAuth: true,
      body: JSON.stringify({ isBlocked: !u.isBlocked }),
    });
    showToast(u.isBlocked ? "User unblocked." : "User blocked.", "success");
    await loadAll();
  };

  const setMenuStatus = async (id: string, status: "approved" | "rejected") => {
    try {
      await apiFetch(`/api/admin/menu/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({ status }),
      });
      showToast(`Item marked ${status}.`, "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Update failed.", "error");
    }
  };

  const s = overview?.stats;

  return (
    <DashboardShell
      requiredRole="admin"
      title="Admin Console"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "users", label: "Manage Users", icon: Users },
        { id: "menu", label: "Manage Menu Items", icon: Pizza, badge: s?.pendingMenuItems },
        { id: "orders", label: "All Orders", icon: Receipt, badge: orders.length },
        { id: "transactions", label: "Transactions", icon: Receipt },
      ]}
    >
      {activeTab === "overview" && (
        <div className="space-y-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Platform Administration</h1>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Total Users", val: s?.totalUsers ?? 0 },
              { label: "Total Vendors", val: s?.totalVendors ?? 0 },
              { label: "Total Customers", val: s?.totalCustomers ?? 0 },
              { label: "Total Menu Items", val: s?.totalMenuItems ?? 0 },
              { label: "Pending Items", val: s?.pendingMenuItems ?? 0 },
              { label: "Total Transactions", val: s?.totalTransactions ?? 0 },
            ].map((c) => (
              <Card key={c.label} className="p-5">
                <p className="text-xs text-[var(--color-ink-muted)]">{c.label}</p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold">{c.val}</p>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Menu Items by Category</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview?.charts.menuByCategory || []}>
                    <XAxis dataKey="name" stroke="#78716C" fontSize={10} />
                    <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} />
                    <Tooltip />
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
                    <XAxis dataKey="status" stroke="#78716C" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#78716C" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#D97706" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Manage Users</h1>
          {users.map((u) => (
            <Card key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{u.name} <span className="text-xs text-[var(--color-ink-muted)]">({u.email})</span></p>
                <div className="flex gap-2 mt-1"><StatusBadge status={u.role} /><StatusBadge status={u.isBlocked ? "blocked" : "active"} /></div>
              </div>
              {u.role !== "admin" && (
                <Button variant={u.isBlocked ? "outline" : "danger"} size="sm" onClick={() => toggleBlock(u)}>
                  {u.isBlocked ? <><Unlock className="w-3.5 h-3.5" /> Unblock</> : <><Ban className="w-3.5 h-3.5" /> Block</>}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {activeTab === "menu" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Manage Menu Items</h1>
          {items.map((item) => (
            <Card key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{item.itemName} · <span className="font-mono-tabular">{formatCurrency(item.price)}</span></p>
                <p className="text-xs text-[var(--color-ink-muted)]">{item.category} · {item.location}</p>
                <div className="mt-1"><StatusBadge status={item.status} /></div>
              </div>
              <div className="flex gap-2">
                {item.status !== "approved" && <Button variant="success" size="sm" onClick={() => setMenuStatus(item.id, "approved")}><Check className="w-3.5 h-3.5" /> Approve</Button>}
                {item.status !== "rejected" && <Button variant="outline" size="sm" onClick={() => setMenuStatus(item.id, "rejected")}><X className="w-3.5 h-3.5" /> Reject</Button>}
                <Button variant="danger" size="sm" onClick={async () => { await apiFetch(`/api/admin/menu/${encodeURIComponent(item.id)}`, { method: "DELETE", requireAuth: true }); await loadAll(); }}><Trash2 className="w-3.5 h-3.5" /> Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === "orders" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Customer Orders (Read-Only)</h1>
          {!orders.length ? (
            <EmptyState title="No Customer Orders Yet" />
          ) : (
            orders.map((order) => (
              <Card key={order.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {order.item?.itemName || "Menu Item"} × {order.quantity ?? 1} ·{" "}
                    <span className="font-mono-tabular">
                      {formatCurrency(order.subtotal ?? (order.unitPrice ?? order.item?.price ?? 0) * (order.quantity ?? 1))}
                    </span>
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Customer: {order.customer?.name || order.customerId} · Kitchen: {order.vendor?.businessName || order.vendorId}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Delivery {order.deliveryDate} · COD ({order.paymentStatus === "collected" ? "Collected" : "Pending Collection"})
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === "transactions" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Transactions (Read-Only)</h1>
          {!txs.length ? (
            <EmptyState title="No Subscription Transactions Yet" />
          ) : (
            txs.map((tx) => (
              <Card key={tx.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{tx.vendor?.businessName || tx.vendor?.name || tx.vendorId} · {tx.plan}</p>
                  <p className="font-mono-tabular text-xs text-[var(--color-ink-muted)]">
                    {tx.id} · {formatDateTime(tx.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold">{formatCurrency(tx.amount, tx.currency)}</span>
                  <StatusBadge status={tx.status} />
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </DashboardShell>
  );
}
