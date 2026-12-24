"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "pizzahub_install_dismissed_at";
const DAY = 24 * 60 * 60 * 1000;

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const last = Number(window.localStorage.getItem(DISMISS_KEY) || "0");
      if (last && Date.now() - last < 7 * DAY) return;
    } catch {
      // ignore
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setVisible(false);
    setDeferred(null);
  };

  if (!visible || !deferred) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-[65] w-[calc(100%-2rem)] max-w-md animate-fade-up">
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 shadow-[var(--shadow-elevated)]">
        <span className="w-9 h-9 rounded-xl gradient-primary text-white flex items-center justify-center shrink-0">
          <Download className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Install PizzaHub</p>
          <p className="text-[11px] text-[var(--color-ink-muted)]">Faster ordering and live order notifications on your device.</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="px-3 py-1.5 rounded-lg gradient-primary text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          Install
        </button>
        <button type="button" onClick={dismiss} aria-label="Dismiss install prompt" className="p-1 text-[var(--color-ink-muted)] cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
