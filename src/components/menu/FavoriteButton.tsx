"use client";

import React from "react";
import { Heart } from "lucide-react";
import { useFavorites } from "@/providers/FavoritesProvider";
import { useToast } from "@/providers/AppProviders";
import { cn } from "@/lib/cn";

export function FavoriteButton({
  itemId,
  itemName,
  className,
  size = "sm",
  withLabel = false,
}: {
  itemId: string;
  itemName: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  withLabel?: boolean;
}) {
  const { isFavorite, toggleFavorite, hydrated } = useFavorites();
  const { showToast } = useToast();
  const active = hydrated && isFavorite(itemId);
  const dims = size === "lg" ? "w-11 h-11" : size === "md" ? "w-9 h-9" : "w-8 h-8";
  const icon = size === "lg" ? "w-5 h-5" : size === "md" ? "w-4 h-4" : "w-3.5 h-3.5";

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const now = toggleFavorite(itemId);
    showToast(
      now ? `${itemName} saved to your favorites.` : `${itemName} removed from favorites.`,
      now ? "success" : "info"
    );
  };

  if (withLabel) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer active:scale-95",
          active
            ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
            : "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-primary)]",
          className
        )}
      >
        <Heart className={cn("w-4 h-4 transition-transform", active && "fill-current scale-110")} />
        {active ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? `Remove ${itemName} from favorites` : `Save ${itemName} to favorites`}
      aria-pressed={active}
      className={cn(
        "rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 cursor-pointer",
        dims,
        active
          ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-md"
          : "bg-black/35 border-white/25 text-white hover:bg-black/55",
        className
      )}
    >
      <Heart className={cn(icon, "transition-transform duration-300", active && "fill-current scale-110")} />
    </button>
  );
}
