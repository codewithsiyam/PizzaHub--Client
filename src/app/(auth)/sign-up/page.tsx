"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Store, User as UserIcon, Eye, EyeOff, AlertCircle } from "lucide-react";
import { signIn, signUp } from "@/lib/auth/auth-client";
import { useToast } from "@/providers/AppProviders";
import { BrandMark } from "@/components/layout/Navbar";
import { Button, FormField, Input } from "@/components/ui/primitives";

export default function SignUpPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [role, setRole] = useState<"customer" | "vendor">("customer");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasLength = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    if (!hasLength || !hasUpper || !hasLower) {
      setErrMsg("Password must be at least 6 characters with 1 uppercase and 1 lowercase letter.");
      return;
    }
    setLoading(true);
    try {
      const res = await signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
        image: image.trim() || undefined,
        // Better Auth additionalFields: strictly customer or vendor (Admin excluded)
        ...({ role, businessName: role === "vendor" ? businessName.trim() : undefined } as Record<string, unknown>),
      });
      if (res.error) {
        setErrMsg(res.error.message || "Could not create account.");
        showToast(res.error.message || "Sign up failed.", "error");
        return;
      }
      showToast("Account created! Welcome to PizzaHub.", "success");
      router.push(role === "vendor" ? "/dashboard/vendor" : "/dashboard/customer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] animate-fade-up">
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 bg-[#181311] text-white">
          <img src="/images/pizza_truffle_mushroom_1796964880679.webp" alt="Truffle Pizza" className="absolute inset-0 w-full h-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/55" />
          <div className="relative z-10">
            <span className="inline-flex px-3 py-1.5 rounded-lg bg-black/45 border border-white/15">
              <BrandMark inverted />
            </span>
          </div>
          <div className="relative z-10 space-y-2">
            <h2 className="font-display text-2xl font-bold">Join as a Customer or Partner Kitchen.</h2>
            <p className="text-sm text-stone-300">Admin access is never exposed on public registration.</p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Create Your Account</h1>
          {errMsg && (
            <div role="alert" className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 flex items-center gap-2 text-sm text-[var(--color-danger)]">
              <AlertCircle className="w-4 h-4 shrink-0" /> {errMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {(["customer", "vendor"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                    role === r ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]" : "border-[var(--color-border)]"
                  }`}
                >
                  {r === "customer" ? <UserIcon className="w-4 h-4 text-[var(--color-primary)]" /> : <Store className="w-4 h-4 text-[var(--color-primary)]" />}
                  <span className="text-sm font-semibold capitalize">{r}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField id="su-name" label="Full Name" required>
                <Input id="su-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Marco Bellini" />
              </FormField>
              <FormField id="su-email" label="Email Address" required>
                <Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="marco@example.com" />
              </FormField>
            </div>

            {role === "vendor" && (
              <FormField id="su-biz" label="Restaurant / Kitchen Name">
                <Input id="su-biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Bellini Pizzeria" />
              </FormField>
            )}

            <FormField id="su-pw" label="Password" required>
              <div className="relative">
                <Input id="su-pw" type={showPw ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] cursor-pointer">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                <span className={hasLength ? "text-[var(--color-success)]" : "text-[var(--color-ink-muted)]"}><Check className="inline w-3 h-3" /> 6+ chars</span>
                <span className={hasUpper ? "text-[var(--color-success)]" : "text-[var(--color-ink-muted)]"}><Check className="inline w-3 h-3" /> 1 uppercase</span>
                <span className={hasLower ? "text-[var(--color-success)]" : "text-[var(--color-ink-muted)]"}><Check className="inline w-3 h-3" /> 1 lowercase</span>
              </div>
            </FormField>

            <FormField id="su-img" label="Profile Image URL (Optional)">
              <Input id="su-img" type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
            </FormField>

            <Button type="submit" loading={loading} size="lg" className="w-full">Create Account</Button>
          </form>

          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() =>
              signIn.social({
                provider: "google",
                callbackURL: `${window.location.origin}/dashboard`,
                newUserCallbackURL: `${window.location.origin}/dashboard`,
                errorCallbackURL: `${window.location.origin}/sign-in`,
                additionalData: {
                  role,
                  businessName: role === "vendor" ? businessName.trim() || undefined : undefined,
                },
              })
            }
          >
            Sign Up with Google ({role === "vendor" ? "Vendor" : "Customer"})
          </Button>

          <p className="text-center text-sm text-[var(--color-ink-muted)]">
            Already have an account? <Link href="/sign-in" className="font-semibold text-[var(--color-primary)] hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
