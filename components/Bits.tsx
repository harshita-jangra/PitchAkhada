"use client";
import { useEffect, useState } from "react";
import { t } from "@/lib/lang";
import { fieldName, rupees, trueProfit, trueRevenue } from "@/lib/engine";
import type { Field, Ledger } from "@/lib/types";
import { play } from "@/lib/sound";
import { useMic } from "@/lib/voice";

export function JholMeter({ value }: { value: number }) {
  const word = value < 15 ? t("Saaf hisaab", "All clean") : value < 40 ? t("Thoda jhol", "A bit fishy") : value < 70 ? t("Kaafi jhol", "Very fishy") : t("Poora jhol", "Totally fishy");
  return (
    <div className="jhol" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={`Jhol Meter: ${word}`}>
      <div className="jhol-top"><b>Jhol Meter</b><span>{word}, {value}</span></div>
      <div className="jhol-bar"><i style={{ width: `${100 - value}%` }} /></div>
      <p>{t("Aapke hisaab mein kitni gadbad hai. Jitna kam, utna achha.", "How wrong your numbers are. Lower is better.")}</p>
    </div>
  );
}

const ROWS: Field[] = ["price", "qty", "days", "revenue", "cost", "profit", "ask", "equity"];
const show = (f: Field, l: Ledger) => {
  const v = l[f];
  if (v == null) return t("Nahi bataya", "Not told");
  if (f === "qty") return `${v} ${l.qtyPeriod === "day" ? t("roz", "a day") : t("mahine mein", "a month")}`;
  if (f === "days") return String(v);
  return f === "equity" ? `${v}%` : rupees(v);
};

/** Bahi-khata. onChange ho to number badle ja sakte hain. */
export function Khata({ ledger, onChange }: { ledger: Ledger; onChange?: (l: Ledger) => void }) {
  return (
    <section className="khata" aria-label={t("Aapka hisaab", "Your numbers")}>
      <h2>{t("Aapka hisaab", "Your numbers")}</h2>
      {ROWS.filter((f) => f !== "days" || ledger.qtyPeriod === "day").map((f) => (
        <div className="row" key={f}>
          <label htmlFor={`k-${f}`}>{fieldName(f)}</label>
          {onChange ? (
            <span className="edit">
              <input id={`k-${f}`} type="number" min="0" max={f === "equity" ? 100 : f === "days" ? 31 : undefined} step="any" inputMode="decimal" placeholder={t("Nahi bataya", "Not told")}
                value={ledger[f] ?? ""} onChange={(e) => onChange({ ...ledger, [f]: e.target.value === "" ? (f === "days" ? 30 : null) : Math.max(0, Number(e.target.value)) })} />
              {f === "qty" && (
                <select id="k-period" aria-label={t("Bikri kitne time mein", "Sold per")} value={ledger.qtyPeriod} onChange={(e) => onChange({ ...ledger, qtyPeriod: e.target.value as "day" | "month" })}>
                  <option value="day">{t("roz", "a day")}</option><option value="month">{t("mahine mein", "a month")}</option>
                </select>
              )}
            </span>
          ) : <span className={ledger[f] == null ? "blank" : ""}>{show(f, ledger)}</span>}
        </div>
      ))}
      {!onChange && trueRevenue(ledger) > 0 && <p>{t("Asli munafa, mahine ka:", "Real monthly profit:")} <b>{rupees(trueProfit(ledger))}</b>{ledger.cost == null && t(" (kharcha andaaze se)", " (cost is a guess)")}</p>}
    </section>
  );
}

export function TalkBox({ id, label, value, onChange, rows = 4, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const mic = useMic((heard) => onChange(`${latest.current} ${heard}`.trim()));
  const latest = useLatest(value);
  return (
    <div className="talk">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={rows} maxLength={1500} value={value} placeholder={hint} onChange={(e) => onChange(e.target.value)} />
      {mic.supported && <button type="button" className="mic" aria-pressed={mic.listening} onClick={mic.toggle}>{mic.listening ? t("Sun rahe hain, rokne ke liye dabao", "Listening, press to stop") : t("Bolkar likho", "Speak instead")}</button>}
      {mic.error && <p className="err" role="alert">{mic.error}</p>}
    </div>
  );
}
function useLatest<T>(value: T) {
  const [ref] = useState(() => ({ current: value }));
  ref.current = value;
  return ref;
}

/** Ulti ginti. key badalne par dobara shuru hoti hai. */
export function Timer({ seconds, onEnd, paused }: { seconds: number; onEnd: () => void; paused?: boolean }) {
  const [left, setLeft] = useState(seconds);
  const end = useLatest(onEnd);
  useEffect(() => {
    if (paused) return;
    if (left <= 0) { end.current(); return; }
    if (left <= 5) play("tick");
    const tick = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(tick);
  }, [left, paused, end]);
  return <div className={`timer ${left <= 10 ? "late" : ""}`} role="timer"><b>{left}</b> {t("second", "seconds")}</div>;
}
