"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "pizzahub_compare_v1";
const MAX_COMPARE = 4;

interface CompareContextValue {
  ids: string[];
  max: number;
  isCompared: (id: string) => boolean;
  toggleCompare: (id: string) => boolean;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);

  const idsRef = useRef<string[]>([]);
  idsRef.current = ids;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        const next = parsed.filter((x) => typeof x === "string").slice(0, MAX_COMPARE);
        idsRef.current = next;
        setIds(next);
      }
    } catch {
      // ignore
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try {
          const parsed = e.newValue ? JSON.parse(e.newValue) : [];
          if (Array.isArray(parsed)) {
            const next = parsed.filter((x) => typeof x === "string").slice(0, MAX_COMPARE);
            idsRef.current = next;
            setIds(next);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: string[]) => {
    idsRef.current = next;
    setIds(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const isCompared = useCallback((id: string) => ids.includes(id), [ids]);

  const toggleCompare = useCallback(
    (id: string): boolean => {
      const prev = idsRef.current;
      if (prev.includes(id)) {
        commit(prev.filter((x) => x !== id));
        return false;
      }
      const next = prev.length >= MAX_COMPARE ? [...prev.slice(1), id] : [...prev, id];
      commit(next);
      return true;
    },
    [commit]
  );

  const removeCompare = useCallback((id: string) => commit(idsRef.current.filter((x) => x !== id)), [commit]);
  const clearCompare = useCallback(() => commit([]), [commit]);

  return (
    <CompareContext.Provider value={{ ids, max: MAX_COMPARE, isCompared, toggleCompare, removeCompare, clearCompare }}>
      {children}
    </CompareContext.Provider>
  );
}
