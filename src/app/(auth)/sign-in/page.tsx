"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { signIn } from "@/lib/auth/auth-client";
import { useToast } from "@/providers/AppProviders";
import { BrandMark } from "@/components/layout/Navbar";
import { Button, FormField, Input } from "@/components/ui/primitives";

function SignInForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const redirect = sp.get("redirect") || "/dashboard";
  const oauthError = sp.get("error");
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const displayError =
    errMsg ||
    (oauthError
      ? `Google sign-in could not complete (${oauthError.replace(/_/g, " ")}). Please try again.`
      : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    if (!email.trim() || !password) {
      setErrMsg("Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await signIn.email({ email: email.trim(), password });
      if (res.error) {
        setErrMsg(res.error.message || "Invalid credentials.");
        showToast(res.error.message || "Sign in failed.", "error");
        return;
      }
      showToast("Signed in successfully!", "success");
      router.push(redirect.startsWith("/") ? redirect : "/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    const safePath = redirect.startsWith("/") ? redirect : "/dashboard";
    await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}${safePath}`,
      newUserCallbackURL: `${window.location.origin}/dashboard`,
      errorCallbackURL: `${window.location.origin}/sign-in`,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] animate-fade-up">
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 bg-[#181311] text-white">
          <img src="/images/pizza_classic_margherita_1796964882188.webp" alt="Margherita" className="absolute inset-0 w-full h-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/55" />
          <div className="relative z-10">
            <span className="inline-flex px-3 py-1.5 rounded-lg bg-black/45 border border-white/15">
              <BrandMark inverted />
            </span>
          </div>
          <div className="relative z-10 space-y-2">
            <h2 className="font-display text-2xl font-bold">Welcome back to PizzaHub.</h2>
            <p className="text-sm text-stone-300">Powered by Better Auth and role-verified Express APIs.</p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Sign In</h1>
            <p className="text-sm text-[var(--color-ink-muted)] mt-1">Enter your credentials to continue.</p>
          </div>

          {displayError && (
            <div role="alert" className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 flex items-center gap-2 text-sm text-[var(--color-danger)]">
              <AlertCircle className="w-4 h-4 shrink-0" /> {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="si-email" label="Email Address" required>
              <Input id="si-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </FormField>
            <FormField id="si-pw" label="Password" required>
              <div className="relative">
                <Input id="si-pw" type={showPw ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password visibility" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] cursor-pointer">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>
            <Button type="submit" loading={loading} size="lg" className="w-full">Sign In</Button>
          </form>

          <Button variant="outline" size="lg" className="w-full" onClick={handleGoogle}>
            Continue with Google
          </Button>

          <p className="text-center text-sm text-[var(--color-ink-muted)]">
            New to PizzaHub? <Link href="/sign-up" className="font-semibold text-[var(--color-primary)] hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return <Suspense><SignInForm /></Suspense>;
}
