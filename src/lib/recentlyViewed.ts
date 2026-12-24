"use client";

export interface RecentlyViewedEntry {
  id: string;
  itemName: string;
  price: number;
  image?: string;
  category?: string;
  vendorName?: string;
  viewedAt: number;
}

const KEY = "pizzahub_recently_viewed_v1";
const EVENT = "pizzahub:recently-viewed";
const MAX = 10;

export function getRecentlyViewed(): RecentlyViewedEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(entry: Omit<RecentlyViewedEntry, "viewedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const prev = getRecentlyViewed().filter((e) => e.id !== entry.id);
    const next = [{ ...entry, viewedAt: Date.now() }, ...prev].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {
    // ignore storage errors
  }
}

export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {
    // ignore
  }
}

export const RECENTLY_VIEWED_EVENT = EVENT;
