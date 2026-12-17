import { afterEach, describe, expect, it, vi } from "vitest";
import { BUSINESSES, GENERAL_QUESTIONS } from "../lib/content";
import * as E from "../lib/engine";
import { emptyLedger, ledgerFromPitch, parseClaims } from "../lib/parse";
import { checkFollowUp } from "../lib/brain";
import { topicFollowUp } from "../lib/followups";
import { checkSpoken, toHindi, WORDS } from "../lib/hindi";
import { SOUNDS } from "../lib/sound";
import { setLang } from "../lib/lang";
import type { FollowUp, Ledger, Question, Turn } from "../lib/types";

const L = (o: Partial<Ledger>): Ledger => ({ ...emptyLedger(), ...o });
const read = (id: keyof typeof BUSINESSES) =>
  ledgerFromPitch(BUSINESSES[id].sample, emptyLedger(BUSINESSES[id].period, BUSINESSES[id].days));
const turn = (score: number): Turn => ({ question: { id: "x", investor: "aunty", text: "", expect: [] }, answer: "", score, reaction: "" });

describe("number padhna", () => {
  it("chai wali pitch", () => expect(read("chai")).toMatchObject({ price: 10, qty: 100, qtyPeriod: "day", revenue: 100000, ask: 200000, equity: 10, cost: null }));
  it("momos wali pitch: munafa aur keemat dono pakde", () => {
    const l = read("momos");
    expect(l).toMatchObject({ price: 50, qty: 80, qtyPeriod: "day", cost: 70000, profit: 50000, ask: 300000, equity: 10 });
    expect(E.findFlags(l).map((f) => f.id)).toEqual(["profit", "valuation"]);
  });
  it("tiffin wali pitch", () => expect(read("tiffin")).toMatchObject({ price: 80, qty: 40, qtyPeriod: "day", cost: 50000, ask: 150000, equity: 15 }));
  it("coaching wali pitch, 9th aur 10th ko number na maane", () =>
    expect(read("coaching")).toMatchObject({ price: 1200, qty: 45, qtyPeriod: "month", cost: 22000, profit: 50000, ask: 300000, equity: 12 }));
  it("boutique wali pitch", () => expect(read("boutique")).toMatchObject({ price: 900, qty: 60, qtyPeriod: "month", cost: 8000, ask: 400000, equity: 8 }));
  it.each([
    ["₹1,00,000 kamai", "revenue", 100000],
    ["kharcha 20k hai", "cost", 20000],
    ["dedh lakh chahiye", "ask", 150000],
    ["munafa paanch hazaar", "profit", 5000],
    ["मुझे 2 लाख चाहिए", "ask", 200000],
    ["महीने का खर्च १५००० रुपये", "cost", 15000],
    ["saal ki kamai 12 lakh", "revenue", 100000],
    ["roz ki kamai 1000 rupaye", "revenue", 30000],
    ["mahine mein 26 din khulta hai", "days", 26],
  ])("%s", (text, field, value) => expect(parseClaims(text)).toEqual([expect.objectContaining({ field, value })]));
  it("saal aur log ko chhod de", () => expect(parseClaims("5 saal se chal raha hai, 3 log kaam karte hain")).toEqual([]));
  it("margin hissa nahi hai", () => expect(parseClaims("30% margin hai")).toEqual([]));
});

describe("Jhol Meter", () => {
  it("₹1 lakh wala jhol pakde", () => {
    const f = E.findFlags(read("chai")).find((x) => x.id === "revenue")!;
    expect(f.question).toContain("₹30,000");
    expect(f.question).toContain("₹70,000");
  });
  it("sahi hisaab par koi flag nahi", () =>
    expect(E.findFlags(L({ price: 10, qty: 100, revenue: 30000, cost: 18000, profit: 12000, ask: 50000, equity: 10 }))).toEqual([]));
  it("galti maan lene par jhol kam ho", () => {
    const l = read("chai");
    const raised = E.findFlags(l);
    const before = E.jholMeter(raised, raised, []);
    const q = E.nextQuestion(l, "asli", []);
    const { ledger, paltis } = E.applyAnswer(l, q, "Galti ho gayi, 30 hazaar hi hai");
    expect(ledger.revenue).toBe(30000);
    expect(paltis).toEqual([]);
    expect(E.jholMeter(E.findFlags(ledger), raised, [])).toBeLessThan(before);
  });
  it("beech mein number badla to palti", () => {
    const q = { id: "copy", investor: "seth" as const, text: "", expect: [] };
    expect(E.applyAnswer(read("chai"), q, "Roz 200 chai bikti hai").paltis).toEqual([{ field: "qty", from: 100, to: 200 }]);
  });
});

describe("plan ko aaj ka hisaab na samjhe", () => {
  const ask = (id: string, expect: Question["expect"], text: string) => E.applyAnswer(read("chai"), { id, investor: "seth", text: "", expect }, text);
  it.each([
    ["flag-valuation", ["ask", "equity"], "Kyunki agle saal 2 aur stall kholne ka plan hai"],
    ["copy", [], "Phir main roz 300 chai bechunga"],
    ["use", [], "Kharcha 20 hazaar naye chulhe ka hoga"],
    ["worst", [], "Barish mein kamai sirf 10 hazaar thi"],
  ] as [string, Question["expect"], string][])("%s", (id, expected, text) =>
    expect(ask(id, expected, text)).toEqual({ ledger: read("chai"), paltis: [] }));
  it("asli badlaav phir bhi maane", () => expect(ask("flag-valuation", ["ask", "equity"], "Theek hai, 1 lakh hi de do").ledger.ask).toBe(100000));
});

describe("sawaal", () => {
  const play = (answers: string[], ai: FollowUp | null = null) => {
    const turns: Pick<Turn, "question" | "answer">[] = [];
    for (const answer of answers) turns.push({ question: E.nextQuestion(read("chai"), "asli", turns, BUSINESSES.chai.sample, ai), answer });
    return turns.map((t) => t.question);
  };
  it("7 sawaal, koi repeat nahi, aakhri hisaab ka nahi", () => {
    const qs = play(Array(E.totalQuestions("asli")).fill("haan ji bilkul theek baat hai yeh to"));
    expect(new Set(qs.map((q) => q.id)).size).toBe(7);
    expect(qs[6].flag).toBeUndefined();
  });
  it("alag jawab par alag sawaal", () => {
    const a = play(["Kuch log udhaar le jaate hain", "x"])[1], b = play(["Barish mein bikri gir jaati hai", "x"])[1];
    expect(a.id).toBe("topic-udhaar"); expect(b.id).toBe("topic-mausam");
    expect(a.quote).toContain("udhaar");
  });
  it("AI ka sawaal jhol ke sawaal ke baad aaye", () => {
    const qs = play(["a", "b", "c"], { investor: "josh", question: "Doodh kahan se laate ho bhai?" });
    expect(qs.map((q) => q.id)).toEqual(["flag-revenue", "ai-1", "flag-cost"]);
  });
  it("AI kharcha pooche to game wahi sawaal dobara na pooche", () => {
    const ai = { investor: "seth" as const, question: "What are your costs for milk and sugar every month?" };
    const qs = play(["galti ho gayi bhai sahi mein", "theek hai yeh baat bhi sahi", "haan ji bilkul"], ai);
    expect(qs.map((q) => q.id)).not.toContain("ai-1");
    expect(qs[2].id).toBe("flag-cost");
  });
  it("khud se poora kharcha bata diya to likh lo", () => {
    const q: Question = { id: "ai-1", investor: "seth", text: "?", expect: [], follow: true };
    const r = E.applyAnswer(read("chai"), q, "Mahine ka kharcha 14 hazaar hai", true);
    expect(r.ledger.cost).toBe(14000); expect(r.paltis).toEqual([]);
    expect(E.applyAnswer(read("chai"), q, "Petrol ka kharcha ₹500 hai", true).ledger.cost).toBeNull();
  });
  it("cross-question ke jawab ka number palti na maana jaye", () => {
    const q: Question = { id: "ai-1", investor: "seth", text: "Chhutti mein?", expect: [], follow: true };
    expect(E.applyAnswer(read("chai"), q, "Tab roz 40 chai bikti hai", true)).toEqual({ ledger: read("chai"), paltis: [] });
  });
});

describe("topic pakadna", () => {
  it("chai stall ko nayi branch na samjhe", () => expect(topicFollowUp(BUSINESSES.chai.sample, new Set())?.id).toBe("topic-jagah"));
  it.each(["2 aur stall kholungi agle saal", "Phir doosri dukaan lungi wahan par"])("%s", (t) => expect(topicFollowUp(t, new Set())?.id).toBe("topic-branch"));
});

it("delivery par cross-question", () => expect(topicFollowUp("Hum delivery bhi dete hain", new Set())?.id).toBe("topic-delivery"));

describe("Gemini par bheed ho to", () => {
  const reply = (status: number, content = '{"ok":1}') => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
  const run = async (answers: (model: string) => Response) => {
    const used: string[] = [];
    vi.resetModules();
    vi.stubEnv("LLM_API_KEY", "x"); vi.stubEnv("LLM_MODEL", "a,b,c");
    vi.stubGlobal("fetch", async (_: string, o: { body: string }) => { const m = JSON.parse(o.body).model; used.push(m); return answers(m); });
    const { askServer } = await import("../lib/ai");
    const ask = () => askServer("s", {}).catch((e: Error) => e.message);
    return { used, first: await ask(), second: await ask() };
  };
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it("503 par agla model, aur phir wahi yaad rahe", async () => {
    const r = await run((m) => (m === "a" ? reply(503) : reply(200)));
    expect(r.first).toEqual({ ok: 1 }); expect(r.used).toEqual(["a", "b", "b"]);
  });
  it("kharab JSON par bhi agla model", async () => expect((await run((m) => (m === "a" ? reply(200, "nahi pata") : reply(200)))).first).toEqual({ ok: 1 }));
  it("sab band ho to wajah bataye", async () => expect((await run(() => reply(503))).first).toContain("a: 503, b: 503, c: 503"));
  it("galat key par turant ruke", async () => { const r = await run(() => reply(403)); expect(r.used).toEqual(["a", "a"]); expect(r.first).toContain("API key"); });
});

describe("AI ke sawaal ki jaanch", () => {
  const said = "Mera dost Ramesh doodh laata hai, 50 rupaye litre";
  const check = (o: object) => checkFollowUp({ investor: "aunty", question: "Ramesh na aaye to doodh kahan se aayega?", quote: "dost Ramesh doodh", ...o }, said, [100], []);
  it("sahi sawaal chale", () => expect(check({})).toMatchObject({ investor: "aunty", quote: "dost Ramesh doodh" }));
  it("jo kaha hi nahi, woh quote na dikhe", () => expect(check({ quote: "main crorepati hoon" })?.quote).toBeUndefined());
  it("player ka bola number chale", () => expect(check({ question: "Doodh ₹50 litre hi kyun, sasta nahi milta?" })).not.toBeNull());
  it("mann se banaya number na chale", () => expect(check({ question: "Doodh ₹80 litre kyun lete ho beta?" })).toBeNull());
  it("galat investor na chale", () => expect(check({ investor: "toString" })).toBeNull());
  it("wahi sawaal dobara na chale", () =>
    expect(checkFollowUp({ investor: "aunty", question: "Doodh kahan se aata hai?", quote: "" }, said, [], ["doodh kahan se aata hai"])).toBeNull());
});

describe("offer aur mol-bhaav", () => {
  const good = L({ price: 80, qty: 40, days: 26, cost: 50000, ask: 150000, equity: 15 });
  it("achhe dhandhe ko offer mile", () => expect(E.makeOffers(good, 0, [turn(8)], "asli").some((o) => !o.out)).toBe(true));
  it("zyada jhol par Aunty bahar", () => expect(E.makeOffer("aunty", good, 90, [turn(5)], "asli").out).toBe(true));
  it("player ka maanga hua hissa se kam offer kabhi na ho", () => {
    for (const o of E.makeOffers(good, 0, [turn(10)], "aasan")) if (!o.out) expect(o.equity).toBeGreaterThanOrEqual(15);
  });
  const offer = { investor: "seth" as const, out: false, amount: 1e5, equity: 30, floor: 22, patience: 3, reason: "" };
  it("limit par deal", () => expect(E.negotiate(offer, 22)).toMatchObject({ status: "deal", offer: { equity: 22 } }));
  it("thoda kam par counter", () => expect(E.negotiate(offer, 18)).toMatchObject({ status: "counter", offer: { equity: 26, patience: 2 } }));
  it("mazaak par chala jaye", () => expect(E.negotiate({ ...offer, patience: 2 }, 5).status).toBe("gone"));
});

describe("English", () => {
  afterEach(() => setLang("hi"));
  it.each([
    ["chai", { price: 10, qty: 100, qtyPeriod: "day", revenue: 100000, ask: 200000, equity: 10, cost: null }],
    ["momos", { price: 50, qty: 80, qtyPeriod: "day", cost: 70000, profit: 50000, ask: 300000, equity: 10 }],
    ["tiffin", { price: 80, qty: 40, qtyPeriod: "day", cost: 50000, ask: 150000, equity: 15 }],
    ["coaching", { price: 1200, qty: 45, qtyPeriod: "month", cost: 22000, profit: 50000, ask: 300000, equity: 12 }],
    ["boutique", { price: 900, qty: 60, qtyPeriod: "month", cost: 8000, ask: 400000, equity: 8 }],
  ] as const)("%s pitch", (id, want) => { setLang("en"); expect(read(id)).toMatchObject(want); });
  it("sawaal English mein", () => { setLang("en"); expect(E.findFlags(read("chai"))[0].question).toContain("Where did the other ₹70,000 come from?"); });
});

describe("taiyaar jawab", () => {
  afterEach(() => setLang("hi"));
  const cases = (["hi", "en"] as const).flatMap((lang) => (["chai", "momos", "tiffin", "coaching", "boutique"] as const).map((id) => [lang, id] as const));
  it.each(cases)("%s %s: pehla button har galti theek kare", (lang, id) => {
    setLang(lang);
    let l = read(id);
    const turns: Pick<Turn, "question" | "answer">[] = [];
    for (let i = 0; i < 7; i++) {
      const q = E.nextQuestion(l, "asli", turns, BUSINESSES[id].sample);
      const quick = E.quickAnswers(q, l);
      expect(quick.length).toBeGreaterThanOrEqual(2);
      const r = E.applyAnswer(l, q, quick[0], Boolean(q.follow));
      expect(r.paltis).toEqual([]);
      if (q.flag) expect(E.findFlags(r.ledger, "asli").map((f) => f.id)).not.toContain(q.flag);
      l = r.ledger; turns.push({ question: q, answer: quick[0] });
    }
  });
  it("Aasan mein 4 sawaal", () => expect(E.totalQuestions("aasan")).toBe(4));
  it("AI ke button mein naya number ho to hata do", () =>
    expect(checkFollowUp({ investor: "aunty", question: "Doodh kahan se aata hai beta?", quote: "", choices: ["Dairy se aata hai", "₹9,000 ka aata hai", "Pata nahi"] }, "doodh", [100], [])?.choices).toEqual(["Dairy se aata hai", "Pata nahi"]));
});

describe("asli bazaar se tulna", () => {
  const chai = (o: Partial<Ledger>) => L({ biz: "chai", price: 10, qty: 100, cost: 18000, ...o });
  const market = (l: Ledger) => E.findFlags(l).find((f) => f.id === "market");
  it("taiyaar pitch par koi market sawaal nahi", () => {
    for (const id of ["chai", "momos", "tiffin", "coaching", "boutique"] as const) expect(market({ ...read(id), biz: id })).toBeUndefined();
  });
  it("roz 2000 chai par Seth toke, range ke saath", () => {
    const f = market(chai({ qty: 2000 }))!;
    expect(f.investor).toBe("seth");
    expect(f.question).toContain("100 se 400");
  });
  it("sirf kamai boli to bhi pakde: chai stall ka mahine ka 5 lakh", () =>
    expect(market(L({ biz: "chai", revenue: 500000 }))?.expect[0]).toBe("revenue"));
  it("thoda zyada chalega, kam bikna jhol nahi, apne idea par chup", () => {
    expect(market(chai({ qty: 600 }))).toBeUndefined();
    expect(market(chai({ qty: 20 }))).toBeUndefined();
    expect(market(chai({ biz: "custom", qty: 90000 }))).toBeUndefined();
  });
  it("coaching mein roz ki ginti ko mahine mein badle", () =>
    expect(E.marketRows(L({ biz: "coaching", qty: 10, qtyPeriod: "day", days: 26 }))[0].said).toBe(260));
  it.each(["hi", "en"] as const)("galti maanne wala button number theek kare (%s)", (lang) => {
    setLang(lang);
    for (const l of [chai({ qty: 2000, revenue: 600000 }), chai({ qty: 2000 }), chai({ price: 100 }), chai({ price: 2 }), L({ biz: "chai", revenue: 500000, cost: 100000 }),
      L({ biz: "momos", price: 50, qty: 900, days: 26 }), L({ biz: "tiffin", price: 80, qty: 900, days: 26 }),
      L({ biz: "coaching", price: 1200, qty: 900, qtyPeriod: "month" }), L({ biz: "boutique", price: 900, qty: 900, qtyPeriod: "month" })]) {
      const f = market(l)!;
      const q: Question = { id: "flag-market", investor: "seth", text: f.question, flag: "market", expect: f.expect };
      const { ledger, paltis } = E.applyAnswer(l, q, E.quickAnswers(q, l)[0]);
      expect([market(ledger)?.math, paltis, E.findFlags(ledger).some((x) => x.id === "revenue")]).toEqual([undefined, [], false]);
      expect(E.applyAnswer(l, q, E.quickAnswers(q, l)[1]).ledger).toEqual(l);
    }
    setLang("hi");
  });
});

describe("Hindi mein bolna", () => {
  it("Hinglish ko Hindi script mein badle, ginti ke saath", () => {
    expect(toHindi("Beta, mahine ka kharcha ₹50,000 kaise hua?")).toBe("बेटा, महीने का खर्चा 50 हज़ार रुपये कैसे हुआ?");
    expect(toHindi("₹6,00,000 aur ₹2,88,500, ₹1,20,00,000.")).toBe("6 लाख रुपये और 2 लाख 88 हज़ार 500 रुपये, 1 करोड़ 20 लाख रुपये.");
    expect(toHindi("batao ki dukaan ki kamai kitni hai")).toBe("बताओ कि दुकान की कमाई कितनी है");
  });
  it("game ke apne saare sawaal list mein hon, andaaze se na bole", () => {
    const lines = GENERAL_QUESTIONS.map((q) => q.text);
    for (const id of ["chai", "momos", "tiffin", "coaching", "boutique"] as const)
      for (const o of [{}, { qty: 5000 }, { price: 1 }, { price: 90000 }, { cost: 10 }, { cost: 9e6 }, { cost: null }, { revenue: 10 }, { revenue: 9e6 }, { profit: 9e6 }, { ask: 9e7 }])
        lines.push(...E.findFlags({ ...read(id), biz: id, ...o }).map((f) => f.question));
    for (const w of ["pata nahi", "udhaar", "loan", "branch", "staff", "machine", "online", "delivery", "college", "taste", "sasta", "doodh", "kiraya", "papa", "barish", "marketing", "grahak", "haan"]) lines.push(topicFollowUp(w, new Set())!.question);
    const missing = new Set(lines.flatMap((l) => l.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !WORDS.has(w)));
    expect([...missing]).toEqual([]);
    expect(lines.map(toHindi).filter((l) => /[a-z₹]/i.test(l))).toEqual([]);
  });
  it("AI ki Hindi tabhi le jab ginti wahi ho aur script Hindi ho", () => {
    const q = "Roz 2,000 chai kaise bikti hai?";
    expect(checkSpoken("रोज़ 2000 चाय कैसे बिकती है?", q)).toBe("रोज़ 2 हज़ार चाय कैसे बिकती है?");
    expect(checkSpoken("रोज़ 3000 चाय कैसे बिकती है?", q)).toBeUndefined();
    expect(checkSpoken("Roz 2000 chai kaise bikti hai?", q)).toBeUndefined();
    expect(checkSpoken(undefined, q)).toBeUndefined();
  });
});

it("sound effects: chhote, aur har sur browser bajaa sake", () => {
  for (const notes of Object.values(SOUNDS)) for (const [at, dur, from, to, , vol] of notes) {
    expect(at + dur).toBeLessThan(1.5);
    expect(Math.min(dur, from, to, vol)).toBeGreaterThan(0); // exponentialRamp zero par error deta hai
    expect(vol).toBeLessThanOrEqual(1);
  }
});

it("leaderboard: ek naam ek baar, sabse achha score", () =>
  expect(E.bestPerPlayer([{ player: "Riya", n: 80 }, { player: "Aman", n: 60 }, { player: "riya ", n: 40 }])).toEqual([{ player: "Riya", n: 80 }, { player: "Aman", n: 60 }]));

describe("score aur AI guard", () => {
  it("0 se 100 ke beech", () => {
    const l = L({ ask: 1e5, equity: 10 });
    expect(E.finalScore({ ledger: l, jhol: 0, turns: [turn(10)], deal: { investor: "josh", amount: 1e5, equity: 10 }, pitchFields: 5 }).total).toBe(100);
    expect(E.finalScore({ ledger: l, jhol: 100, turns: [], deal: null, pitchFields: 0 }).total).toBe(0);
  });
  it("AI ka mann se banaya number pakde", () => {
    expect(E.numbersAreHonest("Beta, ₹30,000 hi to hua", [30000])).toBe(true);
    expect(E.numbersAreHonest("Beta, ₹45,000 hi to hua", [30000])).toBe(false);
  });
});
