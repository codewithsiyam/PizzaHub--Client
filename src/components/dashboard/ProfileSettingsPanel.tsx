"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useSession } from "@/lib/auth/auth-client";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useToast } from "@/providers/AppProviders";
import { Button, Card, FormField, Input, StatusBadge } from "@/components/ui/primitives";
import type { AppUser } from "@/types";

export function ProfileSettingsPanel() {
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [image, setImage] = useState(user?.image || "");
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        requireAuth: true,
        body: JSON.stringify({
          name: name.trim(),
          image: image.trim(),
          businessName: user.role === "vendor" ? businessName.trim() : undefined,
        }),
      });
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Profile Settings</h2>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Update your display name and optional profile image. Roles and subscription plans are
          server-verified.
        </p>
      </div>
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-[var(--color-border)]">
            <StatusBadge status={user.role} />
            {user.role === "vendor" && <StatusBadge status={user.subscriptionPlan || "free"} />}
            <span className="text-xs text-[var(--color-ink-muted)]">{user.email}</span>
          </div>
          <FormField id="prof-name" label="Full Name" required>
            <Input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </FormField>
          {user.role === "vendor" && (
            <FormField id="prof-biz" label="Restaurant / Kitchen Name">
              <Input id="prof-biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </FormField>
          )}
          <FormField id="prof-img" label="Profile Image URL (Optional)">
            <Input id="prof-img" type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
          </FormField>
          <Button type="submit" loading={saving}>
            <CheckCircle2 className="w-4 h-4" /> Save Changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
