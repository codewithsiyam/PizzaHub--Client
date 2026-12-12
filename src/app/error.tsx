"use client";

import React from "react";
import { Button, ErrorState } from "@/components/ui/primitives";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 space-y-4 text-center">
      <ErrorState message={error.message || "An unexpected error occurred."} onRetry={reset} />
      <Button variant="outline" onClick={() => (window.location.href = "/")}>
        Return Home
      </Button>
    </div>
  );
}
