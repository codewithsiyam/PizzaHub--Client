"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, ArrowRight, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";

interface SubStatus {
  subscriptionPlan: "free" | "premium";
  subscriptionExpiresAt: string | null;
  cancelAtPeriodEnd: boolean;
}

function PaymentSuccessContent() {
  const sp = useSearchParams();
  const sessionId = sp.get("session_id");
  const [status, setStatus] = useState<SubStatus | null>(null);
  const [checking, setChecking] = useState(true);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const res = await apiFetch<SubStatus>("/api/subscriptions/status", { requireAuth: true });
      setStatus(res);
    } catch {
      // Unauthenticated or still syncing
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const isConfirmedPremium = status?.subscriptionPlan === "premium";

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <Card className="p-8 text-center space-y-5">
        {isConfirmedPremium ? (
          <CheckCircle2 className="w-12 h-12 text-[var(--color-success)] mx-auto" />
        ) : (
          <Clock className="w-12 h-12 text-[var(--color-warning)] mx-auto" />
        )}

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold">
            {isConfirmedPremium ? "Premium Subscription Active" : "Checkout Completed — Confirming Payment"}
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            {isConfirmedPremium
              ? "Your Stripe subscription has been verified by our server webhook. Unlimited menu items and Premium placement are now active."
              : "Premium activates strictly after Stripe confirms your payment via our signed server webhook. Refresh status below if confirmation is still arriving."}
          </p>
        </div>

        {status && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-center gap-2">
              <span className="text-[var(--color-ink-muted)]">Current Plan:</span>
              <StatusBadge status={status.subscriptionPlan} />
            </div>
            {status.subscriptionExpiresAt && (
              <p className="font-mono-tabular text-[var(--color-ink-muted)]">
                {status.cancelAtPeriodEnd ? "Active until" : "Renews on"}:{" "}
                {formatDate(status.subscriptionExpiresAt)}
              </p>
            )}
            {sessionId && (
              <p className="font-mono-tabular text-[11px] text-[var(--color-ink-muted)] truncate">
                Session: {sessionId}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          {!isConfirmedPremium && (
            <Button variant="outline" size="sm" loading={checking} onClick={checkStatus}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
            </Button>
          )}
          <Link
            href="/dashboard/vendor"
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[var(--color-primary)] text-white text-sm font-semibold"
          >
            Go to Vendor Dashboard <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense>
      <PaymentSuccessContent />
    </Suspense>
  );
}
