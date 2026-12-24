"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, MapPin, Phone, Plus, Star, Trash2, User as UserIcon, Mail } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useToast } from "@/providers/AppProviders";
import { Button, Card, FormField, Input, StatusBadge } from "@/components/ui/primitives";
import type { AddressEntry, AppUser } from "@/types";
import { cn } from "@/lib/cn";

interface AddressDraft {
  id?: string;
  label: string;
  line: string;
  phone: string;
  isDefault: boolean;
}

const emptyDraft: AddressDraft = { label: "", line: "", phone: "", isDefault: false };

export function ProfileSettingsPanel() {
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [image, setImage] = useState(user?.image || "");
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [addresses, setAddresses] = useState<AddressEntry[]>(user?.addresses || []);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [draft, setDraft] = useState<AddressDraft>(emptyDraft);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch<{ user: AppUser }>("/api/profile", { requireAuth: true })
      .then((res) => {
        if (cancelled) return;
        const u = res.user;
        setName((prev) => prev || u.name || "");
        setImage((prev) => prev || u.image || "");
        setBusinessName((prev) => prev || u.businessName || "");
        setPhone(u.phone || "");
        setAddresses(u.addresses || []);
      })
      .catch(() => {
        // Older backend fallback: keep session values
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) return null;

  const saveAddressDraft = () => {
    const label = draft.label.trim();
    const line = draft.line.trim();
    if (!label) {
      setAddressError("Give this address a short label (e.g. Home, Office).");
      return;
    }
    if (line.length < 5) {
      setAddressError("Address must be at least 5 characters long.");
      return;
    }
    let next: AddressEntry[];
    if (editingIndex !== null) {
      next = addresses.map((a, idx) =>
        idx === editingIndex
          ? { ...a, label, line, phone: draft.phone.trim() || undefined }
          : a
      );
    } else {
      if (addresses.length >= 5) {
        setAddressError("You can save up to 5 delivery addresses.");
        return;
      }
      next = [
        ...addresses,
        {
          id: `addr_${Math.random().toString(36).slice(2, 10)}`,
          label,
          line,
          phone: draft.phone.trim() || undefined,
        },
      ];
    }
    if (draft.isDefault || next.length === 1) {
      const targetId = editingIndex !== null ? next[editingIndex].id : next[next.length - 1].id;
      next = next.map((a) => ({ ...a, isDefault: a.id === targetId }));
    }
    setAddresses(next);
    setDraft(emptyDraft);
    setEditingIndex(null);
    setAddressError(null);
    showToast("Address added to your address book. Remember to Save Changes.", "info");
  };

  const editAddress = (idx: number) => {
    const a = addresses[idx];
    setDraft({ id: a.id, label: a.label, line: a.line, phone: a.phone || "", isDefault: Boolean(a.isDefault) });
    setEditingIndex(idx);
    setAddressError(null);
  };

  const removeAddress = (idx: number) => {
    const next = addresses.filter((_, i) => i !== idx);
    if (next.length > 0 && !next.some((a) => a.isDefault)) {
      next[0] = { ...next[0], isDefault: true };
    }
    setAddresses(next);
    if (editingIndex === idx) {
      setDraft(emptyDraft);
      setEditingIndex(null);
    }
  };

  const makeDefault = (idx: number) => {
    setAddresses((prev) => prev.map((a, i) => ({ ...a, isDefault: i === idx })));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({
          name: name.trim(),
          image: image.trim(),
          businessName: user.role === "vendor" ? businessName.trim() : undefined,
          phone: phone.trim(),
          addresses: addresses.map((a) => ({
            id: a.id,
            label: a.label,
            line: a.line,
            phone: a.phone || undefined,
            isDefault: Boolean(a.isDefault),
          })),
        }),
      });
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewSrc = image.trim();

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Profile Settings</h2>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Update your display details, contact phone, and saved delivery addresses. Roles and
          subscription plans are server-verified and cannot be changed here.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4 pb-5 mb-5 border-b border-[var(--color-border)]">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={name || "Profile"}
              className="w-16 h-16 rounded-2xl object-cover border border-[var(--color-border)]"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span className="w-16 h-16 rounded-2xl gradient-primary text-white font-display text-2xl font-bold flex items-center justify-center shadow-[var(--shadow-glow)]">
              {(name || user.name || "U").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold truncate">{name || user.name}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <StatusBadge status={user.role} />
              {user.role === "vendor" && <StatusBadge status={user.subscriptionPlan || "free"} />}
              <span className="text-xs text-[var(--color-ink-muted)] inline-flex items-center gap-1 truncate">
                <Mail className="w-3 h-3" /> {user.email}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="prof-name" label="Full Name" required>
              <Input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            </FormField>
            <FormField id="prof-phone" label="Contact Phone" hint="Shown to kitchens for delivery coordination.">
              <div className="relative">
                <Phone className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 010 2030"
                  maxLength={30}
                  className="pl-10"
                />
              </div>
            </FormField>
          </div>

          {user.role === "vendor" && (
            <FormField id="prof-biz" label="Restaurant / Kitchen Name">
              <Input id="prof-biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </FormField>
          )}

          <FormField id="prof-img" label="Profile Image URL (Optional)">
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                id="prof-img"
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://..."
                className="pl-10"
              />
            </div>
          </FormField>

          {/* Address Book */}
          <div className="pt-5 border-t border-[var(--color-border)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[var(--color-primary)]" /> Delivery Address Book
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Save up to 5 addresses and pick one instantly at checkout.
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-[var(--color-ink-muted)]">{addresses.length}/5</span>
            </div>

            {addresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((a, idx) => (
                  <div
                    key={a.id}
                    className={cn(
                      "rounded-2xl border p-3.5 space-y-1.5 transition-colors",
                      a.isDefault
                        ? "border-[var(--color-primary)]/60 bg-[var(--color-primary-soft)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-subtle)]/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold truncate">{a.label}</p>
                      {a.isDefault && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--color-primary)]">
                          <Star className="w-3 h-3 fill-current" /> Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-secondary)] line-clamp-2">{a.line}</p>
                    {a.phone && <p className="text-[11px] text-[var(--color-ink-muted)]">{a.phone}</p>}
                    <div className="flex items-center gap-1.5 pt-1">
                      {!a.isDefault && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => makeDefault(idx)} className="h-7 px-2 text-[11px]">
                          Make default
                        </Button>
                      )}
                      <Button type="button" variant="ghost" size="sm" onClick={() => editAddress(idx)} className="h-7 px-2 text-[11px]">
                        Edit
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeAddress(idx)} className="h-7 px-2 text-[11px] text-[var(--color-danger)]">
                        <Trash2 className="w-3 h-3" /> Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--color-ink-muted)] rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-3">
                No saved addresses yet. Add your home or office below.
              </p>
            )}

            <div className="rounded-2xl border border-[var(--color-border)] p-4 space-y-3 bg-[var(--color-surface-subtle)]/40">
              <p className="text-xs font-semibold text-[var(--color-ink-secondary)]">
                {editingIndex !== null ? "Edit address" : "Add a new address"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  aria-label="Address label"
                  value={draft.label}
                  onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
                  placeholder="Label (Home, Office…)"
                  maxLength={40}
                />
                <Input
                  aria-label="Address phone"
                  value={draft.phone}
                  onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                  placeholder="Phone for this address (optional)"
                  maxLength={30}
                />
              </div>
              <Input
                aria-label="Full address"
                value={draft.line}
                onChange={(e) => setDraft((d) => ({ ...d, line: e.target.value }))}
                placeholder="Street, apartment, neighborhood, city"
                maxLength={300}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--color-ink-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isDefault}
                    onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))}
                    className="accent-[var(--color-primary)] w-4 h-4"
                  />
                  Use as default delivery address
                </label>
                <div className="flex gap-2">
                  {editingIndex !== null && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDraft(emptyDraft);
                        setEditingIndex(null);
                        setAddressError(null);
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button type="button" size="sm" onClick={saveAddressDraft}>
                    <Plus className="w-3.5 h-3.5" /> {editingIndex !== null ? "Update Address" : "Add Address"}
                  </Button>
                </div>
              </div>
              {addressError && (
                <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
                  {addressError}
                </p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--color-border)] flex items-center gap-3">
            <Button type="submit" loading={saving}>
              <CheckCircle2 className="w-4 h-4" /> Save Changes
            </Button>
            {loaded && <span className="text-[11px] text-[var(--color-ink-muted)]">Synced with your account</span>}
          </div>
        </form>
      </Card>
    </div>
  );
}
