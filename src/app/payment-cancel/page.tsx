"use client";

import Link from "next/link";
import { XCircle } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export default function PaymentCancelPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <Card className="p-8 text-center space-y-4">
        <XCircle className="w-12 h-12 text-[var(--color-warning)] mx-auto" />
        <h1 className="font-display text-2xl font-bold">Subscription Checkout Cancelled</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          No charges were made. You can upgrade to Premium whenever you are ready.
        </p>
        <Link
          href="/dashboard/vendor"
          className="inline-flex items-center h-10 px-5 rounded-lg border border-[var(--color-border-strong)] text-sm font-semibold"
        >
          Back to Vendor Dashboard
        </Link>
      </Card>
    </div>
  );
}
