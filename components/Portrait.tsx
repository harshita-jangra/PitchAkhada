import type { InvestorId } from "@/lib/types";

export type Mood = "happy" | "ok" | "angry";
const MOUTH: Record<Mood, string> = { happy: "M82 128 Q100 148 118 128", ok: "M84 134 H116", angry: "M82 140 Q100 124 118 140" };
const BROW: Record<Mood, [string, string]> = {
  happy: ["M64 84 Q76 74 88 82", "M112 82 Q124 74 136 84"],
  ok: ["M64 82 H88", "M112 82 H136"],
  angry: ["M64 76 L90 86", "M136 76 L110 86"],
};
const line = { fill: "none", stroke: "#2b1a4a", strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Face({ mood, skin, brow = "#2b1a4a" }: { mood: Mood; skin: string; brow?: string }) {
  return (
    <>
      <rect x="84" y="140" width="32" height="36" fill={skin} />
      <ellipse cx="100" cy="104" rx="46" ry="52" fill={skin} />
      <circle cx="78" cy="98" r="5" fill="#2b1a4a" /><circle cx="122" cy="98" r="5" fill="#2b1a4a" />
      <path d="M100 100 q-8 14 2 15" {...line} strokeWidth={4} />
      <g style={{ stroke: brow }}>{BROW[mood].map((d) => <path key={d} d={d} {...line} stroke="inherit" strokeWidth={6} />)}</g>
    </>
  );
}

/** Teeno investor seedhe SVG se bane hain. Mood bharose ke hisaab se badalta hai. */
export function Portrait({ id, mood = "ok" }: { id: InvestorId; mood?: Mood }) {
  return (
    <svg viewBox="0 0 200 210" aria-hidden="true" className="portrait">
      {id === "aunty" && (
        <>
          <circle cx="100" cy="34" r="22" fill="#3a2350" /><circle cx="114" cy="24" r="7" fill="#fff" /><circle cx="103" cy="19" r="7" fill="#fff" />
          <path d="M20 210 Q26 160 100 160 T180 210Z" fill="#0f8b8d" />
          <path d="M48 110 Q44 46 100 44 T152 110 L150 84 Q126 66 100 58 Q74 66 50 84Z" fill="#3a2350" />
          <Face mood={mood} skin="#c98a5b" />
          <path d="M54 92 Q56 54 100 52 Q144 54 146 92 Q130 70 100 62 Q70 70 54 92Z" fill="#3a2350" />
          <path d="M120 162 Q170 166 180 210 H96Z" fill="#e8407a" /><path d="M120 162 Q108 188 96 210" {...line} stroke="#f9c62b" />
          <circle cx="78" cy="98" r="17" {...line} strokeWidth={4} /><circle cx="122" cy="98" r="17" {...line} strokeWidth={4} /><path d="M95 98 H105" {...line} strokeWidth={4} />
          <circle cx="100" cy="76" r="5" fill="#c4162a" />
          <path d={MOUTH[mood]} {...line} stroke="#8c1330" />
        </>
      )}
      {id === "seth" && (
        <>
          <path d="M16 210 Q24 160 100 160 T184 210Z" fill="#fff" /><path d="M66 164 L78 210 M134 164 L122 210" {...line} /><path d="M16 210 Q22 170 66 163 L78 210Z M184 210 Q178 170 134 163 L122 210Z" fill="#6b3f1d" />
          <Face mood={mood} skin="#dca273" brow="#8d8794" />
          <path d="M52 72 Q60 30 112 26 Q148 34 148 72Z" fill="#23233f" /><path d="M52 72 H148" {...line} />
          <path d={MOUTH[mood]} {...line} stroke="#7a2a1c" />
          <path d="M100 122 Q80 112 58 128 Q80 134 100 126 Q120 134 142 128 Q120 112 100 122Z" fill="#8d8794" />
        </>
      )}
      {id === "josh" && (
        <>
          <path d="M16 210 Q24 158 100 158 T184 210Z" fill="#f26a1b" /><path d="M70 162 Q100 196 130 162" {...line} stroke="#fff" /><path d="M86 180 V204 M114 180 V204" {...line} stroke="#fff" strokeWidth={4} />
          <Face mood={mood} skin="#b97548" />
          <path d="M55 108 Q58 160 100 160 T145 108 Q138 124 120 122 Q100 114 80 122 Q62 124 55 108Z" fill="#241634" />
          <path d="M50 86 Q42 34 92 34 Q108 18 128 34 Q160 42 150 86 Q140 62 118 62 Q80 66 66 60 Q56 70 50 86Z" fill="#241634" />
          <path d={MOUTH[mood]} {...line} stroke="#fff" />
          <path d="M58 52 H142 M62 52 q2 18 18 18 t16 -18 M104 52 q2 18 18 18 t16 -18" {...line} fill="#12a5e0" />
        </>
      )}
    </svg>
  );
}
