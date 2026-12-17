"use client";
/** Mic aur awaaz: browser ki apni suvidha. Chrome mein sabse achha chalta hai. */
import { useEffect, useRef, useState } from "react";
import { PREVIEW } from "./client";
import { toHindi } from "./hindi";
import { getLang, t } from "./lang";
import { audio } from "./sound";
import type { InvestorId } from "./types";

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
    hush(); // warna mic investor ki awaaz bhi likh dega
    const r = new R();
    r.lang = getLang() === "en" ? "en-IN" : "hi-IN"; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) cb.current(e.results[i][0].transcript.trim()); };
    r.onerror = (e) => setError(e.error === "not-allowed" ? t("Mic ki permission do, phir dobara dabao.", "Allow the microphone, then press again.") : t("Awaaz samajh nahi aayi. Dobara bolo ya type karo.", "Could not hear that. Say it again or type."));
    r.onend = () => setListening(false);
    rec.current = r; setError(""); setListening(true); r.start();
  };
  return { supported, listening, error, toggle, stop };
}

/** Phone mein kai awaazein hoti hain. Sabse saaf wali chuno. */
function bestVoice(lang: "hi" | "en"): SpeechSynthesisVoice | undefined {
  const rank = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 3 : /google/i.test(v.name) ? 2 : v.localService ? 0 : 1);
  return speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang === "hi" ? "hi" : "en-in")).sort((a, b) => rank(b) - rank(a))[0];
}
let turn = 0; // naya sawaal aaye to purana, jo abhi shuru nahi hua, chhod do

/* Asli jaisi AI awaaz (Sarvam), agar server par key ho. Na mile to phone ki apni awaaz. */
let cloud = !PREVIEW;
let failed = 0;
let playing: AudioBufferSourceNode | null = null;
const heard = new Map<string, AudioBuffer>(); // "Dobara suno" par dobara na mangwana pade

async function cloudSpeak(hindi: string, who: InvestorId, mine: number, from: number): Promise<boolean> {
  const ctx = audio();
  if (!cloud || !ctx) return false;
  const url = `/api/voice?${new URLSearchParams({ who, text: hindi })}`;
  try {
    let sound = heard.get(url);
    if (!sound) {
      const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
      // Key nahi (204), ya do baar fail: baaki game phone ki awaaz se
      if (res.status !== 200) { if (res.status === 204 || ++failed >= 2) cloud = false; return false; }
      sound = await ctx.decodeAudioData(await res.arrayBuffer());
      heard.set(url, sound);
    }
    if (mine !== turn) return true; // tab tak aage badh gaye
    playing = ctx.createBufferSource();
    playing.buffer = sound; playing.connect(ctx.destination);
    playing.start(ctx.currentTime + Math.max(0, from - Date.now()) / 1000);
    return true;
  } catch { return false; }
}

/**
 * spoken: AI ki likhi Hindi script. Na ho to lib/hindi.ts khud badalta hai.
 * wait: itne second se pehle mat bolo, taaki "taan-taan" ke upar na bole.
 */
export async function speak(text: string, who: InvestorId, spoken?: string, wait = 0) {
  hush();
  const mine = turn, from = Date.now() + wait * 1000;
  const hindi = getLang() === "hi" ? spoken ?? toHindi(text) : null;
  if (cloud && hindi && await cloudSpeak(hindi, who, mine, from)) return;
  const left = from - Date.now();
  if (left > 0) await new Promise((r) => setTimeout(r, left));
  if (mine === turn) deviceSpeak(text, who, hindi, mine);
}

const PITCH: Record<InvestorId, number> = { aunty: 1.15, seth: 0.85, josh: 1 };
function deviceSpeak(text: string, who: InvestorId, hindi: string | null, mine: number) {
  if (typeof speechSynthesis === "undefined") return;
  const start = () => {
    if (mine !== turn) return;
    const voice = bestVoice(hindi ? "hi" : "en");
    // Phone mein Hindi awaaz hi na ho to Hindi script chup reh jaati hai. Tab Hinglish hi padhwao.
    const script = hindi && (voice || !speechSynthesis.getVoices().length);
    const u = new SpeechSynthesisUtterance(script ? hindi : text.replace(/₹([\d,]+)/g, t("$1 rupaye", "$1 rupees")).replace(/×/g, t(" guna ", " times ")).replace(/÷/g, t(" bhaag ", " divided by ")));
    u.lang = script ? "hi-IN" : "en-IN"; u.pitch = PITCH[who]; u.rate = 0.92;
    const v = voice ?? (script ? undefined : bestVoice("en"));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  };
  // Chrome awaazon ki list thodi der se deta hai
  if (speechSynthesis.getVoices().length) return start();
  let done = false;
  const once = () => { if (!done) { done = true; start(); } };
  speechSynthesis.addEventListener?.("voiceschanged", once, { once: true });
  setTimeout(once, 700);
}
export const hush = () => {
  turn++;
  try { playing?.stop(); } catch { /* pehle hi ruk gaya */ }
  playing = null;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
};
