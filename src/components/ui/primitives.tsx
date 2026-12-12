"use client";

import React, { useEffect, useId, useRef } from "react";
import {
  Loader2,
  X,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  PauseCircle,
  Award,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const btnVariants: Record<ButtonVariant, string> = {
  primary: "bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white border border-transparent",
  secondary: "bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-muted)] text-[var(--color-ink)] border border-[var(--color-border)]",
  outline: "bg-transparent hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)] border border-[var(--color-border-strong)]",
  ghost: "bg-transparent hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] border border-transparent",
  danger: "bg-[var(--color-danger-bg)] hover:bg-red-100 dark:hover:bg-red-950/40 text-[var(--color-danger)] border border-[var(--color-danger-border)]",
  success: "bg-emerald-700 hover:bg-emerald-800 text-white border border-transparent",
};

const btnSizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-6 text-sm gap-2 rounded-xl",
  icon: "h-10 w-10 p-0 rounded-lg justify-center",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading = false, disabled, type = "button", children, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        btnVariants[variant],
        btnSizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  )
);
Button.displayName = "Button";

const fieldBase =
  "w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-10 px-3.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "px-3.5 py-2.5", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldBase, "h-10 px-3.5 cursor-pointer", className)} {...props}>
      {children}
    </select>
  );
}

export function FormField({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[var(--color-ink-secondary)]">
        {label}
        {required && <span className="text-[var(--color-primary)] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--color-ink-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const base =
    "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap capitalize";
  if (["approved", "accepted", "paid", "active"].includes(s)) {
    return (
      <span className={cn(base, "bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]")}>
        <CheckCircle2 className="w-3.5 h-3.5" /> {status}
      </span>
    );
  }
  if (s === "pending") {
    return (
      <span className={cn(base, "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]")}>
        <Clock className="w-3.5 h-3.5" /> Pending
      </span>
    );
  }
  if (["rejected", "failed", "blocked"].includes(s)) {
    return (
      <span className={cn(base, "bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger-border)]")}>
        <XCircle className="w-3.5 h-3.5" /> {status}
      </span>
    );
  }
  if (s === "premium") {
    return (
      <span className={cn(base, "bg-[var(--color-accent-soft)] text-amber-800 dark:text-amber-300 border-amber-300/60")}>
        <Award className="w-3.5 h-3.5" /> Premium
      </span>
    );
  }
  if (s === "admin") {
    return (
      <span className={cn(base, "bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info-border)]")}>
        <ShieldCheck className="w-3.5 h-3.5" /> Admin
      </span>
    );
  }
  if (s === "inactive") {
    return (
      <span className={cn(base, "bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)] border-[var(--color-border)]")}>
        <PauseCircle className="w-3.5 h-3.5" /> Inactive
      </span>
    );
  }
  return (
    <span className={cn(base, "bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)] border-[var(--color-border)]")}>
      <Ban className="w-3.5 h-3.5" /> {status}
    </span>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--color-border)]">
          <div>
            <h3 id={titleId} className="font-display text-lg font-semibold text-[var(--color-ink)]">
              {title}
            </h3>
            {description && <p className="text-xs text-[var(--color-ink-muted)]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          {destructive && <AlertTriangle className="w-5 h-5 text-[var(--color-danger)] shrink-0 mt-0.5" />}
          <p className="text-sm text-[var(--color-ink-secondary)]">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={destructive ? "danger" : "primary"} size="sm" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-[var(--color-surface-muted)]", className)} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-10 text-center space-y-3">
      <h3 className="font-display text-lg font-semibold text-[var(--color-ink)]">{title}</h3>
      {description && <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-1">{action}</div>}
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="p-8 text-center space-y-3 border-[var(--color-danger-border)]">
      <AlertCircle className="w-8 h-8 text-[var(--color-danger)] mx-auto" />
      <p className="text-sm text-[var(--color-danger)]">{message}</p>
      {onRetry && (
        <Button variant="primary" size="sm" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </Button>
      )}
    </Card>
  );
}
