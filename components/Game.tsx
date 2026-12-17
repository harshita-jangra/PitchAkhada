"use client";
import { useEffect, useRef, useState } from "react";
import { BIZ_IDS, BUSINESSES, INVESTOR_IDS, INVESTORS, LEVELS } from "@/lib/content";
import * as C from "@/lib/client";
import * as E from "@/lib/engine";
import { emptyLedger, ledgerFromPitch } from "@/lib/parse";
import type { BizId, Deal, Flag, FollowUp, InvestorId, Ledger, Level, Offer, Palti, Question, Turn } from "@/lib/types";
import { hush, speak } from "@/lib/voice";
import { JholMeter, Khata, TalkBox, Timer } from "./Bits";
import { Portrait, type Mood } from "./Portrait";

type Stage = "home" | "pitch" | "khata" | "sawaal" | "deal" | "result";
const VOICE: Record<InvestorId, number> = { aunty: 1.35, seth: 0.7, josh: 1.05 };
const PITCH_SECONDS = 60;
const moodOf = (trust: number): Mood => (trust >= 60 ? "happy" : trust >= 38 ? "ok" : "angry");

/** AI na ho to investor yeh bolte hain. */
const REACTIONS: Record<InvestorId, [string, string, string]> = {
  aunty: ["Wah beta, yeh hui na baat.", "Theek hai, par poora hisaab likh kar rakha karo.", "Beta, baat ghuma mat. Seedha jawab do."],
  seth: ["Hmm. Pehli baar koi sahi jawab mila.", "Aadhi baat samajh aayi, aadhi nahi.", "Yeh jawab to mera munshi bhi nahi maanega."],
  josh: ["Bhai, maza aa gaya! Yeh scale hoga!", "Idea mast hai, details thodi aur chahiye bhai.", "Bhai, josh hai par jawab kahan hai?"],
};

export default function Game() {
  const [stage, setStage] = useState<Stage>("home");
  const [player, setPlayer] = useState("");
  const [biz, setBiz] = useState<BizId>("chai");
  const [customName, setCustomName] = useState("");
  const [level, setLevel] = useState<Level>("asli");
  const [sound, setSound] = useState(false);
  const [challenge, setChallenge] = useState<C.Challenge | null>(null);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);

  const [pitch, setPitch] = useState("");
  const [pitchFields, setPitchFields] = useState(0);
  const [ledger, setLedger] = useState<Ledger>(emptyLedger());
  const [raised, setRaised] = useState<Flag[]>([]);
  const [paltis, setPaltis] = useState<Palti[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState("");
  const [opening, setOpening] = useState<FollowUp | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [deal, setDeal] = useState<Deal | null>(null);

  const top = useRef<HTMLHeadingElement>(null);
  const bizName = biz === "custom" ? customName.trim() || "Apna dhandha" : BUSINESSES[biz].name;
  const openFlags = E.findFlags(ledger, level);
  const jhol = E.jholMeter(openFlags, raised, paltis);
  const trust = (id: InvestorId) => E.trustOf(id, jhol, turns);

  useEffect(() => {
    if (C.PREVIEW) { C.warmUp(); return; }
    const q = new URLSearchParams(location.search);
    const total = Number(q.get("total")), b = q.get("business") as BizId, l = q.get("level") as Level, by = q.get("by")?.slice(0, 20);
    if (by && Number.isInteger(total) && total >= 0 && total <= 100 && BIZ_IDS.includes(b) && l in LEVELS) {
      setChallenge({ by, total, business: b, level: l }); setBiz(b); setLevel(l);
    }
  }, []);
  // Nayi screen par upar jao aur screen reader ko heading batao
  useEffect(() => { if (stage !== "home") { window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); } }, [stage]);
  useEffect(() => { if (sound && stage === "sawaal" && question) speak(question.text, VOICE[question.investor]); return hush; }, [question, sound, stage]);

  const go = (s: Stage) => { hush(); setStage(s); };
  const restart = () => {
    setPitch(""); setRaised([]); setPaltis([]); setTurns([]); setQuestion(null); setAnswer(""); setOffers([]); setDeal(null); go("home");
  };
  const addRaised = (list: Flag[], flags: Flag[]) => [...list, ...flags.filter((f) => !list.some((r) => r.id === f.id))];

  async function finishPitch() {
    if (busy) return;
    setBusy(true);
    const base = emptyLedger(BUSINESSES[biz].period, BUSINESSES[biz].days);
    let next = ledgerFromPitch(pitch, base);
    const ai = await C.aiRead(pitch);
    if (ai) {
      setLive(true);
      // AI ka number pehle, aur jo AI ne chhoda woh parser se
      for (const [k, v] of Object.entries(ai.ledger)) if (v != null) next = { ...next, [k]: v };
    } else setLive(false);
    setOpening(ai?.opening ?? null);
    setLedger(next); setPitchFields(E.countPitchFields(next)); setBusy(false); go("khata");
  }

  function startQuestions() {
    setRaised(E.findFlags(ledger, level)); setQuestion(E.nextQuestion(ledger, level, [], pitch, opening)); setAnswer(""); go("sawaal");
  }

  async function submitAnswer() {
    if (!question || busy) return;
    setBusy(true);
    const said = answer.trim();
    const numbers = [...Object.values(ledger).filter((v): v is number => typeof v === "number"), E.trueRevenue(ledger), E.trueProfit(ledger)];
    const ai = said ? await C.aiJudge({
      investor: question.investor, business: bizName, pitch, question: question.text, answer: said, numbers, ledger: { ...ledger },
      history: turns.map((t) => ({ investor: t.question.investor, question: t.question.text, answer: t.answer })),
    }) : null;
    if (said) setLive(Boolean(ai));
    // AI ho to wahi batata hai ki number sach mein badla ya baat kisi aur cheez ki thi
    const { ledger: next, paltis: newPaltis } = E.applyAnswer(ledger, question, said, ai ? !ai.contradiction : Boolean(question.follow));
    let score = E.scoreAnswer(said);
    // Poocha gaya hisaab theek kar diya to jawab achha hi maana jaye
    if (question.flag && !E.findFlags(next, level).some((f) => f.id === question.flag)) score = Math.max(score, 7);
    const lines = REACTIONS[question.investor];
    let reaction = score >= 7 ? lines[0] : score >= 4 ? lines[1] : lines[2];
    if (ai) { score = ai.score; reaction = ai.reaction || reaction; }
    if (newPaltis.length) {
      const p = newPaltis[0];
      reaction = `Ruko! Pehle ${E.FIELD_NAMES[p.field].toLowerCase()} ${p.from.toLocaleString("en-IN")} bola tha, ab ${p.to.toLocaleString("en-IN")}? Yeh to palti maar di!`;
    }
    const allTurns = [...turns, { question, answer: said || "(koi jawab nahi)", score, reaction }];
    const allPaltis = [...paltis, ...newPaltis];
    const flags = E.findFlags(next, level);
    const allRaised = addRaised(raised, flags);
    setLedger(next); setPaltis(allPaltis); setTurns(allTurns); setRaised(allRaised); setAnswer(""); setBusy(false);
    if (allTurns.length >= E.TOTAL_QUESTIONS) {
      setQuestion(null);
      setOffers(E.makeOffers(next, E.jholMeter(flags, allRaised, allPaltis), allTurns, level));
    } else setQuestion(E.nextQuestion(next, level, allTurns, pitch, ai?.next ?? null));
  }

  const H = ({ children }: { children: React.ReactNode }) => <h1 ref={top} tabIndex={-1}>{children}</h1>;
  const panel = (speaker?: InvestorId) => (
    <ul className="panel">
      {INVESTOR_IDS.map((id) => (
        <li key={id} className={speaker && speaker !== id ? "dim" : ""}>
          <Portrait id={id} mood={stage === "home" ? (id === "josh" ? "happy" : id === "seth" ? "angry" : "ok") : moodOf(trust(id))} />
          <b>{INVESTORS[id].name}</b>
          {stage === "home" ? <span>{INVESTORS[id].line}</span> : <span>Bharosa {trust(id)}</span>}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <header className="bar">
        <button type="button" className="brand" onClick={restart}>PitchAkhada</button>
        {typeof speechSynthesis !== "undefined" && stage !== "home" && (
          <button type="button" className="plain" aria-pressed={sound} onClick={() => { if (sound) hush(); setSound(!sound); }}>{sound ? "Awaaz band karo" : "Awaaz chalu karo"}</button>
        )}
      </header>

      {stage === "home" && (
        <main className="home">
          <section className="board">
            <h1>Pitch karo. Par hisaab pakka rakhna.</h1>
            <p>Apna dhandha 3 AI investors ko becho. Number galat bola to pakde jaoge.</p>
            {panel()}
          </section>
          <form className="setup" onSubmit={(e) => { e.preventDefault(); setLedger(emptyLedger(BUSINESSES[biz].period, BUSINESSES[biz].days)); go("pitch"); }}>
            {challenge && <p className="challenge"><b>{challenge.by}</b> ne {challenge.total} score kiya hai. Ab aapki baari.</p>}
            <label htmlFor="player">Aapka naam</label>
            <input id="player" required maxLength={20} value={player} autoComplete="nickname" onChange={(e) => setPlayer(e.target.value)} />
            <fieldset><legend>Dhandha chuno</legend>
              <div className="picks">{BIZ_IDS.map((id) => (
                <label key={id} className="pick"><input type="radio" name="biz" checked={biz === id} onChange={() => setBiz(id)} /><span>{BUSINESSES[id].name}</span></label>
              ))}</div>
            </fieldset>
            {biz === "custom" && <><label htmlFor="custom">Dhandhe ka naam</label><input id="custom" required maxLength={40} value={customName} onChange={(e) => setCustomName(e.target.value)} /></>}
            <fieldset><legend>Level</legend>
              <div className="picks">{(Object.keys(LEVELS) as Level[]).map((id) => (
                <label key={id} className="pick"><input type="radio" name="level" checked={level === id} onChange={() => setLevel(id)} /><span>{LEVELS[id].name}<small>{LEVELS[id].line}</small></span></label>
              ))}</div>
            </fieldset>
            <button className="go">Akhade mein utro</button>
            {C.PREVIEW && <p className="demo">Is demo mein investors Claude se sochte hain. Pehli baar permission maangega, aur aapki Claude usage kaam aayegi.</p>}
          </form>
          <Board />
        </main>
      )}

      {stage === "pitch" && (
        <main className="stage">
          {H({ children: level === "aasan" ? "Apni pitch do" : "60 second mein pitch karo" })}
          {panel()}
          <div className="split">
            <div>
              <TalkBox id="pitch" rows={7} label={`${bizName}: aapki pitch`} value={pitch} onChange={setPitch} hint="Mera dhandha..." />
              <div className="acts">
                <button type="button" className="go" disabled={busy || pitch.trim().length < 15} onClick={finishPitch}>{busy ? "Hisaab likh rahe hain..." : "Pitch khatam"}</button>
                {BUSINESSES[biz].sample && <button type="button" className="plain" onClick={() => setPitch(BUSINESSES[biz].sample)}>Sample pitch bharo</button>}
              </div>
            </div>
            <aside className="note">
              {level === "aasan" ? <p>Aasan level mein time ki tension nahi.</p> : <Timer seconds={PITCH_SECONDS} paused={busy} onEnd={() => { if (pitch.trim().length >= 15) void finishPitch(); }} />}
              <p>Yeh 5 cheezein zaroor bolo:</p>
              <ul><li>Ek cheez ka daam</li><li>Kitni bikti hai</li><li>Mahine ka kharcha</li><li>Kitna paisa chahiye</li><li>Kitna hissa doge</li></ul>
            </aside>
          </div>
        </main>
      )}

      {stage === "khata" && (
        <main className="stage narrow">
          {H({ children: "Humne yeh suna" })}
          <p>Koi number galat suna ho to theek karo. Daam, bikri, paisa aur hissa zaroori hain.</p>
          <form onSubmit={(e) => { e.preventDefault(); startQuestions(); }}>
            <Khata ledger={ledger} onChange={setLedger} />
            <div className="acts">
              <button className="go" disabled={!(ledger.price && ledger.qty && ledger.ask && ledger.equity && ledger.equity <= 100)}>Haan, yahi bola tha</button>
              <button type="button" className="plain" onClick={() => go("pitch")}>Pitch badlo</button>
            </div>
          </form>
        </main>
      )}

      {stage === "sawaal" && (
        <main className="stage">
          {H({ children: question ? `Sawaal ${turns.length + 1} / ${E.TOTAL_QUESTIONS}` : "Sawaal khatam" })}
          {panel(question?.investor)}
          <div className="split">
            <div aria-live="polite">
              {turns.length > 0 && <p className="react"><b>{INVESTORS[turns.at(-1)!.question.investor].name}:</b> {turns.at(-1)!.reaction}</p>}
              {question ? (
                <>
                  <blockquote className={`bubble ${question.investor}`}>{question.quote && <small>Aapne kaha: “{question.quote}”</small>}{question.text}</blockquote>
                  <TalkBox id="answer" label="Aapka jawab" rows={4} value={answer} onChange={setAnswer} hint="Galti ho to maan lo, sahi number bata do." />
                  <div className="acts">
                    <button type="button" className="go" disabled={busy || !answer.trim()} onClick={submitAnswer}>{busy ? "Soch rahe hain..." : "Jawab do"}</button>
                    {LEVELS[level].seconds > 0 && <Timer key={question.id} seconds={LEVELS[level].seconds} paused={busy} onEnd={submitAnswer} />}
                  </div>
                </>
              ) : <button type="button" className="go" onClick={() => go("deal")}>Offer dekho</button>}
              {!live && <p className="demo">{C.PREVIEW ? "Demo version:" : "Demo mode:"} AI nahi juda hai, isliye sawaal, score aur reactions game ke niyam se aa rahe hain.</p>}
            </div>
            <aside><JholMeter value={jhol} /><Khata ledger={ledger} /></aside>
          </div>
        </main>
      )}

      {stage === "deal" && (
        <main className="stage">
          {H({ children: deal ? "Deal pakki!" : offers.every((o) => o.out) ? "Teeno investor bahar" : "Ab mol-bhaav karo" })}
          <p>Aapne maanga: {E.rupees(ledger.ask ?? 0)}, badle mein {ledger.equity}% hissa.</p>
          <div className="offers">
            {offers.map((o, i) => (
              <OfferCard key={o.investor} offer={o} wanted={ledger.equity ?? 1} mood={o.out ? "angry" : moodOf(trust(o.investor))} closed={Boolean(deal)} won={deal?.investor === o.investor}
                onChange={(next) => setOffers(offers.map((x, j) => (j === i ? next : x)))}
                onDeal={(d) => { setDeal(d); if (sound) speak("Deal pakki!", VOICE[d.investor]); }} />
            ))}
          </div>
          <div className="acts"><button type="button" className="go" onClick={() => go("result")}>{deal || offers.every((o) => o.out) ? "Score card dekho" : "Koi deal nahi, score dekho"}</button></div>
        </main>
      )}

      {stage === "result" && (
        <Result H={H} {...{ player, biz, bizName, level, ledger, pitch, pitchFields, raised, openFlags, paltis, turns, jhol, deal, offers, challenge }} onRestart={restart} />
      )}
    </>
  );
}

function OfferCard({ offer, wanted, mood, closed, won, onChange, onDeal }: {
  offer: Offer; wanted: number; mood: Mood; closed: boolean; won: boolean; onChange: (o: Offer) => void; onDeal: (d: Deal) => void;
}) {
  const [counter, setCounter] = useState(Math.min(wanted, Math.max(1, offer.equity)));
  const [line, setLine] = useState(offer.reason);
  const close = (equity: number) => onDeal({ investor: offer.investor, amount: offer.amount, equity });
  const ask = () => {
    const r = E.negotiate(offer, counter);
    setLine(r.line); onChange(r.offer);
    if (r.status === "deal") close(r.offer.equity);
  };
  return (
    <article className={`offer ${offer.out ? "out" : ""} ${won ? "won" : ""}`}>
      <Portrait id={offer.investor} mood={won ? "happy" : mood} />
      <h2>{INVESTORS[offer.investor].name}</h2>
      {offer.out ? <p className="big">Bahar</p> : <p className="big">{E.rupees(offer.amount)}<span>badle mein {offer.equity}%</span></p>}
      <p aria-live="polite">{line}</p>
      {!offer.out && !closed && (
        <>
          <button type="button" className="go" onClick={() => close(offer.equity)}>Offer lo</button>
          {offer.equity > wanted && (
            <div className="haggle">
              <label htmlFor={`c-${offer.investor}`}>Mera jawab: <b>{counter}%</b></label>
              <input id={`c-${offer.investor}`} type="range" min={1} max={offer.equity} value={Math.min(counter, offer.equity)} onChange={(e) => setCounter(Number(e.target.value))} />
              <button type="button" className="plain" onClick={ask}>Mol-bhaav karo</button>
              <small>{offer.patience} mauke bache</small>
            </div>
          )}
        </>
      )}
    </article>
  );
}

function Result(p: {
  H: (x: { children: React.ReactNode }) => React.ReactNode; player: string; biz: BizId; bizName: string; level: Level; ledger: Ledger; pitch: string; pitchFields: number;
  raised: Flag[]; openFlags: Flag[]; paltis: Palti[]; turns: Turn[]; jhol: number; deal: Deal | null; offers: Offer[]; challenge: C.Challenge | null; onRestart: () => void;
}) {
  const score = E.finalScore(p);
  const [saved, setSaved] = useState<null | boolean>(null);
  const [copied, setCopied] = useState("");
  const [better, setBetter] = useState("");
  const [busy, setBusy] = useState(false);
  const stillOpen = new Set(p.openFlags.map((f) => f.id));
  const weakest = [...p.turns].sort((a, b) => a.score - b.score)[0];
  const parts: [string, number, number][] = [["Hisaab", score.hisaab, 40], ["Jawab", score.jawab, 30], ["Deal", score.deal, 20], ["Pitch", score.pitch, 10]];

  async function improve() {
    setBusy(true);
    const l = p.ledger, cost = l.cost;
    const facts: Record<string, number> = { price: l.price!, qty: l.qty!, revenue: E.trueRevenue(l), ask: l.ask!, equity: l.equity! };
    if (cost != null) { facts.cost = cost; facts.profit = E.trueRevenue(l) - cost; }
    const ai = await C.aiCoach({ business: p.bizName, pitch: p.pitch, facts, mistakes: p.raised.map((f) => f.math) });
    setBetter(ai?.pitch ?? [
      `Namaste, main ${p.player} hoon, aur mera dhandha hai ${p.bizName}.`,
      `Ek ka daam ${E.rupees(l.price!)} hai, aur ${l.qtyPeriod === "day" ? "roz" : "mahine mein"} ${l.qty} bikte hain. Yaani mahine ki kamai ${E.rupees(facts.revenue)}.`,
      cost != null ? (facts.profit > 0 ? `Kharcha ${E.rupees(cost)} nikaalkar ${E.rupees(facts.profit)} bachta hai.` : `Kharcha abhi ${E.rupees(cost)} hai, aur use kam karne ka mera plan yeh hai: [apna plan bolo].`) : "Mahine ka kharcha hai [apna asli kharcha bolo].",
      `Mujhe ${E.rupees(l.ask!)} chahiye, badle mein ${l.equity}% hissa. Yeh paisa lagega [kahan lagega, yeh bolo].`,
    ].join(" "));
    setBusy(false);
  }
  async function share() {
    const line = `Maine PitchAkhada mein ${score.total}/100 score kiya (${score.title}). Jhol Meter: ${p.jhol}. Tum kitna karoge?`;
    const text = C.PREVIEW ? line : `${line}\n${C.challengeLink({ by: p.player, total: score.total, business: p.biz, level: p.level })}`;
    try { await navigator.clipboard.writeText(text); setCopied("Copy ho gaya. Ab dost ko bhej do."); } catch { setCopied(text); }
  }

  return (
    <main className="stage">
      {p.H({ children: score.title })}
      {p.challenge && <p className="challenge">{score.total > p.challenge.total ? `Aapne ${p.challenge.by} ko hara diya!` : score.total === p.challenge.total ? `${p.challenge.by} ke barabar!` : `${p.challenge.by} abhi ${p.challenge.total - score.total} number aage hai.`}</p>}
      <div className="split">
        <section className="card">
          <p className="total"><b>{score.total}</b> / 100</p>
          {parts.map(([name, got, max]) => (
            <div className="part" key={name}><span>{name}</span><div><i style={{ width: `${(got / max) * 100}%` }} /></div><b>{got}/{max}</b></div>
          ))}
          <p>{p.deal ? `${INVESTORS[p.deal.investor].name} ne ${E.rupees(p.deal.amount)} diye, ${p.deal.equity}% hisse ke badle.` : "Is baar koi deal nahi hui."}</p>
          <div className="acts">
            <button type="button" className="go" onClick={share}>Dost ko challenge karo</button>
            <button type="button" className="plain" disabled={saved != null} onClick={async () => setSaved((await C.saveGame({ player: p.player, business: p.biz, level: p.level, score, jhol: p.jhol })).shared)}>
              {saved == null ? "Leaderboard mein daalo" : saved ? "Leaderboard mein aa gaya" : "Is browser mein save ho gaya"}
            </button>
          </div>
          {copied && <p role="status">{copied}</p>}
        </section>
        <section className="report">
          <JholMeter value={p.jhol} />
          <h2>Kahan pakde gaye</h2>
          {p.raised.length + p.paltis.length === 0 ? <p>Kahin nahi. Aapka hisaab ekdum saaf tha.</p> : (
            <ul>
              {p.raised.map((f) => <li key={f.id}><b>{f.title}</b> {f.math}. <em>{stillOpen.has(f.id) ? "Aakhir tak theek nahi hua." : "Aapne theek kar liya."}</em></li>)}
              {p.paltis.map((x, i) => <li key={i}><b>Palti maari</b> {E.FIELD_NAMES[x.field]}: pehle {x.from.toLocaleString("en-IN")}, phir {x.to.toLocaleString("en-IN")}.</li>)}
            </ul>
          )}
          {weakest && <><h2>Sabse kamzor jawab</h2><p><b>{weakest.question.text}</b></p><p>Aapne kaha: {weakest.answer} <em>({weakest.score}/10)</em></p></>}
        </section>
      </div>
      <section className="coach">
        <h2>Agli baar kaise bolein</h2>
        {better ? <p className="better">{better}</p> : <button type="button" className="plain" disabled={busy} onClick={improve}>{busy ? "Likh rahe hain..." : "Behtar pitch dikhao"}</button>}
      </section>
      <div className="acts"><button type="button" className="go" onClick={p.onRestart}>Dobara khelo</button></div>
    </main>
  );
}

function Board() {
  const [board, setBoard] = useState<{ shared: boolean; rows: C.BoardRow[] } | null>(null);
  useEffect(() => { void C.loadBoard().then(setBoard); }, []);
  if (!board) return null;
  return (
    <section className="leaders">
      <h2>{board.shared ? "Leaderboard" : "Is browser ke top score"}</h2>
      {board.rows.length === 0 ? <p>Abhi koi score nahi hai. Pehla number aapka ho sakta hai.</p> : (
        <ol>{board.rows.map((r) => <li key={r.id}><b>{r.player}</b><span>{BUSINESSES[r.business]?.name}, {LEVELS[r.level]?.name}</span><strong>{r.total}</strong></li>)}</ol>
      )}
    </section>
  );
}
