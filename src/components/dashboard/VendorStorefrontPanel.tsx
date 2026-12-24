"use client";

import React, { useEffect, useState } from "react";
import { Store, Tag, Plus, Trash2, Save, Clock, Globe, Instagram, MapPin, Power } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useToast } from "@/providers/AppProviders";
import type { AppUser, VendorOffer } from "@/types";
import { Button, Card, FormField, Input, Skeleton, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface OfferDraft {
  id?: string;
  code: string;
  title: string;
  description: string;
  kind: "percent" | "flat";
  value: string;
  minSubtotal: string;
  active: boolean;
  expiresAt: string;
}

export function VendorStorefrontPanel() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [story, setStory] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");
  const [closedDays, setClosedDays] = useState<number[]>([]);
  const [deliveryZones, setDeliveryZones] = useState("");
  const [instagram, setInstagram] = useState("");
  const [autoAccept, setAutoAccept] = useState(false);
  const [offers, setOffers] = useState<OfferDraft[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ user: AppUser }>("/api/profile", { requireAuth: true })
      .then((res) => {
        if (cancelled) return;
        const u = res.user;
        setName(u.name || "");
        const sf = u.storefront || {};
        setTagline(sf.tagline || "");
        setStory(sf.story || "");
        setCoverImage(sf.coverImage || "");
        setOpenTime(sf.openTime || "");
        setCloseTime(sf.closeTime || "");
        setClosedDays(sf.closedDays || []);
        setDeliveryZones((sf.deliveryZones || []).join(", "));
        setInstagram(sf.instagram || "");
        setAutoAccept(Boolean(u.autoAcceptOrders));
        setOffers(
          (u.offers || []).map((o: VendorOffer) => ({
            id: o.id,
            code: o.code,
            title: o.title,
            description: o.description || "",
            kind: o.kind,
            value: String(o.value),
            minSubtotal: String(o.minSubtotal || 0),
            active: Boolean(o.active),
            expiresAt: o.expiresAt ? String(o.expiresAt).slice(0, 10) : "",
          }))
        );
      })
      .catch((err) => showToast(err instanceof ApiError ? err.message : "Could not load storefront.", "error"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const addOffer = () => {
    if (offers.length >= 5) {
      showToast("You can create up to 5 offers.", "info");
      return;
    }
    setOffers((prev) => [
      ...prev,
      { code: "", title: "", description: "", kind: "percent", value: "10", minSubtotal: "0", active: true, expiresAt: "" },
    ]);
  };

  const updateOffer = (idx: number, patch: Partial<OfferDraft>) => {
    setOffers((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  };

  const removeOffer = (idx: number) => {
    setOffers((prev) => prev.filter((_, i) => i !== idx));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    for (const o of offers) {
      if (!/^[A-Za-z0-9]{3,20}$/.test(o.code.trim())) {
        showToast("Offer codes must be 3–20 letters/numbers.", "error");
        return;
      }
      if (!o.title.trim() || !(Number(o.value) > 0)) {
        showToast("Each offer needs a title and a positive value.", "error");
        return;
      }
    }
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({
          name,
          storefront: {
            tagline: tagline.trim(),
            story: story.trim(),
            coverImage: coverImage.trim(),
            openTime,
            closeTime,
            closedDays,
            deliveryZones: deliveryZones
              .split(",")
              .map((z) => z.trim())
              .filter(Boolean)
              .slice(0, 10),
            instagram: instagram.trim(),
          },
          offers: offers.map((o) => ({
            ...(o.id ? { id: o.id } : {}),
            code: o.code.trim().toUpperCase(),
            title: o.title.trim(),
            description: o.description.trim(),
            kind: o.kind,
            value: Number(o.value),
            minSubtotal: Number(o.minSubtotal) || 0,
            active: o.active,
            expiresAt: o.expiresAt ? new Date(`${o.expiresAt}T23:59:59`).toISOString() : null,
          })),
          autoAcceptOrders: autoAccept,
        }),
      });
      showToast("Storefront settings saved.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not save storefront.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Storefront & Offers</h1>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Tell your kitchen&apos;s story, set opening hours, delivery zones, and create promo codes customers can redeem at checkout.
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
          <Store className="w-4 h-4 text-[var(--color-primary)]" /> Brand Story
        </h2>
        <FormField id="sf-tagline" label="Tagline" hint="Max 120 characters. Shown under your kitchen name.">
          <Input id="sf-tagline" maxLength={120} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Wood-fired Naples-style pizza since 2012" />
        </FormField>
        <FormField id="sf-story" label="Our Story" hint="Max 1000 characters.">
          <Textarea id="sf-story" rows={4} maxLength={1000} value={story} onChange={(e) => setStory(e.target.value)} placeholder="Tell customers about your kitchen, your dough, and what makes your pizza special…" />
        </FormField>
        <FormField id="sf-cover" label="Cover Image URL" hint="Optional https image URL for the storefront banner.">
          <Input id="sf-cover" type="url" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://i.ibb.co/…/cover.jpg" />
        </FormField>
        <FormField id="sf-ig" label="Instagram URL" hint="Optional link shown on your public storefront.">
          <Input id="sf-ig" type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/yourkitchen" />
        </FormField>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
          <Clock className="w-4 h-4 text-[var(--color-primary)]" /> Opening Hours & Delivery Zones
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="sf-open" label="Opening Time" hint="24-hour format (Asia/Dhaka)">
            <Input id="sf-open" type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} />
          </FormField>
          <FormField id="sf-close" label="Closing Time" hint="24-hour format (Asia/Dhaka)">
            <Input id="sf-close" type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} />
          </FormField>
        </div>
        <div>
          <p className="text-xs font-semibold text-[var(--color-ink-secondary)] mb-2">Closed Days</p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, idx) => {
              const active = closedDays.includes(idx);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setClosedDays((prev) => (active ? prev.filter((x) => x !== idx) : [...prev, idx]))}
                  className={cn(
                    "px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]"
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
        <FormField id="sf-zones" label="Delivery Zones" hint="Comma-separated neighbourhoods, up to 10.">
          <div className="relative">
            <MapPin className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input id="sf-zones" value={deliveryZones} onChange={(e) => setDeliveryZones(e.target.value)} placeholder="Downtown, Gulshan, Banani, Dhanmondi" className="pl-10" />
          </div>
        </FormField>
      </Card>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[var(--color-primary)]" /> Promo Offers & Coupons
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">Up to 5 offers. Customers enter the code at checkout.</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addOffer} disabled={offers.length >= 5}>
            <Plus className="w-3.5 h-3.5" /> Add Offer
          </Button>
        </div>
        {offers.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)] rounded-xl border border-dashed border-[var(--color-border-strong)] p-4 text-center">
            No offers yet. Create a promo code like SLICE10 for 10% off.
          </p>
        ) : (
          <div className="space-y-3">
            {offers.map((o, idx) => (
              <div key={idx} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-ink-secondary)]">Offer #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                      <input type="checkbox" checked={o.active} onChange={(e) => updateOffer(idx, { active: e.target.checked })} className="accent-[var(--color-primary)] w-3.5 h-3.5" />
                      Active
                    </label>
                    <button type="button" onClick={() => removeOffer(idx)} aria-label="Remove offer" className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormField id={`off-code-${idx}`} label="Code" required>
                    <Input id={`off-code-${idx}`} value={o.code} onChange={(e) => updateOffer(idx, { code: e.target.value.toUpperCase() })} maxLength={20} placeholder="SLICE10" className="font-mono uppercase" />
                  </FormField>
                  <FormField id={`off-title-${idx}`} label="Title" required>
                    <Input id={`off-title-${idx}`} value={o.title} onChange={(e) => updateOffer(idx, { title: e.target.value })} maxLength={80} placeholder="10% off all pizzas" />
                  </FormField>
                  <FormField id={`off-exp-${idx}`} label="Expires">
                    <Input id={`off-exp-${idx}`} type="date" value={o.expiresAt} onChange={(e) => updateOffer(idx, { expiresAt: e.target.value })} />
                  </FormField>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <FormField id={`off-kind-${idx}`} label="Type">
                    <select
                      id={`off-kind-${idx}`}
                      value={o.kind}
                      onChange={(e) => updateOffer(idx, { kind: e.target.value as "percent" | "flat" })}
                      className="w-full h-10 px-3 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm"
                    >
                      <option value="percent">Percent (%)</option>
                      <option value="flat">Flat ($)</option>
                    </select>
                  </FormField>
                  <FormField id={`off-val-${idx}`} label={o.kind === "percent" ? "Percent off" : "Amount off ($)"} required>
                    <Input id={`off-val-${idx}`} type="number" step="0.01" min="0.5" max={o.kind === "percent" ? 90 : 500} value={o.value} onChange={(e) => updateOffer(idx, { value: e.target.value })} />
                  </FormField>
                  <FormField id={`off-min-${idx}`} label="Min subtotal ($)">
                    <Input id={`off-min-${idx}`} type="number" step="0.01" min="0" value={o.minSubtotal} onChange={(e) => updateOffer(idx, { minSubtotal: e.target.value })} />
                  </FormField>
                  <FormField id={`off-desc-${idx}`} label="Description">
                    <Input id={`off-desc-${idx}`} value={o.description} onChange={(e) => updateOffer(idx, { description: e.target.value })} maxLength={160} placeholder="Optional short note" />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
          <Power className="w-4 h-4 text-[var(--color-primary)]" /> Order Handling
        </h2>
        <label className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] p-3.5 cursor-pointer">
          <input type="checkbox" checked={autoAccept} onChange={(e) => setAutoAccept(e.target.checked)} className="mt-0.5 accent-[var(--color-primary)] w-4 h-4" />
          <span>
            <span className="block text-sm font-semibold">Auto-accept incoming orders</span>
            <span className="block text-xs text-[var(--color-ink-muted)] mt-0.5">
              When enabled, new orders are accepted automatically and jump straight to the kitchen queue. Off by default so you stay in control.
            </span>
          </span>
        </label>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-[var(--color-ink-muted)] inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" /> Public storefront shows Open/Closed status based on Dhaka time.
          <Instagram className="w-3.5 h-3.5 ml-2" /> Instagram link optional.
        </p>
        <Button type="submit" loading={saving}>
          <Save className="w-4 h-4" /> Save Storefront
        </Button>
      </div>
    </form>
  );
}
