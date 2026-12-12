"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/auth-client";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { Skeleton } from "@/components/ui/primitives";

export default function ProfileSettingsPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/sign-in?redirect=/profile-settings");
    }
  }, [isPending, session, router]);

  if (isPending) return <div className="max-w-2xl mx-auto px-4 py-12"><Skeleton className="h-96" /></div>;
  if (!session?.user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <ProfileSettingsPanel />
    </div>
  );
}
