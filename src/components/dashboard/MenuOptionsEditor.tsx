"use client";

import React from "react";
import { Plus, Trash2, GripVertical, UtensilsCrossed, Info } from "lucide-react";
import type { MenuOptionGroup } from "@/types";
import { Button, FormField, Input } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

export interface DishExtrasDraft {
  calories: string;
  allergens: string;
  ingredients: string;
}

export const EMPTY_EXTRAS: DishExtrasDraft = { calories: "", allergens: "", ingredients: "" };

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export function extrasToPayload(extras: DishExtrasDraft): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  if (extras.calories.trim()) payload.calories = Number(extras.calories);
  const allergens = extras.allergens.split(",").map((s) => s.trim()).filter(Boolean);
  const ingredients = extras.ingredients.split(",").map((s) => s.trim()).filter(Boolean);
  payload.allergens = allergens.slice(0, 12);
  payload.ingredients = ingredients.slice(0, 20);
  return payload;
}

export function DishExtrasFields({
  value,
  onChange,
}: {
  value: DishExtrasDraft;
  onChange: (next: DishExtrasDraft) => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] inline-flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5" /> Nutrition & Ingredients <span className="font-normal normal-case tracking-normal">(optional)</span>
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormField id="ext-calories" label="Calories (kcal)" hint="Per serving, 0–5000">
          <Input
            id="ext-calories"
            type="number"
            min={0}
            max={5000}
            value={value.calories}
            onChange={(e) => onChange({ ...value, calories: e.target.value })}
            placeholder="e.g. 780"
          />
        </FormField>
        <FormField id="ext-allergens" label="Allergens" hint="Comma-separated, max 12">
          <Input
            id="ext-allergens"
            value={value.allergens}
            onChange={(e) => onChange({ ...value, allergens: e.target.value })}
            placeholder="Gluten, Dairy, Nuts"
          />
        </FormField>
        <FormField id="ext-ingredients" label="Ingredients" hint="Comma-separated, max 20">
          <Input
            id="ext-ingredients"
            value={value.ingredients}
            onChange={(e) => onChange({ ...value, ingredients: e.target.value })}
            placeholder="San Marzano tomato, mozzarella, basil"
          />
        </FormField>
      </div>
    </div>
  );
}

export function MenuOptionsEditor({
  groups,
  onChange,
}: {
  groups: MenuOptionGroup[];
  onChange: (next: MenuOptionGroup[]) => void;
}) {
  const addGroup = () => {
    if (groups.length >= 4) return;
    const existingNames = new Set(groups.map((g) => g.name.toLowerCase()));
    const name = existingNames.has("size") ? (existingNames.has("crust") ? "" : "Crust") : "Size";
    onChange([
      ...groups,
      {
        id: makeId("optg"),
        name,
        required: true,
        maxSelections: 1,
        choices: [{ id: makeId("optc"), label: "Regular", priceDelta: 0 }],
      },
    ]);
  };

  const updateGroup = (gid: string, patch: Partial<MenuOptionGroup>) => {
    onChange(groups.map((g) => (g.id === gid ? { ...g, ...patch } : g)));
  };

  const removeGroup = (gid: string) => {
    onChange(groups.filter((g) => g.id !== gid));
  };

  const addChoice = (gid: string) => {
    onChange(
      groups.map((g) =>
        g.id === gid && g.choices.length < 12
          ? { ...g, choices: [...g.choices, { id: makeId("optc"), label: "", priceDelta: 0 }] }
          : g
      )
    );
  };

  const removeChoice = (gid: string, cid: string) => {
    onChange(
      groups.map((g) =>
        g.id === gid && g.choices.length > 1 ? { ...g, choices: g.choices.filter((c) => c.id !== cid) } : g
      )
    );
  };

  const updateChoice = (gid: string, cid: string, patch: { label?: string; priceDelta?: number }) => {
    onChange(
      groups.map((g) =>
        g.id === gid
          ? { ...g, choices: g.choices.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }
          : g
      )
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] inline-flex items-center gap-1.5">
            <UtensilsCrossed className="w-3.5 h-3.5" /> Dish Options <span className="font-normal normal-case tracking-normal">(optional, max 4 groups)</span>
          </p>
          <p className="text-[11px] text-[var(--color-ink-muted)] mt-1">
            Add sizes, crusts or extras with price adjustments. Customers must answer required groups.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addGroup} disabled={groups.length >= 4}>
          <Plus className="w-3.5 h-3.5" /> Add Option Group
        </Button>
      </div>

      {groups.length === 0 ? (
        <p className="text-xs text-[var(--color-ink-muted)] rounded-xl border border-dashed border-[var(--color-border-strong)] p-4 text-center">
          No option groups yet. Example: a required &ldquo;Size&rdquo; group with Small (+$0), Medium (+$3), Large (+$6).
        </p>
      ) : (
        <div className="space-y-3">
          {groups.map((group, gIdx) => (
            <div key={group.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[180px]">
                  <FormField id={`grp-name-${group.id}`} label={`Group ${gIdx + 1} name`} required>
                    <Input
                      id={`grp-name-${group.id}`}
                      value={group.name}
                      maxLength={40}
                      onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                      placeholder="Size, Crust, Toppings…"
                    />
                  </FormField>
                </div>
                <div className="w-32">
                  <FormField id={`grp-max-${group.id}`} label="Max picks" hint="1–10">
                    <Input
                      id={`grp-max-${group.id}`}
                      type="number"
                      min={1}
                      max={10}
                      value={group.maxSelections ?? ""}
                      onChange={(e) =>
                        updateGroup(group.id, {
                          maxSelections: e.target.value ? Math.max(1, Math.min(10, Number(e.target.value))) : undefined,
                        })
                      }
                      placeholder="1"
                    />
                  </FormField>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold pb-2.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(group.required)}
                    onChange={(e) => updateGroup(group.id, { required: e.target.checked })}
                    className="accent-[var(--color-primary)] w-4 h-4"
                  />
                  Required
                </label>
                <button
                  type="button"
                  onClick={() => removeGroup(group.id)}
                  aria-label={`Remove option group ${group.name || gIdx + 1}`}
                  className="p-2 mb-0.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {group.choices.map((choice) => (
                  <div key={choice.id} className="flex items-center gap-2">
                    <GripVertical className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0 hidden sm:block" aria-hidden="true" />
                    <Input
                      value={choice.label}
                      maxLength={40}
                      onChange={(e) => updateChoice(group.id, choice.id, { label: e.target.value })}
                      placeholder="Choice label (e.g. Large 14&quot;)"
                      aria-label={`${group.name || "Group"} choice label`}
                      className="flex-1 h-9"
                    />
                    <div className="relative w-28 shrink-0">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-ink-muted)] pointer-events-none">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        min={-100}
                        max={500}
                        value={choice.priceDelta}
                        onChange={(e) => updateChoice(group.id, choice.id, { priceDelta: Number(e.target.value) || 0 })}
                        aria-label={`Price adjustment for ${choice.label || "choice"}`}
                        className={cn("h-9 pl-6 font-mono-tabular")}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeChoice(group.id, choice.id)}
                      disabled={group.choices.length <= 1}
                      aria-label={`Remove choice ${choice.label || ""}`}
                      className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => addChoice(group.id)} disabled={group.choices.length >= 12}>
                <Plus className="w-3.5 h-3.5" /> Add Choice
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
