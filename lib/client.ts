/** Browser se server ko call. Kuch bhi fail ho to null, aur game apne niyam se aage badhta hai. */
import { type Ask, improvePitch, judge, type JudgeInput, type Judgement, readPitch } from "./brain";
import { bestPerPlayer } from "./engine";
import { getLang, type Lang } from "./lang";
import type { BizId, Level, Score } from "./types";

/** Preview wala version bina server ke chalta hai. */
export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

async function call<T>(url: string, body?: unknown): Promise<T | null> {
  if (PREVIEW) return null;
  try {
    const res = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
    const data = await res.json();
    return res.ok && data.live ? data : null;
  } catch { return null; }
}
/* Artifact demo mein server nahi hota. Wahan player ki apni Claude se poochte hain, wahi brain.ts chalakar. */
type Sample = { json(input: string, opts: { signal: AbortSignal; cache: boolean }): Promise<unknown> };
declare global { interface Window { claude?: { use(name: string): Promise<unknown> } } }
let sample: Promise<Sample | null> | null = null;
let refused = false;
export function warmUp() {
  if (PREVIEW && !sample) sample = window.claude?.use("sample").then((s) => s as Sample | null).catch(() => null) ?? Promise.resolve(null);
}
const askClaude: Ask = async (system, data) => {
  warmUp();
  const s = await Promise.race([sample!, new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
  if (!s) throw new Error("Claude nahi mila");
  return s.json(`${system}\n\nGame data:\n${JSON.stringify(data)}`, { signal: AbortSignal.timeout(60_000), cache: false });
};
async function viaClaude<T>(run: (ask: Ask) => Promise<T>): Promise<T | null> {
  if (refused) return null;
  try { return await run(askClaude); } catch (e) {
    if ((e as { code?: string })?.code === "not_granted") refused = true; // mana kar diya to dobara mat poocho
    return null;
  }
}

type Read = Awaited<ReturnType<typeof readPitch>>;
export const aiRead = (pitch: string): Promise<Read | null> =>
  PREVIEW ? viaClaude((ask) => readPitch(ask, pitch)) : call<Read>("/api/ai", { task: "extract", pitch, lang: getLang() });
export const aiJudge = (b: JudgeInput): Promise<Judgement | null> =>
  PREVIEW ? viaClaude((ask) => judge(ask, b)) : call<Judgement>("/api/ai", { task: "judge", ...b, lang: getLang() });
export const aiCoach = (b: { business: string; pitch: string; facts: Record<string, number>; mistakes: string[] }): Promise<{ pitch: string } | null> =>
  PREVIEW ? viaClaude(async (ask) => ({ pitch: await improvePitch(ask, b) })) : call<{ pitch: string }>("/api/ai", { task: "coach", ...b, lang: getLang() });

export interface BoardRow { id: string; player: string; business: BizId; level: Level; total: number; jhol: number; title: string }
const KEY = "pitchakhada-board";
const local = (): BoardRow[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

export async function loadBoard(): Promise<{ shared: boolean; rows: BoardRow[] }> {
  const data = await call<{ games: BoardRow[] }>("/api/games");
  return data ? { shared: true, rows: data.games } : { shared: false, rows: bestPerPlayer(local()) };
}
export async function saveGame(g: { player: string; business: BizId; level: Level; score: Score; jhol: number }): Promise<{ shared: boolean }> {
  if (await call("/api/games", g)) return { shared: true };
  const row = { id: String(Date.now()), player: g.player, business: g.business, level: g.level, total: g.score.total, jhol: g.jhol, title: g.score.title };
  try { localStorage.setItem(KEY, JSON.stringify([...local(), row].sort((a, b) => b.total - a.total).slice(0, 50))); } catch { /* storage band hai */ }
  return { shared: false };
}

export interface Challenge { by: string; total: number; business: BizId; level: Level }
export const readLang = (): Lang | null => { try { const l = localStorage.getItem("pitchakhada-lang"); return l === "en" || l === "hi" ? l : null; } catch { return null; } };
export const keepLang = (l: Lang) => { try { localStorage.setItem("pitchakhada-lang", l); } catch { /* storage band hai */ } };
export const challengeLink = (c: Challenge) =>
  `${location.origin}/?${new URLSearchParams({ by: c.by, total: String(c.total), business: c.business, level: c.level, lang: getLang() })}`;
