"use client";
/** Mic aur awaaz: browser ki apni suvidha. Chrome mein sabse achha chalta hai. */
import { useEffect, useRef, useState } from "react";
import { PREVIEW } from "./client";
import { getLang, t } from "./lang";

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
}
const getRecognition = () => {
  if (PREVIEW || typeof window === "undefined") return undefined;
  const win = window as unknown as Record<string, new () => Recognition>;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
};

export function useMic(onText: (t: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  cb.current = onText;
  useEffect(() => { setSupported(Boolean(getRecognition())); return () => rec.current?.stop(); }, []);

  const stop = () => rec.current?.stop();
  const toggle = () => {
    if (listening) return stop();
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = getLang() === "en" ? "en-IN" : "hi-IN"; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) cb.current(e.results[i][0].transcript.trim()); };
    r.onerror = (e) => setError(e.error === "not-allowed" ? t("Mic ki permission do, phir dobara dabao.", "Allow the microphone, then press again.") : t("Awaaz samajh nahi aayi. Dobara bolo ya type karo.", "Could not hear that. Say it again or type."));
    r.onend = () => setListening(false);
    rec.current = r; setError(""); setListening(true); r.start();
  };
  return { supported, listening, error, toggle, stop };
}

export function speak(text: string, pitch: number) {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/₹([\d,]+)/g, t("$1 rupaye", "$1 rupees")).replace(/×/g, t(" guna ", " times ")).replace(/÷/g, t(" bhaag ", " divided by ")));
  u.lang = getLang() === "en" ? "en-IN" : "hi-IN"; u.pitch = pitch;
  speechSynthesis.speak(u);
}
export const hush = () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };
