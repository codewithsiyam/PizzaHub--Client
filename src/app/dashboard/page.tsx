"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/auth-client";
import { Skeleton } from "@/components/ui/primitives";
import type { AppUser } from "@/types";

export default function DashboardRedirectPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/sign-in?redirect=/dashboard");
      return;
    }
    if (user.role === "admin") router.replace("/dashboard/admin");
    else if (user.role === "vendor") router.replace("/dashboard/vendor");
    else router.replace("/dashboard/customer");
  }, [isPending, user, router]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
