"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

interface FavoritesContextValue {
  favorites: string[];
  isFavorite: (itemId: string) => boolean;
  toggleFavorite: (itemId: string) => boolean;
  clearFavorites: () => void;
  hydrated: boolean;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);
const STORAGE_KEY = "pizzahub_favorites_v1";

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // Ignore malformed storage
    }
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        const parsed = e.newValue ? JSON.parse(e.newValue) : [];
        setFavorites(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []);
      } catch {
        // Ignore malformed storage
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persist = useCallback((next: string[]) => {
    setFavorites(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const isFavorite = useCallback((itemId: string) => favorites.includes(itemId), [favorites]);

  const toggleFavorite = useCallback(
    (itemId: string) => {
      let nowFavorite = false;
      setFavorites((prev) => {
        nowFavorite = !prev.includes(itemId);
        const next = nowFavorite ? [...prev, itemId] : prev.filter((id) => id !== itemId);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      return nowFavorite;
    },
    []
  );

  const clearFavorites = useCallback(() => persist([]), [persist]);

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, toggleFavorite, clearFavorites, hydrated }}>
      {children}
    </FavoritesContext.Provider>
  );
}
