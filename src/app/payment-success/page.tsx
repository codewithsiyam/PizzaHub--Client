"use client";

import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export default function PaymentSuccessPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <Card className="p-8 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-[var(--color-success)] mx-auto" />
        <h1 className="font-display text-2xl font-bold">Checkout Completed</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Your Premium Vendor status activates automatically once Stripe confirms your payment via
          our signed server webhook.
        </p>
        <Link
          href="/dashboard/vendor"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[var(--color-primary)] text-white text-sm font-semibold"
        >
          Return to Vendor Dashboard <ArrowRight className="w-4 h-4" />
        </Link>
      </Card>
    </div>
  );
}
