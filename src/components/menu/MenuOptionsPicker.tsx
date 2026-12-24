"use client";

import React from "react";
import type { MenuOptionGroup } from "@/types";
import { formatCurrency } from "@/lib/format";
import type { CartOption } from "@/providers/CartProvider";
import { cn } from "@/lib/cn";

/** Compute the default selection for a dish's option groups. */
export function defaultOptionSelection(groups: MenuOptionGroup[] | undefined): Record<string, string[]> {
  const selection: Record<string, string[]> = {};
  for (const g of groups || []) {
    selection[g.id] = g.required && g.choices.length ? [g.choices[0].id] : [];
  }
  return selection;
}

export function countSelected(selection: Record<string, string[]>): number {
  return Object.values(selection).reduce((sum, arr) => sum + arr.length, 0);
}

export function flattenOptions(groups: MenuOptionGroup[] | undefined, selection: Record<string, string[]>): CartOption[] {
  const out: CartOption[] = [];
  for (const g of groups || []) {
    const picked = new Set(selection[g.id] || []);
    for (const c of g.choices) {
      if (picked.has(c.id)) {
        out.push({
          groupId: g.id,
          groupName: g.name,
          choiceId: c.id,
          choiceLabel: c.label,
          priceDelta: Number(c.priceDelta) || 0,
        });
      }
    }
  }
  return out;
}

export function optionDelta(options: CartOption[]): number {
  return Number(options.reduce((sum, o) => sum + (Number(o.priceDelta) || 0), 0).toFixed(2));
}

export function validateOptionSelection(groups: MenuOptionGroup[] | undefined, selection: Record<string, string[]>): string | null {
  for (const g of groups || []) {
    const picked = selection[g.id] || [];
    if (g.required && picked.length === 0) return `Please choose an option for "${g.name}".`;
    const max = g.maxSelections ? Math.max(1, g.maxSelections) : g.required ? 1 : g.choices.length;
    if (picked.length > max) return `You can pick at most ${max} for "${g.name}".`;
  }
  return null;
}

export function MenuOptionsPicker({
  groups,
  selection,
  onChange,
}: {
  groups: MenuOptionGroup[];
  selection: Record<string, string[]>;
  onChange: (next: Record<string, string[]>) => void;
}) {
  const toggle = (group: MenuOptionGroup, choiceId: string) => {
    const cur = selection[group.id] || [];
    const max = group.maxSelections ? Math.max(1, group.maxSelections) : group.required ? 1 : group.choices.length;
    let next: string[];
    if (cur.includes(choiceId)) {
      next = group.required && cur.length === 1 ? cur : cur.filter((x) => x !== choiceId);
    } else if (max === 1) {
      next = [choiceId];
    } else if (cur.length >= max) {
      next = cur;
    } else {
      next = [...cur, choiceId];
    }
    onChange({ ...selection, [group.id]: next });
  };

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const picked = selection[group.id] || [];
        const max = group.maxSelections ? Math.max(1, group.maxSelections) : group.required ? 1 : group.choices.length;
        return (
          <fieldset key={group.id} className="space-y-2">
            <legend className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--color-ink-secondary)]">
              {group.name}
              {group.required ? (
                <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)]">Required</span>
              ) : (
                <span className="text-[10px] font-medium text-[var(--color-ink-muted)]">Optional</span>
              )}
              {max > 1 && <span className="text-[10px] font-normal text-[var(--color-ink-muted)]">Pick up to {max}</span>}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {group.choices.map((choice) => {
                const active = picked.includes(choice.id);
                const delta = Number(choice.priceDelta) || 0;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(group, choice.id)}
                    className={cn(
                      "flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer",
                      active
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-ink)] shadow-sm"
                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:border-[var(--color-primary)]/60"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                          active ? "border-[var(--color-primary)]" : "border-[var(--color-border-strong)]"
                        )}
                        aria-hidden="true"
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[var(--color-primary)]" />}
                      </span>
                      <span className="truncate">{choice.label}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[var(--color-ink-muted)] shrink-0">
                      {delta === 0 ? "Free" : `${delta > 0 ? "+" : "−"}${formatCurrency(Math.abs(delta))}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
