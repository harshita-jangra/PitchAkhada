/**
 * Game ke sound effects. Koi audio file nahi: browser khud sur bajata hai (Web Audio API).
 * Isliye na download ka time, na kisi ke gaane ka copyright.
 */
type Wave = "sine" | "square" | "triangle" | "sawtooth";
/** [kab (sec), kitni der, sur (Hz), aakhri sur (Hz), wave, kitna tez 0-1] */
type Note = [at: number, dur: number, from: number, to: number, wave: Wave, vol: number];

export const SOUNDS = {
  tap: [[0, 0.05, 620, 480, "sine", 0.25]],
  good: [[0, 0.12, 659, 659, "triangle", 0.5], [0.1, 0.22, 988, 988, "triangle", 0.5]],
  bad: [[0, 0.16, 330, 300, "triangle", 0.5], [0.15, 0.28, 247, 196, "triangle", 0.5]],
  /** Hisaab mein gadbad pakdi gayi: "taan-taan!" */
  jhol: [[0, 0.13, 196, 196, "sawtooth", 0.3], [0.17, 0.32, 139, 131, "sawtooth", 0.3]],
  /** Baat badal di: sur upar jaakar neeche gire */
  palti: [[0, 0.16, 300, 900, "sine", 0.45], [0.16, 0.34, 900, 170, "sine", 0.45]],
  tick: [[0, 0.04, 1100, 1000, "square", 0.12]],
  bargain: [[0, 0.09, 440, 440, "triangle", 0.45], [0.1, 0.14, 523, 523, "triangle", 0.45]],
  out: [[0, 0.4, 260, 85, "sawtooth", 0.25]],
  /** Galla khula: cha-ching! */
  deal: [[0, 0.07, 1319, 1319, "square", 0.16], [0.08, 0.5, 1760, 1760, "triangle", 0.5], [0.08, 0.5, 2637, 2637, "sine", 0.25]],
  win: [[0, 0.14, 523, 523, "triangle", 0.5], [0.13, 0.14, 659, 659, "triangle", 0.5], [0.26, 0.14, 784, 784, "triangle", 0.5], [0.39, 0.6, 1047, 1047, "triangle", 0.55], [0.39, 0.6, 659, 659, "sine", 0.3]],
  lose: [[0, 0.2, 392, 392, "triangle", 0.5], [0.21, 0.2, 370, 370, "triangle", 0.5], [0.42, 0.2, 349, 349, "triangle", 0.5], [0.63, 0.6, 330, 290, "triangle", 0.5]],
} satisfies Record<string, Note[]>;
export type SoundName = keyof typeof SOUNDS;

const KEY = "pitchakhada-sound";
let on = true;
let ctx: AudioContext | null = null;

export const readSound = () => { try { on = localStorage.getItem(KEY) !== "off"; } catch { /* storage band hai */ } return on; };
export function setSoundOn(next: boolean) {
  on = next;
  try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* storage band hai */ }
}

/** Phone par awaaz tabhi bajti hai jab yeh kisi tap par khula ho. Isliye sab isi ek ko use karte hain. */
export function audio(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
  return ctx;
}

/** after: itne second baad bajao, taaki do awaazein ek saath na takrayein. */
export function play(name: SoundName, after = 0) {
  if (!on) return;
  try {
    const ctx = audio();
    if (!ctx) return;
    const start = ctx.currentTime + after;
    for (const [at, dur, from, to, wave, vol] of SOUNDS[name] as Note[]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const a = start + at, z = a + dur;
      osc.type = wave;
      osc.frequency.setValueAtTime(from, a);
      osc.frequency.exponentialRampToValueAtTime(to, z);
      // Dheere se shuru aur khatam, warna "khat" ki awaaz aati hai
      gain.gain.setValueAtTime(0.0001, a);
      gain.gain.exponentialRampToValueAtTime(vol * 0.35, a + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, z);
      osc.connect(gain).connect(ctx.destination);
      osc.start(a); osc.stop(z + 0.02);
    }
  } catch { /* awaaz na baje to bhi game chale */ }
}
