import { useEffect, useRef } from "react";

interface Options {
  text: string | null;
  /** Stable id — new value triggers a fresh utterance. */
  key: string | null;
  muted: boolean;
  volume?: number;
  rate?: number;
}

export function useVoiceGuidance({ text, key, muted, volume = 1, rate = 1 }: Options) {
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (muted) {
      window.speechSynthesis?.cancel();
      return;
    }
    if (!text || !key || key === lastKey.current) return;
    if (!("speechSynthesis" in window)) return;
    lastKey.current = key;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.volume = volume;
    u.lang = "en-IN";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [text, key, muted, volume, rate]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);
}

export function voiceSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
