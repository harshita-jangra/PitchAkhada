"use client";
import { useEffect, useState } from "react";
import { FIELD_NAMES, rupees, trueProfit, trueRevenue } from "@/lib/engine";
import type { Field, Ledger } from "@/lib/types";
import { useMic } from "@/lib/voice";

export function JholMeter({ value }: { value: number }) {
  const word = value < 15 ? "Saaf hisaab" : value < 40 ? "Thoda jhol" : value < 70 ? "Kaafi jhol" : "Poora jhol";
  return (
    <div className="jhol" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={`Jhol Meter: ${word}`}>
      <div className="jhol-top"><b>Jhol Meter</b><span>{word}, {value}</span></div>
      <div className="jhol-bar"><i style={{ width: `${100 - value}%` }} /></div>
    </div>
  );
}

const ROWS: Field[] = ["price", "qty", "days", "revenue", "cost", "profit", "ask", "equity"];
const show = (f: Field, l: Ledger) => {
  const v = l[f];
  if (v == null) return "Nahi bataya";
  if (f === "qty") return `${v} ${l.qtyPeriod === "day" ? "roz" : "mahine mein"}`;
  if (f === "days") return String(v);
  return f === "equity" ? `${v}%` : rupees(v);
};

/** Bahi-khata. onChange ho to number badle ja sakte hain. */
export function Khata({ ledger, onChange }: { ledger: Ledger; onChange?: (l: Ledger) => void }) {
  return (
    <section className="khata" aria-label="Bahi-khata">
      <h2>Bahi-khata</h2>
      {ROWS.filter((f) => f !== "days" || ledger.qtyPeriod === "day").map((f) => (
        <div className="row" key={f}>
          <label htmlFor={`k-${f}`}>{FIELD_NAMES[f]}</label>
          {onChange ? (
            <span className="edit">
              <input id={`k-${f}`} type="number" min="0" max={f === "equity" ? 100 : f === "days" ? 31 : undefined} step="any" inputMode="decimal" placeholder="Nahi bataya"
                value={ledger[f] ?? ""} onChange={(e) => onChange({ ...ledger, [f]: e.target.value === "" ? (f === "days" ? 30 : null) : Math.max(0, Number(e.target.value)) })} />
              {f === "qty" && (
                <select id="k-period" aria-label="Bikri kitne time mein" value={ledger.qtyPeriod} onChange={(e) => onChange({ ...ledger, qtyPeriod: e.target.value as "day" | "month" })}>
                  <option value="day">roz</option><option value="month">mahine mein</option>
                </select>
              )}
            </span>
          ) : <span className={ledger[f] == null ? "blank" : ""}>{show(f, ledger)}</span>}
        </div>
      ))}
      {!onChange && trueRevenue(ledger) > 0 && <p>Investor ke hisaab se munafa: <b>{rupees(trueProfit(ledger))}</b> mahina{ledger.cost == null && " (kharcha andaaze se)"}</p>}
    </section>
  );
}

export function TalkBox({ id, label, value, onChange, rows = 4, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const mic = useMic((t) => onChange(`${latest.current} ${t}`.trim()));
  const latest = useLatest(value);
  return (
    <div className="talk">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={rows} maxLength={1500} value={value} placeholder={hint} onChange={(e) => onChange(e.target.value)} />
      {mic.supported && <button type="button" className="mic" aria-pressed={mic.listening} onClick={mic.toggle}>{mic.listening ? "Sun rahe hain, rokne ke liye dabao" : "Bolkar likho"}</button>}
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
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left, paused, end]);
  return <div className={`timer ${left <= 10 ? "late" : ""}`} role="timer"><b>{left}</b> second</div>;
}
