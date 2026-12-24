"use client";

const SOUND_KEY = "pizzahub_sound_v1";

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundEnabled(on: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    window.dispatchEvent(new CustomEvent("pizzahub:sound-change", { detail: { enabled: on } }));
  } catch {
    // ignore storage failures
  }
}

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(ctx: AudioContext, freq: number, start: number, duration: number, type: OscillatorType, peak = 0.05) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Tiny synthesized sound effects via WebAudio — no asset files, muted by default. */
export function playSound(kind: "pop" | "chime" | "notify" | "success"): void {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === "pop") {
    tone(ctx, 520, now, 0.09, "sine", 0.06);
    tone(ctx, 780, now + 0.04, 0.08, "sine", 0.035);
  } else if (kind === "chime") {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, f, now + i * 0.09, 0.24, "triangle", 0.045));
  } else if (kind === "success") {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, f, now + i * 0.085, 0.3, "sine", 0.05));
  } else {
    [880, 1174.66].forEach((f, i) => tone(ctx, f, now + i * 0.12, 0.2, "sine", 0.045));
  }
}
