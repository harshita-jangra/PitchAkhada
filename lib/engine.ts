/**
 * Game ka dimaag. Yahan AI nahi hai: saara hisaab, offer aur score pakke code se banta hai.
 */
import { GENERAL_QUESTIONS, INVESTORS, INVESTOR_IDS, LEVELS } from "./content";
import { topicFollowUp } from "./followups";
import { normalise, parseClaims } from "./parse";
import type { Deal, Field, Flag, FollowUp, InvestorId, Ledger, Level, Offer, Palti, Question, Score, Turn } from "./types";

export const TOTAL_QUESTIONS = 7;
/** Saal ke munafe ka itne guna se zyada valuation maangi to investor tokega. Game ka rule hai, asli duniya ka nahi. */
export const MAX_FAIR_MULTIPLE = 5;
/** Kharcha na bataya ho to investor kamai ka itna hissa kharcha maan leta hai. */
export const ASSUMED_COST_RATIO = 0.6;

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const rupees = (n: number) => `${n < 0 ? "-" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
const differs = (a: number, b: number, tolerance: number) => Math.abs(a - b) > tolerance * Math.max(Math.abs(a), Math.abs(b), 1);

export function unitRevenue(l: Ledger): number | null {
  if (l.price == null || l.qty == null) return null;
  return l.price * l.qty * (l.qtyPeriod === "day" ? l.days : 1);
}
/** Investor kis kamai ko sach maanega: pehle ginti wali, warna boli hui. */
export const trueRevenue = (l: Ledger) => unitRevenue(l) ?? l.revenue ?? 0;
export const trueProfit = (l: Ledger) => trueRevenue(l) - (l.cost ?? trueRevenue(l) * ASSUMED_COST_RATIO);

export function findFlags(l: Ledger, level: Level = "asli"): Flag[] {
  const tol = LEVELS[level].tolerance;
  const flags: Flag[] = [];
  const counted = unitRevenue(l);
  const revenue = trueRevenue(l);

  if (counted != null && l.revenue != null && differs(counted, l.revenue, tol)) {
    const sum = `${l.qty} × ${rupees(l.price!)}${l.qtyPeriod === "day" ? ` × ${l.days} din` : ""} = ${rupees(counted)}`;
    const gap = l.revenue - counted;
    flags.push({
      id: "revenue", investor: "aunty", points: Math.round(15 + 25 * clamp(Math.abs(gap) / Math.max(l.revenue, counted), 0, 1)),
      title: "Kamai ka jod nahi baitha", math: `${sum}, par aapne ${rupees(l.revenue)} bola`,
      question: gap > 0
        ? `Beta, ${sum} hua. Aapne ${rupees(l.revenue)} bola. Baaki ${rupees(gap)} kahan se aaye?`
        : `Beta, ${sum} hota hai, par aapne sirf ${rupees(l.revenue)} bola. Baaki ${rupees(-gap)} kahan gaye?`,
      expect: ["revenue", "price", "qty", "days"],
    });
  }
  if (l.cost != null && l.profit != null && revenue > 0 && differs(revenue - l.cost, l.profit, tol)) {
    flags.push({
      id: "profit", investor: "aunty", points: Math.round(12 + 18 * clamp(Math.abs(revenue - l.cost - l.profit) / revenue, 0, 1)),
      title: "Munafa galat nikla", math: `${rupees(revenue)} − ${rupees(l.cost)} = ${rupees(revenue - l.cost)}, par aapne ${rupees(l.profit)} bola`,
      question: `Kamai ${rupees(revenue)}, kharcha ${rupees(l.cost)}. Bacha ${rupees(revenue - l.cost)}. Aapne ${rupees(l.profit)} munafa kaise bola?`,
      expect: ["profit", "cost"],
    });
  }
  if (l.cost == null) {
    flags.push({
      id: "cost", investor: "seth", points: 12, title: "Kharcha chhupaya",
      math: `Kharcha nahi bataya, to investor ne kamai ka ${ASSUMED_COST_RATIO * 100}% maan liya`,
      question: "Kamai to sab batate hain. Mahine ka kharcha kitna hai? Kiraya, saamaan, sab jodkar bolo.",
      expect: ["cost"],
    });
  } else if (revenue > 0 && l.cost >= revenue) {
    flags.push({
      id: "loss", investor: "seth", points: 20, title: "Dhandha ghaate mein hai",
      math: `Kharcha ${rupees(l.cost)}, kamai ${rupees(revenue)}`,
      question: `Kharcha ${rupees(l.cost)} aur kamai ${rupees(revenue)}. Yeh dukaan hai ya daan-peti? Munafa kab aayega?`,
      expect: ["cost", "price", "qty"],
    });
  } else if (revenue > 0 && l.cost < revenue * 0.2) {
    flags.push({
      id: "margin", investor: "seth", points: 14, title: "Kharcha bahut kam lag raha hai",
      math: `${rupees(revenue)} ki kamai par sirf ${rupees(l.cost)} kharcha`,
      question: `${rupees(revenue)} ki kamai par sirf ${rupees(l.cost)} kharcha? Apni mehnat, kiraya aur bijli joda ya bhool gaye?`,
      expect: ["cost"],
    });
  }
  if (l.ask && l.equity) {
    const value = (l.ask / l.equity) * 100;
    const yearly = trueProfit(l) * 12;
    if (yearly > 0 && value > yearly * MAX_FAIR_MULTIPLE) {
      flags.push({
        id: "valuation", investor: "josh", points: 14, title: "Dhandhe ki keemat zyada lagayi",
        math: `${rupees(l.ask)} ÷ ${l.equity}% = ${rupees(value)}, yaani saal ke munafe ka ${(value / yearly).toFixed(1)} guna`,
        question: `Bhai, ${rupees(l.ask)} ke badle ${l.equity}% matlab dhandha ${rupees(value)} ka hua! Saal ka munafa ${rupees(yearly)} hai. Itni keemat kyun?`,
        expect: ["ask", "equity"],
      });
    }
  }
  return flags;
}

/**
 * Agla sawaal. Hisaab ka jhol aur player ke jawab se nikle cross-question baari baari aate hain:
 * jhol -> us jawab par sawaal -> agla jhol -> us jawab par sawaal ...
 * Tay sawaal sirf tab, jab jawab mein pakadne layak kuch na ho.
 */
export function nextQuestion(l: Ledger, level: Level, turns: Pick<Turn, "question" | "answer">[], pitch = "", fromAi: FollowUp | null = null): Question {
  const asked = turns.map((t) => t.question);
  const usedIds = new Set(asked.map((q) => q.id));
  const last = turns.at(-1);
  const flag = findFlags(l, level).find((f) => !usedIds.has(`flag-${f.id}`));
  const flagQuestion = flag && { id: `flag-${flag.id}`, investor: flag.investor, text: flag.question, flag: flag.id, expect: flag.expect };
  // Aakhri sawaal hamesha dhandhe ke baare mein
  const flagTurn = asked.length < TOTAL_QUESTIONS - 1 && (!last || last.question.follow || !last.question.flag);
  if (flagQuestion && flagTurn) return flagQuestion;

  const topic = fromAi ? { id: `ai-${asked.length}`, ...fromAi } : topicFollowUp(last ? last.answer : pitch, usedIds) ?? (last ? topicFollowUp(pitch, new Set([...usedIds, "topic-chhota"])) : null);
  if (topic) return { id: topic.id, investor: topic.investor, text: topic.question, quote: topic.quote, follow: true, expect: [] };
  if (flagQuestion && asked.length < TOTAL_QUESTIONS - 1) return flagQuestion;

  const count = (id: InvestorId) => asked.filter((q) => q.investor === id).length;
  const pool = GENERAL_QUESTIONS.filter((q) => !usedIds.has(q.id)).sort((x, y) => count(x.investor) - count(y.investor));
  const { id, investor, text } = pool[0];
  return { id, investor, text, expect: [] };
}

const ABOUT_OTHER_TIMES = ["use", "growth", "worst"];

/**
 * Jawab mein naye number aaye to bahi-khata badlo, aur dekho ki player palta to nahi.
 * onlyAsked: sirf poochi gayi cheez badlo. Cross-question ke jawab mein number kisi aur baat ka ho sakta hai.
 */
export function applyAnswer(l: Ledger, q: Question, answer: string, onlyAsked = false): { ledger: Ledger; paltis: Palti[] } {
  const ledger = { ...l };
  const paltis: Palti[] = [];
  let weakUsed = false;
  // Yeh sawaal plan ya purane time ke baare mein hain, inke number aaj ka hisaab nahi badalte
  if (ABOUT_OTHER_TIMES.includes(q.id)) return { ledger, paltis };
  for (const c of parseClaims(answer, l.days)) {
    let field = c.field;
    if (c.weak) {
      // Bina keyword wala number: wahi maano jo poocha gaya tha, warna chhod do
      if (!q.expect.length || weakUsed) continue;
      field = q.expect[0];
      if (!c.money && c.value < 100 && field !== "price") continue;
      weakUsed = true;
    }
    if ((c.future || onlyAsked) && !q.expect.includes(field)) continue;
    const before = ledger[field];
    if (before != null && differs(before, c.value, 0.1) && !q.expect.includes(field)) {
      paltis.push({ field, from: before, to: c.value });
    }
    ledger[field] = c.value;
    if (field === "qty" && c.period) ledger.qtyPeriod = c.period;
  }
  return { ledger, paltis };
}

/** Jhol Meter 0-100. Galti maan li to 30% hi bachta hai. */
export function jholMeter(openFlags: Flag[], everRaised: Flag[], paltis: Palti[]): number {
  const open = new Set(openFlags.map((f) => f.id));
  const now = openFlags.reduce((s, f) => s + f.points, 0);
  const fixed = everRaised.filter((f) => !open.has(f.id)).reduce((s, f) => s + f.points * 0.3, 0);
  return Math.round(clamp(now + fixed + paltis.length * 12, 0, 100));
}

/** AI na ho to jawab ko seedhe niyam se number do. */
export function scoreAnswer(answer: string): number {
  const text = answer.trim().toLowerCase();
  if (!text) return 0;
  const words = text.split(/\s+/).length;
  let score = 2 + Math.min(4, words / 5);
  if (/\d/.test(text)) score += 2;
  if (/kyunki|kyonki|isliye|because|plan|pehle|phir|agar|क्योंकि|इसलिए|पहले/.test(text)) score += 1.5;
  if (/galti|sahi kaha|maaf|गलती/.test(text)) score += 1;
  if (/pata nahi|dekh lenge|ho jayega|malum nahi|पता नहीं/.test(text)) score -= 3;
  return Math.round(clamp(score, 1, 10));
}

const average = (turns: Turn[]) => (turns.length ? turns.reduce((s, t) => s + t.score, 0) / turns.length : 0);

export function trustOf(id: InvestorId, jhol: number, turns: Turn[]): number {
  const me = INVESTORS[id];
  const own = turns.filter((t) => t.question.investor === id);
  const avg = turns.length ? average(own.length ? own : turns) : 5;
  return Math.round(clamp(60 + (avg - 5) * me.answerWeight - jhol * me.jholWeight, 0, 100));
}

export function makeOffer(id: InvestorId, l: Ledger, jhol: number, turns: Turn[], level: Level): Offer {
  const me = INVESTORS[id];
  const trust = trustOf(id, jhol, turns);
  const ask = l.ask ?? 0;
  const wanted = l.equity ?? 10;
  const out = (reason: string): Offer => ({ investor: id, out: true, amount: 0, equity: 0, floor: 0, patience: 0, reason });

  if (trust < 35) return out("Aap par bharosa nahi bana. Main bahar hoon.");
  const yearly = trueProfit(l) * 12;
  if (yearly <= 0 && id !== "josh") return out("Jis dhandhe mein munafa nahi, usme mera paisa nahi.");
  const worth = (yearly > 0 ? yearly * me.multiple : trueRevenue(l) * 12 * 0.15) * (0.5 + trust / 100) * LEVELS[level].generosity;
  if (worth <= 0 || ask <= 0) return out("Hisaab hi samajh nahi aaya. Main bahar hoon.");

  let amount = ask;
  let equity = Math.ceil((ask / worth) * 100);
  let reason = `Mere hisaab se dhandha ${rupees(worth)} ka hai.`;
  if (equity <= wanted) return { investor: id, out: false, amount, equity: wanted, floor: wanted, patience: 3, reason: "Aapki shart manzoor hai. Haath milao!" };
  if (equity > 45) {
    equity = 45;
    amount = Math.floor((worth * 0.45) / 5000) * 5000;
    if (amount < ask * 0.2) return out(`Dhandha mere hisaab se ${rupees(worth)} ka hai. ${rupees(ask)} bahut zyada hai.`);
    reason += " Poora paisa nahi de sakta.";
  }
  // Mol-bhaav ki jagah: maange aur offer ke beech ka thoda hissa
  const floor = Math.ceil(equity - (equity - wanted) * 0.45);
  return { investor: id, out: false, amount, equity, floor, patience: 3, reason };
}
export const makeOffers = (l: Ledger, jhol: number, turns: Turn[], level: Level) =>
  INVESTOR_IDS.map((id) => makeOffer(id, l, jhol, turns, level));

export function negotiate(offer: Offer, counter: number): { status: "deal" | "counter" | "gone"; offer: Offer; line: string } {
  if (counter >= offer.floor) {
    const equity = Math.min(counter, offer.equity);
    return { status: "deal", offer: { ...offer, equity }, line: `Chalo, ${equity}% pakka. Mubarak ho!` };
  }
  const patience = offer.patience - (counter < offer.floor * 0.6 ? 2 : 1);
  if (patience <= 0) return { status: "gone", offer: { ...offer, patience: 0, out: true }, line: "Bas, bahut ho gaya. Main bahar hoon." };
  const equity = Math.max(offer.floor, Math.ceil((offer.equity + offer.floor) / 2));
  return { status: "counter", offer: { ...offer, equity, patience }, line: `${counter}% mein baat nahi banegi. ${equity}% par socho.` };
}

export function finalScore(i: { ledger: Ledger; jhol: number; turns: Turn[]; deal: Deal | null; pitchFields: number }): Score {
  const hisaab = Math.round(40 * (1 - i.jhol / 100));
  const jawab = Math.round(3 * average(i.turns));
  const deal = i.deal && i.ledger.ask
    ? Math.round(20 * clamp(i.deal.amount / i.ledger.ask, 0, 1) * clamp((i.ledger.equity ?? 0) / i.deal.equity, 0.3, 1)) : 0;
  const pitch = Math.round(10 * clamp(i.pitchFields / 5, 0, 1));
  const total = hisaab + jawab + deal + pitch;
  const title = total >= 80 ? "Dhandhe ke Ustaad" : total >= 60 ? "Pakke Vyapari" : total >= 40 ? "Akhade ke Shagird" : "Jhol Master";
  return { hisaab, jawab, deal, pitch, total, title };
}

/** Pitch mein khud se kitni zaroori cheezein batayi: price, qty, cost, ask, equity */
export const countPitchFields = (l: Ledger) => [l.price, l.qty, l.cost, l.ask, l.equity].filter((x) => x != null).length;

export const FIELD_NAMES: Record<Field, string> = {
  price: "Ek ka daam", qty: "Bikri (ginti)", days: "Mahine mein din", revenue: "Mahine ki kamai", cost: "Mahine ka kharcha",
  profit: "Mahine ka munafa", ask: "Kitna paisa chahiye", equity: "Kitna hissa doge (%)",
};

/** AI ne koi number apne mann se to nahi bana diya? Line ke saare bade number bahi-khate mein hone chahiye. */
export function numbersAreHonest(line: string, allowed: number[]): boolean {
  const found = parseClaims(line).map((c) => c.value).filter((v) => v > 12);
  return found.every((v) => allowed.some((a) => Math.abs(a - v) <= Math.max(1, Math.abs(a) * 0.01)));
}

/** Player ne khud jo number bole, investor unhe dohra sakta hai. */
export function saidNumbers(text: string): number[] {
  return [...parseClaims(text).map((c) => c.value), ...(normalise(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number)];
}
