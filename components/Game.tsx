"use client";
import { useEffect, useRef, useState } from "react";
import { BIZ_IDS, BUSINESSES, INVESTOR_IDS, INVESTORS, LEVELS } from "@/lib/content";
import * as C from "@/lib/client";
import * as E from "@/lib/engine";
import { emptyLedger, ledgerFromPitch } from "@/lib/parse";
import { MARKET } from "@/lib/market";
import type { BizId, Deal, Flag, FollowUp, InvestorId, Ledger, Level, Offer, Palti, Question, Turn } from "@/lib/types";
import { type Lang, setLang as useWords, t } from "@/lib/lang";
import { play, readSound, setSoundOn } from "@/lib/sound";
import { hush, speak } from "@/lib/voice";
import { JholMeter, Khata, TalkBox, Timer } from "./Bits";
import { Portrait, type Mood } from "./Portrait";

type Stage = "home" | "pitch" | "khata" | "sawaal" | "deal" | "result";
const VOICE: Record<InvestorId, number> = { aunty: 1.15, seth: 0.85, josh: 1 };
const PITCH_SECONDS = 60;
const moodOf = (trust: number): Mood => (trust >= 60 ? "happy" : trust >= 38 ? "ok" : "angry");

/** AI na ho to investor yeh bolte hain. */
const REACTIONS: Record<InvestorId, [string, string][]> = {
  aunty: [["Wah beta, yeh hui na baat.", "Wah beta, now that is an answer."], ["Theek hai, par poora hisaab likh kar rakha karo.", "Okay, but write down the full accounts."], ["Beta, baat ghuma mat. Seedha jawab do.", "Beta, don't go around in circles. Answer me."]],
  seth: [["Hmm. Pehli baar koi sahi jawab mila.", "Hmm. Finally, a proper answer."], ["Aadhi baat samajh aayi, aadhi nahi.", "I understood half of that."], ["Yeh jawab to mera munshi bhi nahi maanega.", "Even my clerk would not accept that."]],
  josh: [["Bhai, maza aa gaya! Yeh scale hoga!", "Bhai, I love it! This will scale!"], ["Idea mast hai, details thodi aur chahiye bhai.", "Great idea, but I need more details, bhai."], ["Bhai, josh hai par jawab kahan hai?", "Bhai, good energy, but where is the answer?"]],
};

export default function Game() {
  const [stage, setStage] = useState<Stage>("home");
  const [player, setPlayer] = useState("");
  const [biz, setBiz] = useState<BizId>("chai");
  const [customName, setCustomName] = useState("");
  const [level, setLevel] = useState<Level>("aasan");
  const [lang, setLang] = useState<Lang>("hi");
  useWords(lang);
  const [sound, setSound] = useState(false); // sawaal bolkar sunana
  const [fx, setFx] = useState(true); // tap, cha-ching jaise sound effects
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
  const bizName = biz === "custom" ? customName.trim() || t("Apna dhandha", "My business") : BUSINESSES[biz].name;
  const openFlags = E.findFlags(ledger, level);
  const jhol = E.jholMeter(openFlags, raised, paltis);
  const trust = (id: InvestorId) => E.trustOf(id, jhol, turns);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setFx(readSound());
    const asked = q.get("lang");
    setLang(asked === "en" || asked === "hi" ? asked : C.readLang() ?? "hi");
    if (C.PREVIEW) { C.warmUp(); return; }
    const total = Number(q.get("total")), b = q.get("business") as BizId, l = q.get("level") as Level, by = q.get("by")?.slice(0, 20);
    if (by && Number.isInteger(total) && total >= 0 && total <= 100 && BIZ_IDS.includes(b) && l in LEVELS) {
      setChallenge({ by, total, business: b, level: l }); setBiz(b); setLevel(l);
    }
  }, []);
  useEffect(() => { document.documentElement.lang = lang === "en" ? "en-IN" : "hi-Latn"; }, [lang]);
  // Har button par halki si "tik". Pehla tap hi browser mein awaaz ka taala bhi kholta hai
  useEffect(() => {
    const tap = (e: MouseEvent) => { if ((e.target as Element).closest?.("button, .pick")) play("tap"); };
    document.addEventListener("click", tap, true);
    return () => document.removeEventListener("click", tap, true);
  }, []);
  // Nayi screen par upar jao aur screen reader ko heading batao
  useEffect(() => { if (stage !== "home") { window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); } }, [stage]);
  useEffect(() => { if (sound && stage === "sawaal" && question) speak(question.text, VOICE[question.investor], question.spoken); return hush; }, [question, sound, stage]);

  const go = (s: Stage) => { hush(); setStage(s); };
  const restart = () => {
    setPitch(""); setRaised([]); setPaltis([]); setTurns([]); setQuestion(null); setAnswer(""); setOffers([]); setDeal(null); go("home");
  };
  const addRaised = (list: Flag[], flags: Flag[]) => [...list, ...flags.filter((f) => !list.some((r) => r.id === f.id))];

  async function finishPitch() {
    if (busy) return;
    setBusy(true);
    const base = { ...emptyLedger(BUSINESSES[biz].period, BUSINESSES[biz].days), biz };
    let next = ledgerFromPitch(pitch, base);
    const ai = await C.aiRead(pitch);
    if (ai) {
      setLive(true);
      // AI ka number pehle, aur jo AI ne chhoda woh parser se
      for (const [k, v] of Object.entries(ai.ledger)) if (v != null) next = { ...next, [k]: v };
    } else setLive(false);
    setOpening(ai?.opening ?? null);
    setLedger(next); setPitchFields(E.countPitchFields(next)); setBusy(false);
    // Taiyaar pitch jaisi ki taisi bheji to number dobara poochne ki zaroorat nahi
    if (level === "aasan" && pitch === BUSINESSES[biz].sample) startQuestions(next, ai?.opening ?? null);
    else go("khata");
  }

  function startQuestions(l: Ledger, first: FollowUp | null) {
    const q = E.nextQuestion(l, level, [], pitch, first);
    setRaised(E.findFlags(l, level)); setQuestion(q); setAnswer(""); go("sawaal");
    if (q.flag && !sound) play("jhol", 0.15);
  }

  async function submitAnswer(tapped?: string) {
    if (!question || busy) return;
    setBusy(true);
    const said = (tapped ?? answer).trim();
    if (tapped) setAnswer(tapped);
    const numbers = [...Object.values(ledger).filter((v): v is number => typeof v === "number"), E.trueRevenue(ledger), ...(question.flag === "market" ? E.saidNumbers(question.text) : []), ...(ledger.cost == null ? [] : [E.trueProfit(ledger)])];
    const ai = said ? await C.aiJudge({
      investor: question.investor, business: bizName, pitch, question: question.text, answer: said, numbers, ledger: { ...ledger },
      history: turns.map((x) => ({ investor: x.question.investor, question: x.question.text, answer: x.answer })),
    }) : null;
    if (said) setLive(Boolean(ai));
    // AI ho to wahi batata hai ki number sach mein badla ya baat kisi aur cheez ki thi
    const { ledger: next, paltis: newPaltis } = E.applyAnswer(ledger, question, said, ai ? !ai.contradiction : Boolean(question.follow));
    let score = E.scoreAnswer(said);
    // Poocha gaya hisaab theek kar diya to jawab achha hi maana jaye
    if (question.flag && !E.findFlags(next, level).some((f) => f.id === question.flag)) score = Math.max(score, 7);
    const lines = REACTIONS[question.investor];
    let reaction = t(...(score >= 7 ? lines[0] : score >= 4 ? lines[1] : lines[2]));
    if (ai) { score = ai.score; reaction = ai.reaction || reaction; }
    if (newPaltis.length) {
      const p = newPaltis[0];
      const [a, b, what] = [p.from.toLocaleString("en-IN"), p.to.toLocaleString("en-IN"), E.fieldName(p.field)];
      reaction = t(`Ruko! "${what}" pehle ${a} bola tha, ab ${b}? Yeh to palti maar di!`, `Wait! For "${what}" you said ${a} before, now ${b}? You changed your story!`);
    }
    const allTurns = [...turns, { question, answer: said || t("(koi jawab nahi)", "(no answer)"), score, reaction }];
    const allPaltis = [...paltis, ...newPaltis];
    const flags = E.findFlags(next, level);
    const allRaised = addRaised(raised, flags);
    play(newPaltis.length ? "palti" : score >= 7 ? "good" : score >= 4 ? "tap" : "bad");
    setLedger(next); setPaltis(allPaltis); setTurns(allTurns); setRaised(allRaised); setAnswer(""); setBusy(false);
    if (allTurns.length >= E.totalQuestions(level)) {
      setQuestion(null);
      setOffers(E.makeOffers(next, E.jholMeter(flags, allRaised, allPaltis), allTurns, level));
    } else {
      const q = E.nextQuestion(next, level, allTurns, pitch, ai?.next ?? null);
      setQuestion(q);
      if (q.flag && !sound) play("jhol", 0.6); // awaaz chalu ho to sawaal saaf sunai de
    }
  }

  const H = ({ children }: { children: React.ReactNode }) => <h1 ref={top} tabIndex={-1}>{children}</h1>;
  const panel = (speaker?: InvestorId) => (
    <ul className="panel">
      {INVESTOR_IDS.map((id) => (
        <li key={id} className={speaker && speaker !== id ? "dim" : ""}>
          <Portrait id={id} mood={stage === "home" ? (id === "josh" ? "happy" : id === "seth" ? "angry" : "ok") : moodOf(trust(id))} />
          <b>{INVESTORS[id].name}</b>
          {stage === "home" ? <span>{INVESTORS[id].line}</span> : <span>{t("Bharosa", "Trust")} {trust(id)}</span>}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <header className="bar">
        <button type="button" className="brand" onClick={restart}>PitchAkhada</button>
        {stage !== "home" && (
          <div className="sounds">
            {typeof speechSynthesis !== "undefined" && (
              <button type="button" className="plain" aria-pressed={sound} onClick={() => { if (sound) hush(); setSound(!sound); }}>{sound ? t("Bolna band", "Stop voice") : t("Sawaal sunao", "Read aloud")}</button>
            )}
            <button type="button" className="plain fx" aria-pressed={fx} aria-label={t("Sound effects", "Sound effects")} title={fx ? t("Sound band karo", "Turn sounds off") : t("Sound chalu karo", "Turn sounds on")}
              onClick={() => { setSoundOn(!fx); setFx(!fx); if (!fx) play("good"); }}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{fx ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
              </svg>
            </button>
          </div>
        )}
        {stage === "home" && (
          <div className="lang" role="group" aria-label="Language">
            {(["hi", "en"] as Lang[]).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); C.keepLang(l); }}>{l === "hi" ? "Hinglish" : "English"}</button>)}
          </div>
        )}
      </header>

      {stage === "home" && (
        <main className="home">
          <section className="board">
            <h1>{t("Dukaan aapki, paisa inka. Nikalwa paoge?", "Your shop, their money. Can you get it?")}</h1>
            <p>{t("Yeh ek game hai. Aap dukaandaar ho, aur in 3 AI investors se paisa maang rahe ho.", "This is a game. You run a small shop and ask these 3 AI investors for money.")}</p>
            <ol className="how">
              <li>{t("Apna dhandha batao. Taiyaar lines mil jayengi.", "Tell them about your shop. We give you ready lines.")}</li>
              <li>{t("Unke sawaalon ka jawab do. Button dabao ya khud likho.", "Answer their questions. Tap a button or type.")}</li>
              <li>{t("Hisaab sahi raha to paisa milega. Galat bola to pakde jaoge!", "Get the numbers right to win the money. Get them wrong and you are caught!")}</li>
            </ol>
            {panel()}
          </section>
          <form className="setup" onSubmit={(e) => { e.preventDefault(); setLedger(emptyLedger(BUSINESSES[biz].period, BUSINESSES[biz].days)); setPitch(BUSINESSES[biz].sample); go("pitch"); }}>
            {challenge && <p className="challenge"><b>{challenge.by}</b> {t(`ne ${challenge.total} score kiya hai. Ab aapki baari.`, `scored ${challenge.total}. Your turn.`)}</p>}
            <label htmlFor="player">{t("Aapka naam", "Your name")}</label>
            <input id="player" required maxLength={20} value={player} autoComplete="nickname" onChange={(e) => setPlayer(e.target.value)} />
            <p className="demo">{t("Naam aur score leaderboard par sabko dikhega. Nickname bhi chalega.", "Everyone can see your name and score on the leaderboard. A nickname is fine.")}</p>
            <fieldset><legend>{t("Dhandha chuno", "Choose a shop")}</legend>
              <div className="picks">{BIZ_IDS.map((id) => (
                <label key={id} className="pick"><input type="radio" name="biz" checked={biz === id} onChange={() => setBiz(id)} /><span>{BUSINESSES[id].name}</span></label>
              ))}</div>
            </fieldset>
            {biz === "custom" && <><label htmlFor="custom">{t("Dhandhe ka naam", "Name of your business")}</label><input id="custom" required maxLength={40} value={customName} onChange={(e) => setCustomName(e.target.value)} /></>}
            <fieldset><legend>{t("Kitna mushkil?", "How hard?")}</legend>
              <div className="picks">{(Object.keys(LEVELS) as Level[]).map((id) => (
                <label key={id} className="pick"><input type="radio" name="level" checked={level === id} onChange={() => setLevel(id)} /><span>{LEVELS[id].name}<small>{LEVELS[id].line}</small></span></label>
              ))}</div>
            </fieldset>
            <button className="go">{t("Khel shuru karo", "Start the game")}</button>
            {C.PREVIEW && <p className="demo">{t("Is demo mein investors Claude se sochte hain. Pehli baar permission maangega, aur aapki Claude usage kaam aayegi.", "In this demo the investors think with Claude. It asks permission once and uses your Claude usage.")}</p>}
          </form>
          <Board />
        </main>
      )}

      {stage === "pitch" && (
        <main className="stage">
          {H({ children: t("Investors ko apna dhandha batao", "Tell the investors about your shop") })}
          <p>{BUSINESSES[biz].sample ? t("Humne lines likh di hain. Aise hi bhej do, ya numbers badal kar dekho.", "We wrote the lines for you. Send them as they are, or change the numbers.") : t("Apne dhandhe ke baare mein 4-5 line likho.", "Write 4 or 5 lines about your business.")}</p>
          {panel()}
          <div className="split">
            <div>
              <TalkBox id="pitch" rows={7} label={t(`${bizName}: aap yeh bolenge`, `${bizName}: you will say this`)} value={pitch} onChange={setPitch} hint={t("Mera dhandha...", "My business...")} />
              <div className="acts">
                <button type="button" className="go" disabled={busy || pitch.trim().length < 15} onClick={finishPitch}>{busy ? t("Investors sun rahe hain...", "The investors are listening...") : t("Investors ko bhej do", "Send to the investors")}</button>
                {BUSINESSES[biz].sample && <button type="button" className="plain" onClick={() => setPitch(pitch ? "" : BUSINESSES[biz].sample)}>{pitch ? t("Mitakar khud likho", "Clear and write my own") : t("Taiyaar lines wapas lao", "Bring back the ready lines")}</button>}
              </div>
            </div>
            <aside className="note">
              {level !== "aasan" && <Timer seconds={PITCH_SECONDS} paused={busy} onEnd={() => { if (pitch.trim().length >= 15) void finishPitch(); }} />}
              <p>{t("Khud likho to yeh 5 cheezein batana:", "If you write your own, include these 5 things:")}</p>
              <ul><li>{t("Ek cheez ka daam", "Price of one item")}</li><li>{t("Kitni bikti hai", "How many you sell")}</li><li>{t("Mahine ka kharcha", "Monthly cost")}</li><li>{t("Kitna paisa chahiye", "Money you need")}</li><li>{t("Kitna hissa doge", "Share you will give")}</li></ul>
            </aside>
          </div>
        </main>
      )}

      {stage === "khata" && (
        <main className="stage narrow">
          {H({ children: t("Humne yeh suna", "This is what we heard") })}
          <p>{t("Koi number galat ho to theek karo, phir aage badho.", "Fix any number that is wrong, then go on.")}</p>
          <form onSubmit={(e) => { e.preventDefault(); startQuestions(ledger, opening); }}>
            <Khata ledger={ledger} onChange={setLedger} />
            <div className="acts">
              <button className="go" disabled={!(ledger.price && ledger.qty && ledger.ask && ledger.equity && ledger.equity <= 100)}>{t("Haan, yahi bola tha", "Yes, that is right")}</button>
              <button type="button" className="plain" onClick={() => go("pitch")}>{t("Pitch badlo", "Go back")}</button>
            </div>
          </form>
        </main>
      )}

      {stage === "sawaal" && (
        <main className="stage">
          {H({ children: question ? t(`Sawaal ${turns.length + 1} / ${E.totalQuestions(level)}`, `Question ${turns.length + 1} of ${E.totalQuestions(level)}`) : t("Sawaal khatam", "No more questions") })}
          {panel(question?.investor)}
          <div className="split">
            <div aria-live="polite">
              {turns.length > 0 && <p className="react"><b>{INVESTORS[turns.at(-1)!.question.investor].name}:</b> {turns.at(-1)!.reaction}</p>}
              {question ? (
                <>
                  <blockquote className={`bubble ${question.investor}`}>{question.flag ? <small>{question.flag === "market" ? t("Asli bazaar se tulna", "Compared with the real market") : t("Hisaab mein gadbad pakdi gayi", "They spotted a problem in your numbers")}</small> : question.quote && <small>{t("Aapne kaha", "You said")}: “{question.quote}”</small>}{question.text}</blockquote>
                  {sound && <button type="button" className="plain again" onClick={() => speak(question.text, VOICE[question.investor], question.spoken)}>{t("Dobara suno", "Hear it again")}</button>}
                  <div className="quick" role="group" aria-label={t("Taiyaar jawab", "Ready answers")}>
                    <p>{t("Ek jawab chuno:", "Pick an answer:")}</p>
                    {E.quickAnswers(question, ledger).map((x) => <button key={x} type="button" disabled={busy} onClick={() => submitAnswer(x)}>{x}</button>)}
                  </div>
                  <TalkBox id="answer" label={t("Ya apna jawab likho", "Or write your own")} rows={2} value={answer} onChange={setAnswer} hint={t("Yahan likho...", "Type here...")} />
                  <div className="acts">
                    <button type="button" className="go" disabled={busy || !answer.trim()} onClick={() => submitAnswer()}>{busy ? t("Soch rahe hain...", "Thinking...") : t("Jawab do", "Send answer")}</button>
                    {LEVELS[level].seconds > 0 && <Timer key={question.id} seconds={LEVELS[level].seconds} paused={busy} onEnd={() => submitAnswer()} />}
                  </div>
                </>
              ) : <button type="button" className="go" onClick={() => { go("deal"); play(offers.every((o) => o.out) ? "out" : "bargain", 0.1); }}>{t("Offer dekho", "See the offers")}</button>}
              {!live && <p className="demo">{t("Demo mode: AI abhi busy hai, isliye sawaal aur score game ke niyam se aa rahe hain.", "Demo mode: the AI is busy, so questions and scores come from the game's own rules.")}</p>}
            </div>
            <aside><JholMeter value={jhol} /><Khata ledger={ledger} /></aside>
          </div>
        </main>
      )}

      {stage === "deal" && (
        <main className="stage">
          {H({ children: deal ? t("Deal pakki!", "It's a deal!") : offers.every((o) => o.out) ? t("Teeno investor bahar", "All three are out") : t("Offer chuno", "Choose an offer") })}
          <p>{t(`Aapne maanga tha ${E.rupees(ledger.ask ?? 0)}, badle mein ${ledger.equity}% hissa.`, `You asked for ${E.rupees(ledger.ask ?? 0)} for a ${ledger.equity}% share.`)}</p>
          <p>{t("10% hissa matlab har ₹100 munafe mein se ₹10 investor ke. Isliye jitna kam hissa do, utna achha.", "A 10% share means ₹10 of every ₹100 profit goes to the investor. So the less you give, the better.")}</p>
          <div className="offers">
            {offers.map((o, i) => (
              <OfferCard key={o.investor} offer={o} wanted={ledger.equity ?? 1} mood={o.out ? "angry" : moodOf(trust(o.investor))} closed={Boolean(deal)} won={deal?.investor === o.investor}
                onChange={(next) => setOffers(offers.map((x, j) => (j === i ? next : x)))}
                onDeal={(d) => { setDeal(d); play("deal", 0.06); if (sound) speak(t("Deal pakki!", "It's a deal!"), VOICE[d.investor]); }} />
            ))}
          </div>
          <div className="acts"><button type="button" className="go" onClick={() => go("result")}>{deal || offers.every((o) => o.out) ? t("Score dekho", "See my score") : t("Koi offer nahi chahiye, score dekho", "No deal, show my score")}</button></div>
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
    if (r.status !== "deal") play(r.status === "gone" ? "out" : "bargain", 0.06);
    if (r.status === "deal") close(r.offer.equity);
  };
  return (
    <article className={`offer ${offer.out ? "out" : ""} ${won ? "won" : ""}`}>
      <Portrait id={offer.investor} mood={won ? "happy" : mood} />
      <h2>{INVESTORS[offer.investor].name}</h2>
      {offer.out ? <p className="big">{t("Bahar", "Out")}</p> : <p className="big">{E.rupees(offer.amount)}<span>{t(`badle mein ${offer.equity}% hissa`, `for a ${offer.equity}% share`)}</span></p>}
      <p aria-live="polite">{line}</p>
      {!offer.out && !closed && (
        <>
          <button type="button" className="go" onClick={() => close(offer.equity)}>{t("Offer lo", "Accept")}</button>
          {offer.equity > wanted && (
            <div className="haggle">
              <label htmlFor={`c-${offer.investor}`}>{t("Itna hissa dena hai:", "I will give only:")} <b>{counter}%</b></label>
              <input id={`c-${offer.investor}`} type="range" min={1} max={offer.equity} value={Math.min(counter, offer.equity)} onChange={(e) => setCounter(Number(e.target.value))} />
              <button type="button" className="plain" onClick={ask}>{t("Mol-bhaav karo", "Bargain")}</button>
              <small>{t(`${offer.patience} mauke bache`, `${offer.patience} tries left`)}</small>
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
  const save = async () => setSaved((await C.saveGame({ player: p.player, business: p.biz, level: p.level, score, jhol: p.jhol })).shared);
  // Game khatam hote hi score khud save ho, button dabana yaad na rakhna pade
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; play(score.total >= 60 ? "win" : "lose", 0.15); void save(); } }, []);
  const stillOpen = new Set(p.openFlags.map((f) => f.id));
  const market = E.marketRows(p.ledger);
  const weakest = [...p.turns].sort((a, b) => a.score - b.score)[0];
  const parts: [string, number, number][] = [[t("Hisaab", "Numbers"), score.hisaab, 40], [t("Jawab", "Answers"), score.jawab, 30], ["Deal", score.deal, 20], ["Pitch", score.pitch, 10]];

  async function improve() {
    setBusy(true);
    const l = p.ledger, cost = l.cost;
    const facts: Record<string, number> = { price: l.price!, qty: l.qty!, revenue: E.trueRevenue(l), ask: l.ask!, equity: l.equity! };
    if (cost != null) { facts.cost = cost; facts.profit = E.trueRevenue(l) - cost; }
    const ai = await C.aiCoach({ business: p.bizName, pitch: p.pitch, facts, mistakes: p.raised.map((f) => f.math) });
    const [price, total, spend, left, need] = [l.price!, facts.revenue, cost ?? 0, facts.profit ?? 0, l.ask!].map(E.rupees);
    const day = l.qtyPeriod === "day";
    setBetter(ai?.pitch ?? [
      t(`Namaste, main ${p.player} hoon, aur mera dhandha hai ${p.bizName}.`, `Hello, I am ${p.player}, and my business is ${p.bizName}.`),
      t(`Ek ka daam ${price} hai, aur ${day ? "roz" : "mahine mein"} ${l.qty} bikte hain. Yaani mahine ki kamai ${total}.`, `One costs ${price}, and I sell ${l.qty} a ${day ? "day" : "month"}. That is ${total} a month.`),
      cost == null ? t("Mahine ka kharcha hai [apna asli kharcha bolo].", "My monthly cost is [say your real cost].")
        : facts.profit > 0 ? t(`Kharcha ${spend} nikaalkar ${left} bachta hai.`, `After ${spend} in costs, ${left} is left.`)
        : t(`Kharcha abhi ${spend} hai, aur use kam karne ka plan yeh hai: [apna plan bolo].`, `My cost is ${spend} now, and my plan to cut it is: [say your plan].`),
      t(`Mujhe ${need} chahiye, badle mein ${l.equity}% hissa. Yeh paisa lagega [kahan lagega, yeh bolo].`, `I need ${need} for a ${l.equity}% share. The money will go into [say where].`),
    ].join(" "));
    setBusy(false);
  }
  async function share() {
    const line = t(`Maine PitchAkhada game mein ${score.total}/100 score kiya (${score.title}). Tum kitna karoge?`, `I scored ${score.total}/100 in the PitchAkhada game (${score.title}). Can you beat me?`);
    const text = C.PREVIEW ? line : `${line}\n${C.challengeLink({ by: p.player, total: score.total, business: p.biz, level: p.level })}`;
    try { await navigator.clipboard.writeText(text); setCopied(t("Copy ho gaya. Ab dost ko bhej do.", "Copied. Now send it to a friend.")); } catch { setCopied(text); }
  }

  return (
    <main className="stage">
      {p.H({ children: score.title })}
      {p.challenge && <p className="challenge">{score.total > p.challenge.total ? t(`Aapne ${p.challenge.by} ko hara diya!`, `You beat ${p.challenge.by}!`) : score.total === p.challenge.total ? t(`${p.challenge.by} ke barabar!`, `Level with ${p.challenge.by}!`) : t(`${p.challenge.by} abhi ${p.challenge.total - score.total} number aage hai.`, `${p.challenge.by} is ${p.challenge.total - score.total} points ahead.`)}</p>}
      <div className="split">
        <section className="card">
          <p className="total"><b>{score.total}</b> / 100</p>
          {parts.map(([name, got, max]) => (
            <div className="part" key={name}><span>{name}</span><div><i style={{ width: `${(got / max) * 100}%` }} /></div><b>{got}/{max}</b></div>
          ))}
          <p>{p.deal ? t(`${INVESTORS[p.deal.investor].name} ne ${E.rupees(p.deal.amount)} diye, ${p.deal.equity}% hisse ke badle.`, `${INVESTORS[p.deal.investor].name} gave ${E.rupees(p.deal.amount)} for a ${p.deal.equity}% share.`) : t("Is baar koi deal nahi hui.", "No deal this time.")}</p>
          <div className="acts">
            <button type="button" className="go" onClick={share}>{t("Dost ko challenge karo", "Challenge a friend")}</button>
            {saved === false && !C.PREVIEW && <button type="button" className="plain" onClick={save}>{t("Leaderboard mein dobara daalo", "Try the leaderboard again")}</button>}
          </div>
          <p role="status">{saved == null ? t("Score save ho raha hai...", "Saving your score...") : saved ? t("Aapka score leaderboard mein aa gaya.", "Your score is on the leaderboard.") : t("Score abhi sirf is browser mein save hua.", "Your score is saved only in this browser for now.")}</p>
          {copied && <p role="status">{copied}</p>}
        </section>
        <section className="report">
          <JholMeter value={p.jhol} />
          <h2>{t("Kahan pakde gaye", "Where you got caught")}</h2>
          {p.raised.length + p.paltis.length === 0 ? <p>{t("Kahin nahi. Aapka hisaab ekdum saaf tha.", "Nowhere. Your numbers were perfectly clean.")}</p> : (
            <ul>
              {p.raised.map((f) => <li key={f.id}><b>{f.title}</b> {f.math}. <em>{stillOpen.has(f.id) ? f.id === "market" ? t("Sach hai to investor ko saboot dikhana.", "If it is true, show the investor proof.") : t("Aakhir tak theek nahi hua.", "Never fixed.") : t("Aapne theek kar liya.", "You fixed it.")}</em></li>)}
              {p.paltis.map((x, i) => <li key={i}><b>{t("Palti maari", "Changed the story")}</b> {E.fieldName(x.field)}: {x.from.toLocaleString("en-IN")} → {x.to.toLocaleString("en-IN")}</li>)}
            </ul>
          )}
          {weakest && <><h2>{t("Sabse kamzor jawab", "Weakest answer")}</h2><p><b>{weakest.question.text}</b></p><p>{t("Aapne kaha", "You said")}: {weakest.answer} <em>({weakest.score}/10)</em></p></>}
        </section>
      </div>
      {market.length > 0 && (
        <section className="market">
          <h2>{t("Asli bazaar mein kya chalta hai", "What is usual in the real market")}</h2>
          <table>
            <thead><tr><th scope="col">{p.bizName}</th><th scope="col">{t("Aapne bola", "You said")}</th><th scope="col">{t("Aam dukaan", "Usual shop")}</th></tr></thead>
            <tbody>{market.map((r) => (
              <tr key={r.field}><th scope="row">{r.field === "qty" ? (BUSINESSES[p.biz].period === "day" ? t("Roz kitne", "Sold a day") : t("Mahine mein kitne", "Number a month")) : E.fieldName(r.field)}</th>
                <td>{r.field === "qty" ? r.said.toLocaleString("en-IN") : E.rupees(r.said)}</td><td>{E.marketRange(r)}</td></tr>
            ))}</tbody>
          </table>
          <p className="demo">{t("Yeh andaaza hai. Sheher aur jagah ke hisaab se badalta hai. Kahan se liya:", "These are estimates and change with city and location. Sources:")} {MARKET[p.biz]!.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span>)}</p>
        </section>
      )}
      <section className="coach">
        <h2>{t("Agli baar kaise bolein", "How to say it next time")}</h2>
        {better ? <p className="better">{better}</p> : <button type="button" className="plain" disabled={busy} onClick={improve}>{busy ? t("Likh rahe hain...", "Writing...") : t("Behtar tarika dikhao", "Show me a better way")}</button>}
      </section>
      <div className="acts"><button type="button" className="go" onClick={p.onRestart}>{t("Dobara khelo", "Play again")}</button></div>
    </main>
  );
}

function Board() {
  const [board, setBoard] = useState<{ shared: boolean; rows: C.BoardRow[] } | null>(null);
  useEffect(() => { void C.loadBoard().then(setBoard); }, []);
  if (!board) return null;
  return (
    <section className="leaders">
      <h2>{board.shared ? "Leaderboard" : t("Is browser ke top score", "Top scores in this browser")}</h2>
      {board.rows.length === 0 ? <p>{t("Abhi koi score nahi hai. Pehla number aapka ho sakta hai.", "No scores yet. The first could be yours.")}</p> : (
        <><p>{t(`${board.rows.length} khiladi. Har ek ka sabse achha score.`, `${board.rows.length} players. Best score for each.`)}</p>
        <ol>{board.rows.map((r, i) => <li key={r.id}><b>{i + 1}. {r.player}</b><span>{BUSINESSES[r.business]?.name}, {LEVELS[r.level]?.name}</span><strong>{r.total}</strong></li>)}</ol></>
      )}
    </section>
  );
}
