/** Ek IP se bahut zyada request na aaye. Memory mein hai, isliye har server ki apni ginti hoti hai. */
const hits = new Map<string, { n: number; until: number }>();

export function tooMany(req: Request, bucket: string, limit: number): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + 60_000 }); return false; }
  return ++h.n > limit;
}
