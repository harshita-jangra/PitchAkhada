/**
 * Game ka dimaag. Yahan AI nahi hai: saara hisaab, offer aur score pakke code se banta hai.
 */
import { BUSINESSES, GENERAL_QUESTIONS, INVESTORS, INVESTOR_IDS, LEVELS } from "./content";
import { t } from "./lang";
import { MARKET, STRETCH } from "./market";
import { topicFollowUp } from "./followups";
import { normalise, parseClaims } from "./parse";
import type { BizId, Deal, Field, Flag, FollowUp, InvestorId, Ledger, Level, Offer, Palti, Question, Score, Turn } from "./types";

export const totalQuestions = (level: Level) => LEVELS[level].questions;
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

export interface MarketRow { field: "price" | "qty" | "revenue"; said: number; lo: number; hi: number; off: "high" | "low" | null }
/** Player ke number ko aam dukaan ke number ke saath rakho. Apne idea ke liye data nahi hai, to khaali list. */
export function marketRows(l: Ledger): MarketRow[] {
  const m = l.biz && MARKET[l.biz];
  if (!m) return [];
  const { period, days } = BUSINESSES[l.biz!];
  const row = (field: MarketRow["field"], said: number, [lo, hi]: [number, number], lowMatters = false): MarketRow =>
    ({ field, said, lo, hi, off: said > hi * STRETCH ? "high" : lowMatters && said < lo / STRETCH ? "low" : null });
  const rows: MarketRow[] = [];
  if (l.price != null) rows.push(row("price", l.price, m.price, true));
  // Kam bikna jhol nahi hai, chhoti dukaan bhi dukaan hai
  if (l.qty != null) rows.push(row("qty", l.qtyPeriod === period ? l.qty : period === "month" ? l.qty * l.days : Math.round(l.qty / l.days), m.qty));
  if (unitRevenue(l) == null && l.revenue != null) {
    const times = period === "day" ? days : 1;
    rows.push(row("revenue", l.revenue, [m.price[0] * m.qty[0] * times, m.price[1] * m.qty[1] * times]));
  }
  return rows;
}
const inMarket = (r: MarketRow, n: number) => (r.field === "qty" ? n.toLocaleString("en-IN") : rupees(n));
export const marketRange = (r: MarketRow) => `${inMarket(r, r.lo)} ${t("se", "to")} ${inMarket(r, r.hi)}`;
const things = (id: BizId, many = true) => {
  const { unit } = BUSINESSES[id];
  return t(unit, id === "chai" ? (many ? "cups of chai" : "cup of chai") : many ? `${unit}s` : unit);
};
/** Sabse zyada ajeeb number, agar koi hai. */
const oddest = (l: Ledger) => marketRows(l).filter((r) => r.off).sort((a, b) => b.said / b.hi - a.said / a.hi)[0];

export function findFlags(l: Ledger, level: Level = "asli"): Flag[] {
  const tol = LEVELS[level].tolerance;
  const flags: Flag[] = [];
  const counted = unitRevenue(l);
  const revenue = trueRevenue(l);

  if (counted != null && l.revenue != null && differs(counted, l.revenue, tol)) {
    const sum = `${l.qty} × ${rupees(l.price!)}${l.qtyPeriod === "day" ? ` × ${l.days} ${t("din", "days")}` : ""} = ${rupees(counted)}`;
    const gap = l.revenue - counted;
    flags.push({
      id: "revenue", investor: "aunty", points: Math.round(15 + 25 * clamp(Math.abs(gap) / Math.max(l.revenue, counted), 0, 1)),
      title: t("Kamai ka jod nahi baitha", "Income does not add up"), math: t(`${sum}, par aapne ${rupees(l.revenue)} bola`, `${sum}, but you said ${rupees(l.revenue)}`),
      question: gap > 0
        ? t(`Beta, ${sum} hua. Aapne ${rupees(l.revenue)} bola. Baaki ${rupees(gap)} kahan se aaye?`, `Beta, ${sum}. You said ${rupees(l.revenue)}. Where did the other ${rupees(gap)} come from?`)
        : t(`Beta, ${sum} hota hai, par aapne sirf ${rupees(l.revenue)} bola. Baaki ${rupees(-gap)} kahan gaye?`, `Beta, ${sum}, but you said only ${rupees(l.revenue)}. Where did ${rupees(-gap)} go?`),
      expect: ["revenue", "price", "qty", "days"],
    });
  }
  if (l.cost != null && l.profit != null && revenue > 0 && differs(revenue - l.cost, l.profit, tol)) {
    flags.push({
      id: "profit", investor: "aunty", points: Math.round(12 + 18 * clamp(Math.abs(revenue - l.cost - l.profit) / revenue, 0, 1)),
      title: t("Munafa galat nikla", "Profit is wrong"), math: `${rupees(revenue)} − ${rupees(l.cost)} = ${rupees(revenue - l.cost)}, ${t(`par aapne ${rupees(l.profit)} bola`, `but you said ${rupees(l.profit)}`)}`,
      question: t(`Kamai ${rupees(revenue)}, kharcha ${rupees(l.cost)}. Bacha ${rupees(revenue - l.cost)}. Aapne ${rupees(l.profit)} munafa kaise bola?`, `Income ${rupees(revenue)}, cost ${rupees(l.cost)}. That leaves ${rupees(revenue - l.cost)}. How did you say ${rupees(l.profit)} profit?`),
      expect: ["profit", "cost"],
    });
  }
  const odd = oddest(l);
  if (odd) {
    const biz = BUSINESSES[l.biz!];
    const per = biz.period === "day" ? t("roz", "a day") : t("mahine mein", "a month");
    const said = inMarket(odd, odd.said), range = marketRange(odd);
    const what = odd.field === "qty" ? l.biz === "coaching" ? t(`${said} student`, `${said} students`) : t(`${per} ${said} ${things(l.biz!)}`, `${said} ${things(l.biz!)} ${per}`)
      : odd.field === "price" ? t(`ek ${biz.unit} ka daam ${said}`, `${said} for one ${things(l.biz!, false)}`) : t(`mahine ki kamai ${said}`, `${said} a month`);
    flags.push({
      id: "market", investor: "seth", points: 8, title: odd.off === "high" ? t("Aam dukaan se bahut zyada", "Far above a usual shop") : t("Aam dukaan se bahut kam", "Far below a usual shop"),
      math: t(`Aapne bola ${what}. Aam taur par ${range} hota hai (andaazan)`, `You said ${what}. The usual range is about ${range}`),
      question: odd.off === "high"
        ? t(`Aapne bola ${what}. Bazaar mein aam taur par ${range} hota hai. Aapke yahan itna zyada kaise?`, `You said ${what}. The usual range in the market is ${range}. How is yours so high?`)
        : t(`Aapne bola ${what}. Bazaar mein aam taur par ${range} hota hai. Itne kam mein kharcha kaise niklega?`, `You said ${what}. The usual range in the market is ${range}. How will that cover your costs?`),
      expect: [odd.field, ...(["qty", "price", "revenue"] as Field[]).filter((f) => f !== odd.field)],
    });
  }
  if (l.cost == null) {
    flags.push({
      id: "cost", investor: "seth", points: 12, title: t("Kharcha chhupaya", "Cost was hidden"),
      math: t(`Kharcha nahi bataya, to investor ne kamai ka ${ASSUMED_COST_RATIO * 100}% maan liya`, `You did not say your cost, so the investor assumed ${ASSUMED_COST_RATIO * 100}% of income`),
      question: t("Kamai to sab batate hain. Mahine ka kharcha kitna hai? Kiraya, saamaan, sab jodkar bolo.", "Everyone talks about income. What is your monthly cost? Add rent, materials, everything."),
      expect: ["cost"],
    });
  } else if (revenue > 0 && l.cost >= revenue) {
    flags.push({
      id: "loss", investor: "seth", points: 20, title: t("Dhandha ghaate mein hai", "The business is losing money"),
      math: t(`Kharcha ${rupees(l.cost)}, kamai ${rupees(revenue)}`, `Cost ${rupees(l.cost)}, income ${rupees(revenue)}`),
      question: t(`Kharcha ${rupees(l.cost)} aur kamai ${rupees(revenue)}. Yeh dukaan hai ya daan-peti? Munafa kab aayega?`, `Cost ${rupees(l.cost)} and income ${rupees(revenue)}. Is this a shop or a charity? When will you make a profit?`),
      expect: ["cost", "price", "qty"],
    });
  } else if (revenue > 0 && l.cost < revenue * 0.2) {
    flags.push({
      id: "margin", investor: "seth", points: 14, title: t("Kharcha bahut kam lag raha hai", "Cost looks too low"),
      math: t(`${rupees(revenue)} ki kamai par sirf ${rupees(l.cost)} kharcha`, `Only ${rupees(l.cost)} cost on ${rupees(revenue)} income`),
      question: t(`${rupees(revenue)} ki kamai par sirf ${rupees(l.cost)} kharcha? Apni mehnat, kiraya aur bijli joda ya bhool gaye?`, `Only ${rupees(l.cost)} cost on ${rupees(revenue)} income? Did you forget your own work, rent and electricity?`),
      expect: ["cost"],
    });
  }
  if (l.ask && l.equity) {
    const value = (l.ask / l.equity) * 100;
    const yearly = trueProfit(l) * 12;
    if (yearly > 0 && value > yearly * MAX_FAIR_MULTIPLE) {
      flags.push({
        id: "valuation", investor: "josh", points: 14, title: t("Dhandhe ki keemat zyada lagayi", "You priced the business too high"),
        math: `${rupees(l.ask)} ÷ ${l.equity}% = ${rupees(value)}, ${t(`yaani saal ke munafe ka ${(value / yearly).toFixed(1)} guna`, `which is ${(value / yearly).toFixed(1)} times the yearly profit`)}`,
        question: t(`Bhai, ${rupees(l.ask)} ke badle ${l.equity}% matlab dhandha ${rupees(value)} ka hua! Saal ka munafa ${rupees(yearly)} hai. Itni keemat kyun?`, `Bhai, ${rupees(l.ask)} for ${l.equity}% means the business is worth ${rupees(value)}! Yearly profit is ${rupees(yearly)}. Why so much?`),
        expect: ["ask", "equity"],
      });
    }
  }
  return flags;
}

/** Yeh baatein game khud poochta hai. AI pehle pooch le to wahi sawaal do baar aata hai. */
const GAME_ASKS: Partial<Record<Flag["id"], RegExp>> = {
  cost: /cost|kharch|laga?at|expense|spend/i,
  market: /kitn[iea]\s+(?:\S+\s+)?bikt|how many .*(?:sell|sold)|daam|price/i,
  valuation: /valuation|keemat|worth|hiss[ae]|equity|share/i,
};

/**
 * Agla sawaal. Hisaab ka jhol aur player ke jawab se nikle cross-question baari baari aate hain:
 * jhol -> us jawab par sawaal -> agla jhol -> us jawab par sawaal ...
 * Tay sawaal sirf tab, jab jawab mein pakadne layak kuch na ho.
 */
export function nextQuestion(l: Ledger, level: Level, turns: Pick<Turn, "question" | "answer">[], pitch = "", fromAi: FollowUp | null = null): Question {
  const asked = turns.map((x) => x.question);
  const total = totalQuestions(level);
  const usedIds = new Set(asked.map((q) => q.id));
  const last = turns.at(-1);
  const pending = findFlags(l, level).filter((f) => !usedIds.has(`flag-${f.id}`));
  const flag = pending[0];
  if (fromAi && pending.some((f) => GAME_ASKS[f.id]?.test(fromAi!.question))) fromAi = null;
  const flagQuestion = flag && { id: `flag-${flag.id}`, investor: flag.investor, text: flag.question, flag: flag.id, expect: flag.expect };
  // Aakhri sawaal hamesha dhandhe ke baare mein
  const flagTurn = asked.length < total - 1 && (!last || last.question.follow || !last.question.flag);
  if (flagQuestion && flagTurn) return flagQuestion;

  const topic = fromAi ? { id: `ai-${asked.length}`, ...fromAi } : topicFollowUp(last ? last.answer : pitch, usedIds) ?? (last ? topicFollowUp(pitch, new Set([...usedIds, "topic-chhota"])) : null);
  if (topic) return { id: topic.id, investor: topic.investor, text: topic.question, spoken: topic.spoken, quote: topic.quote, choices: topic.choices, follow: true, expect: [] };
  if (flagQuestion && asked.length < total - 1) return flagQuestion;

  const count = (id: InvestorId) => asked.filter((q) => q.investor === id).length;
  const pool = GENERAL_QUESTIONS.filter((q) => !usedIds.has(q.id)).sort((x, y) => count(x.investor) - count(y.investor));
  const { id, investor, text, reply } = pool[0];
  return { id, investor, text, choices: [reply], expect: [] };
}

const niceRound = (n: number) => Math.max(1000, Math.floor(n / 1000) * 1000);

/** Taiyaar jawab ke button, taaki har baar type na karna pade. Sahi number code nikaalta hai. */
export function quickAnswers(q: Question, l: Ledger): string[] {
  const revenue = trueRevenue(l);
  const guess = rupees(niceRound(revenue * ASSUMED_COST_RATIO));
  switch (q.flag) {
    case "market": {
      const r = oddest(l);
      if (!r) break;
      const fair = r.off === "high" ? r.hi : r.lo;
      const biz = BUSINESSES[l.biz!];
      const day = biz.period === "day";
      const total = l.revenue != null && r.field !== "revenue" ? fair * (r.field === "qty" ? l.price ?? 0 : l.qty ?? 0) * (day ? l.days : 1) : 0;
      const fix = r.field === "qty" ? l.biz === "coaching" ? t(`Mere paas ${fair} student hain`, `I have ${fair} students`) : t(`${day ? "Roz" : "Mahine mein"} ${fair} ${things(l.biz!)} ki bikri hai`, `I sell ${fair} ${things(l.biz!)} a ${day ? "day" : "month"}`)
        : r.field === "price" ? t(`Ek ka daam ${rupees(fair)} hai`, `The price of one is ${rupees(fair)}`) : t(`Mahine ki kamai ${rupees(fair)} hai`, `Monthly income is ${rupees(fair)}`);
      return [
        t(`Galti ho gayi. ${fix}${total ? `, aur mahine ki kamai ${rupees(total)} hai` : ""}.`, `My mistake. ${fix}${total ? `, and monthly income is ${rupees(total)}` : ""}.`),
        r.off === "low" ? t("Daam kam hai taaki zyada grahak aayein.", "The price is low so that more customers come.") : t("Meri jagah par bheed bahut rehti hai, aur iska hisaab copy mein likha hai.", "My spot is very crowded, and I have it all written down."),
        t("Pata nahi, bas andaaze se bola tha.", "I don't know, I was just guessing.")];
    }
    case "revenue": return [
      t(`Galti ho gayi. Mahine ki kamai ${rupees(revenue)} hi hai.`, `My mistake. Monthly income is ${rupees(revenue)}.`),
      t("Baaki paisa doosri cheezein bechkar aata hai.", "The rest comes from selling other things.")];
    case "profit": return [
      t(`Galti ho gayi. Munafa ${rupees(revenue - (l.cost ?? 0))} hi hai.`, `My mistake. Profit is ${rupees(revenue - (l.cost ?? 0))}.`),
      t("Mujhe to itna hi bachta hua lagta hai.", "It just feels like I save that much.")];
    case "cost": return [
      t(`Sab jodkar kharcha ${guess} hai.`, `Adding everything, the cost is ${guess}.`),
      t("Pata nahi, kabhi joda nahi.", "I don't know, I never added it up.")];
    case "loss": return [
      t("Abhi ghaata hai, isliye pehle kharcha kam hoga.", "It is a loss now, so first I will cut costs."),
      t("Pata nahi, dekh lenge.", "Not sure, we'll see.")];
    case "margin": return [
      t(`Haan, apni mehnat jodna bhool gaye. Kharcha ${guess} hai.`, `Yes, I forgot my own work. The cost is ${guess}.`),
      t("Kharcha sach mein itna hi hai, kyunki kaam ghar se hota hai.", "The cost really is that low, because I work from home.")];
    case "valuation": {
      const fair = niceRound((trueProfit(l) * 12 * MAX_FAIR_MULTIPLE * (l.equity ?? 10)) / 100);
      return [
        t(`Theek hai, mujhe ${rupees(fair)} hi chahiye.`, `Okay, I need only ${rupees(fair)}.`),
        t("Keemat zyada hai kyunki grahak har mahine badh rahe hain.", "It is high because customers grow every month.")];
    }
  }
  const own = q.choices ?? [];
  return own.length > 1 ? own : [...own, t("Sach kahun to yeh socha nahi tha. Ab iska hisaab banega.", "Honestly, I had not thought of this. I will work it out now.")];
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
  const wholeMonth = /mahin|month|total|sab |everything|poora|kul /i.test(answer);
  for (const c of parseClaims(answer, l.days)) {
    let field = c.field;
    if (c.weak) {
      // Bina keyword wala number: wahi maano jo poocha gaya tha, warna chhod do
      if (!q.expect.length || weakUsed) continue;
      field = q.expect[0];
      if (!c.money && c.value < 100 && field !== "price") continue;
      weakUsed = true;
    }
    const before = ledger[field];
    // Jo number abhi tak bataya hi nahi tha, use bharna palti nahi hai
    const fillsBlank = before == null && !c.weak && !c.future && wholeMonth;
    if ((c.future || onlyAsked) && !q.expect.includes(field) && !fillsBlank) continue;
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
  if (/kyunki|kyonki|isliye|because|plan|pehle|phir|agar|first|then|so that|क्योंकि|इसलिए|पहले/.test(text)) score += 1.5;
  if (/galti|sahi kaha|maaf|mistake|forgot|honestly|sach kah|गलती/.test(text)) score += 1;
  if (/pata nahi|dekh lenge|ho jayega|malum nahi|don't know|not sure|we'll see|no idea|पता नहीं/.test(text)) score -= 3;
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

  if (trust < 35) return out(t("Aap par bharosa nahi bana. Main bahar hoon.", "I could not trust you. I'm out."));
  const yearly = trueProfit(l) * 12;
  if (yearly <= 0 && id !== "josh") return out(t("Jis dhandhe mein munafa nahi, usme mera paisa nahi.", "No profit, no money from me."));
  const worth = (yearly > 0 ? yearly * me.multiple : trueRevenue(l) * 12 * 0.15) * (0.5 + trust / 100) * LEVELS[level].generosity;
  if (worth <= 0 || ask <= 0) return out(t("Hisaab hi samajh nahi aaya. Main bahar hoon.", "The numbers make no sense. I'm out."));

  let amount = ask;
  let equity = Math.ceil((ask / worth) * 100);
  let reason = t(`Mere hisaab se dhandha ${rupees(worth)} ka hai.`, `I think the business is worth ${rupees(worth)}.`);
  if (equity <= wanted) return { investor: id, out: false, amount, equity: wanted, floor: wanted, patience: 3, reason: t("Aapki shart manzoor hai. Haath milao!", "I accept your terms. Shake hands!") };
  if (equity > 45) {
    equity = 45;
    amount = Math.floor((worth * 0.45) / 5000) * 5000;
    if (amount < ask * 0.2) return out(t(`Dhandha mere hisaab se ${rupees(worth)} ka hai. ${rupees(ask)} bahut zyada hai.`, `I think the business is worth ${rupees(worth)}. ${rupees(ask)} is too much.`));
    reason += t(" Poora paisa nahi de sakta.", " I can't give the full amount.");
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
    return { status: "deal", offer: { ...offer, equity }, line: t(`Chalo, ${equity}% pakka. Mubarak ho!`, `Done, ${equity}% it is. Congratulations!`) };
  }
  const patience = offer.patience - (counter < offer.floor * 0.6 ? 2 : 1);
  if (patience <= 0) return { status: "gone", offer: { ...offer, patience: 0, out: true }, line: t("Bas, bahut ho gaya. Main bahar hoon.", "Enough. I'm out.") };
  const equity = Math.max(offer.floor, Math.ceil((offer.equity + offer.floor) / 2));
  return { status: "counter", offer: { ...offer, equity, patience }, line: t(`${counter}% mein baat nahi banegi. ${equity}% par socho.`, `${counter}% won't work. Think about ${equity}%.`) };
}

export function finalScore(i: { ledger: Ledger; jhol: number; turns: Turn[]; deal: Deal | null; pitchFields: number }): Score {
  const hisaab = Math.round(40 * (1 - i.jhol / 100));
  const jawab = Math.round(3 * average(i.turns));
  const deal = i.deal && i.ledger.ask
    ? Math.round(20 * clamp(i.deal.amount / i.ledger.ask, 0, 1) * clamp((i.ledger.equity ?? 0) / i.deal.equity, 0.3, 1)) : 0;
  const pitch = Math.round(10 * clamp(i.pitchFields / 5, 0, 1));
  const total = hisaab + jawab + deal + pitch;
  const title = total >= 80 ? t("Dhandhe ke Ustaad", "Business Boss") : total >= 60 ? t("Pakke Vyapari", "Solid Trader") : total >= 40 ? t("Akhade ke Shagird", "Keen Learner") : t("Jhol Master", "Master of Mix-ups");
  return { hisaab, jawab, deal, pitch, total, title };
}

/** Pitch mein khud se kitni zaroori cheezein batayi: price, qty, cost, ask, equity */
export const countPitchFields = (l: Ledger) => [l.price, l.qty, l.cost, l.ask, l.equity].filter((x) => x != null).length;

const FIELDS: Record<Field, [string, string]> = {
  price: ["Ek ka daam", "Price of one"], qty: ["Kitni bikti hai", "How many you sell"], days: ["Mahine mein kitne din", "Days a month"],
  revenue: ["Mahine ki kamai", "Monthly income"], cost: ["Mahine ka kharcha", "Monthly cost"], profit: ["Mahine ka munafa", "Monthly profit"],
  ask: ["Kitna paisa chahiye", "Money you need"], equity: ["Badle mein kitna hissa (%)", "Share you give (%)"],
};
export const fieldName = (f: Field) => t(...FIELDS[f]);

/** AI ne koi number apne mann se to nahi bana diya? Line ke saare bade number bahi-khate mein hone chahiye. */
export function numbersAreHonest(line: string, allowed: number[]): boolean {
  const found = parseClaims(line).map((c) => c.value).filter((v) => v > 12);
  return found.every((v) => allowed.some((a) => Math.abs(a - v) <= Math.max(1, Math.abs(a) * 0.01)));
}

/** Ek naam ek hi baar, uske sabse achhe score ke saath. rows pehle se score ke hisaab se lagi hon. */
export function bestPerPlayer<T extends { player: string }>(rows: T[], max = 50): T[] {
  const seen = new Set<string>();
  return rows.filter((r) => { const k = r.player.trim().toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, max);
}

/** Player ne khud jo number bole, investor unhe dohra sakta hai. */
export function saidNumbers(text: string): number[] {
  return [...parseClaims(text).map((c) => c.value), ...(normalise(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number)];
}
