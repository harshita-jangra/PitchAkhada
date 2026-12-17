import { aiReady, askServer } from "@/lib/ai";
import { improvePitch, judge, readPitch } from "@/lib/brain";
import { INVESTORS } from "@/lib/content";
import { tooMany } from "@/lib/guard";
import type { InvestorId } from "@/lib/types";

const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);
const nums = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isFinite(x)).slice(0, 30) : []);

/** { live: false } ka matlab: AI nahi mila, game apne niyam se chalega. */
export async function POST(req: Request) {
  if (tooMany(req, "ai", 30)) return Response.json({ live: false, error: "Thoda ruk kar try karo" }, { status: 429 });
  if (!aiReady()) return Response.json({ live: false });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "JSON galat hai" }, { status: 400 }); }
  const lang = b.lang === "en" ? "en" : "hi";
  try {
    if (b.task === "extract") return Response.json({ live: true, ...(await readPitch(askServer, str(b.pitch, 1500), lang)) });
    if (b.task === "judge" && Object.hasOwn(INVESTORS, str(b.investor, 10))) {
      const history = (Array.isArray(b.history) ? b.history : []).slice(-8)
        .filter((h) => h && Object.hasOwn(INVESTORS, str(h.investor, 10)))
        .map((h) => ({ investor: h.investor as InvestorId, question: str(h.question, 400), answer: str(h.answer, 800) }));
      const ledger = Object.fromEntries(Object.entries((b.ledger ?? {}) as object).slice(0, 10).map(([k, v]) => [str(k, 12), typeof v === "number" ? v : v == null ? null : str(v, 10)]));
      const out = await judge(askServer, {
        history, ledger,
        investor: b.investor as InvestorId, business: str(b.business, 60), pitch: str(b.pitch, 1500),
        question: str(b.question, 400), answer: str(b.answer, 800), numbers: nums(b.numbers),
      }, lang);
      return Response.json({ live: true, ...out });
    }
    if (b.task === "coach") {
      const facts = Object.fromEntries(Object.entries((b.facts ?? {}) as object).filter(([, v]) => Number.isFinite(v)).slice(0, 12)) as Record<string, number>;
      const mistakes = (Array.isArray(b.mistakes) ? b.mistakes : []).slice(0, 8).map((m) => str(m, 200));
      return Response.json({ live: true, pitch: await improvePitch(askServer, { business: str(b.business, 60), pitch: str(b.pitch, 1500), facts, mistakes }, lang) });
    }
    return Response.json({ error: "Task samajh nahi aaya" }, { status: 400 });
  } catch (e) {
    console.error("AI fail:", e instanceof Error ? e.message : e);
    return Response.json({ live: false });
  }
}
