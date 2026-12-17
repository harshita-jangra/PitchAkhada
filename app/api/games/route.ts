import { createClient } from "@supabase/supabase-js";
import { BUSINESSES } from "@/lib/content";
import { bestPerPlayer } from "@/lib/engine";
import { tooMany } from "@/lib/guard";

const db = () => {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
};
const within = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;

export async function GET() {
  const supabase = db();
  if (!supabase) return Response.json({ live: false, games: [] });
  const { data, error } = await supabase.from("games").select("id, player, business, level, total, jhol, title")
    .order("total", { ascending: false }).order("created_at").limit(500);
  if (error) { console.error("Leaderboard fail:", error.message); return Response.json({ live: false, games: [] }); }
  return Response.json({ live: true, games: bestPerPlayer(data) });
}

export async function POST(req: Request) {
  if (tooMany(req, "games", 30)) return Response.json({ error: "Thoda ruk kar try karo" }, { status: 429 });
  const supabase = db();
  if (!supabase) return Response.json({ live: false });
  const b = await req.json().catch(() => null);
  const player = String(b?.player ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
  const s = b?.score ?? {};
  const ok = player && Object.hasOwn(BUSINESSES, String(b?.business)) && ["aasan", "asli", "khatarnak"].includes(b?.level) &&
    within(s.hisaab, 40) && within(s.jawab, 30) && within(s.deal, 20) && within(s.pitch, 10) && within(b?.jhol, 100);
  if (!ok) return Response.json({ error: "Score ki jaankari adhoori hai" }, { status: 400 });
  // Total aur title server khud banata hai
  const total = s.hisaab + s.jawab + s.deal + s.pitch;
  const title = total >= 80 ? "Dhandhe ke Ustaad" : total >= 60 ? "Pakke Vyapari" : total >= 40 ? "Akhade ke Shagird" : "Jhol Master";
  const { error } = await supabase.from("games").insert({ player, business: b.business, level: b.level, total, jhol: b.jhol, title });
  if (error) { console.error("Score save fail:", error.message); return Response.json({ live: false }, { status: 502 }); }
  return Response.json({ live: true });
}
