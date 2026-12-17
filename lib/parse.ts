/**
 * Hinglish / Hindi text se numbers nikaalna.
 * "Roz 100 chai bikti hai, ₹10 ki" -> qty 100 (day), price 10
 * Yeh AI ke bina chalta hai. AI key ho to AI bhi nikaalta hai, aur player dono ko theek kar sakta hai.
 */
import type { Field, Ledger, Period } from "./types";

export interface Claim { field: Field; value: number; period?: Period; weak: boolean; /** ₹, rupaye ya lakh/hazaar ke saath bola */ money: boolean; /** aage ka plan, aaj ka sach nahi */ future: boolean }

const SCALES: [RegExp, number][] = [
  [/^(crore|karod|cr|करोड़|करोड)$/u, 1e7],
  [/^(lakhs?|lacs?|laakh|लाख)$/u, 1e5],
  [/^(hazaa?r|haja?ar|hajar|thousand|k|हज़ार|हजार|हज़ार)$/u, 1e3],
  [/^(sau|hundred|सौ)$/u, 100],
];
const WORDS: Record<string, number> = {
  ek: 1, dedh: 1.5, do: 2, dhai: 2.5, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9,
  das: 10, pandrah: 15, bees: 20, pachees: 25, tees: 30, chalis: 40, pachaas: 50, pachas: 50, saath: 60, assi: 80,
  एक: 1, डेढ़: 1.5, दो: 2, ढाई: 2.5, तीन: 3, चार: 4, पांच: 5, पाँच: 5, दस: 10, बीस: 20, पचास: 50,
};
const END = "(?![\\p{L}\\p{M}])";
const START = "(?<![\\p{L}\\p{M}\\d.])";
const SCALE = `(crore|karod|cr|करोड़|करोड|lakhs?|lacs?|laakh|लाख|hazaa?r|haja?ar|hajar|thousand|k|हज़ार|हजार|हज़ार|sau|hundred|सौ)${END}`;
const AMOUNT = new RegExp(
  `(₹|${START}(?:rs\\.?|inr))?\\s*(?:(\\d+(?:\\.\\d+)?)(?:\\s*${SCALE})?|${START}(${Object.keys(WORDS).join("|")})\\s+${SCALE})\\s*(%|(?:percent|pratishat|rupa[iy]e?|rupees?|rs|प्रतिशत|परसेंट|रुपये|रुपए|रूपये)${END})?`,
  "giu",
);
const w = (s: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${s})`, "giu");

const KEYWORDS: [Field, RegExp][] = [
  ["ask", w("need|looking for|chahiye|chaiye|invest|nivesh|funding|maang|चाहिए|निवेश")],
  ["cost", w("kharch|lagat|cost|expense|spend|खर्च|लागत")],
  ["profit", w("munafa|munaafa|profit|bachat|bachta|bachte|मुनाफ|बचत|बचता")],
  ["revenue", w("kamai|kamaai|kama|earn|revenue|sales?|bikri|turnover|income|कमाई|बिक्री")],
  ["price", w("daam|keemat|kimat|price|rate|fees?|दाम|कीमत|फीस|रेट")],
];
const DAILY = w("roz|rozana|daily|din|(?:a|per|every|each) day|रोज|रोज़|दिन");
const WEEKLY = w("haft|week|हफ्त");
const MONTHLY = w("mahin|month|महीन");
const YEARLY = w("saal|year|annual|साल");
const FUTURE = w("agle|agar|plan|will|would|next|\\p{L}+(?:unga|ungi|enge|engi|ega|egi)\\b|अगले|अगर");
const UNIT_AFTER = /^\s*(chai|cup|plate|student|bachch|bacch|suit|order|customer|grahak|dabb|tiffin|piece|packet|चाय|कप|प्लेट|बच्च|छात्र|सूट|ऑर्डर|ग्राहक|टिफिन)/iu;
const IGNORE_AFTER = /^\s*(saal|year|second|sec|minute|min|ghant|hour|log|people|workers|staff|karigar|km|meter|mahin|month|baje|(?:th|st|nd|rd)\b|साल|मिनट|लोग|महीन)/iu;
const DAYS_AFTER = /^\s*(din|days?|दिन)/iu;

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/\brs\.\s*/g, "₹");
}
const has = (re: RegExp, s: string) => { re.lastIndex = 0; return re.test(s); };

function nearestKeyword(clause: string, start: number, end: number): Field | null {
  let best: Field | null = null;
  let bestGap = Infinity;
  for (const [field, re] of KEYWORDS) {
    for (const m of clause.matchAll(re)) {
      const gap = m.index >= end ? m.index - end : start - (m.index + m[0].length);
      if (gap < bestGap) { bestGap = gap; best = field; }
    }
  }
  return best;
}

export function parseClaims(text: string, days = 30): Claim[] {
  const claims: Claim[] = [];
  const clauses = normalise(text).split(/[;!?।\n]+|[.,](?!\d)|\s(?:aur|and|lekin|but|magar|और|लेकिन)\s/u);
  for (const clause of clauses) {
    const future = has(FUTURE, clause);
    for (const m of clause.matchAll(AMOUNT)) {
      const start = m.index;
      const end = start + m[0].trimEnd().length;
      const after = clause.slice(start + m[0].length);
      const scaleWord = m[3] ?? m[5];
      const scale = scaleWord ? (SCALES.find(([re]) => re.test(scaleWord))?.[1] ?? 1) : 1;
      let value = (m[2] ? Number(m[2]) : WORDS[m[4]]) * scale;
      const suffix = m[6] ?? "";
      const percent = /%|percent|pratishat|प्रतिशत|परसेंट/u.test(suffix);
      const money = Boolean(m[1]) || (suffix !== "" && !percent) || scale >= 1000;

      if (percent) {
        // "30% margin" hissa nahi hai
        if (!has(w("margin|discount|मार्जिन"), clause)) claims.push({ field: "equity", value, weak: false, money, future });
        continue;
      }
      if (!money && DAYS_AFTER.test(after)) {
        if (value >= 1 && value <= 31) claims.push({ field: "days", value, weak: false, money, future });
        continue;
      }
      if (!money && IGNORE_AFTER.test(after)) continue;

      const yearly = has(YEARLY, clause), monthly = has(MONTHLY, clause), weekly = has(WEEKLY, clause), daily = has(DAILY, clause);
      const keyword = nearestKeyword(clause, start, end);
      const isCount = !money && (UNIT_AFTER.test(after) || (!keyword && (daily || weekly || monthly)));
      if (isCount) {
        const period: Period | undefined = daily && !monthly ? "day" : monthly || weekly || yearly ? "month" : undefined;
        if (period === "month" && weekly) value *= 4;
        if (period === "month" && yearly) value /= 12;
        claims.push({ field: "qty", value, period, weak: false, money, future });
        continue;
      }
      if (keyword === "revenue" || keyword === "cost" || keyword === "profit") {
        if (yearly) value /= 12;
        else if (weekly && !monthly) value *= 4;
        else if (daily && !monthly) value *= days;
      }
      // "2 stall ka plan": chhota, bina ₹ wala number paisa nahi hota
      if (!money && value < (keyword === "price" || !keyword ? 5 : 100)) continue;
      claims.push({ field: keyword ?? "price", value, weak: !keyword, money, future });
    }
  }
  return claims;
}

export const emptyLedger = (qtyPeriod: Period = "day", days = 30): Ledger => ({
  price: null, qty: null, qtyPeriod, days, revenue: null, cost: null, profit: null, ask: null, equity: null,
});

export function ledgerFromPitch(text: string, base: Ledger): Ledger {
  const ledger = { ...base };
  const seen = new Set<Field>();
  const claims = parseClaims(text, base.days);
  // pakke claims pehle, andaaze wale baad mein
  for (const c of [...claims.filter((x) => !x.weak), ...claims.filter((x) => x.weak)]) {
    if (seen.has(c.field)) continue;
    seen.add(c.field);
    ledger[c.field] = c.value;
    if (c.field === "qty" && c.period) ledger.qtyPeriod = c.period;
  }
  return ledger;
}
