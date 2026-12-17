import { tooMany } from "@/lib/guard";

/** Har investor ki apni awaaz (Sarvam Bulbul v3). */
const SPEAKERS: Record<string, string> = { aunty: "roopa", seth: "ratan", josh: "rohan" };
const MAX = 400;

/**
 * Hindi line -> mp3. Key sirf server par rehti hai.
 * GET isliye ki wahi sawaal dobara aaye to Vercel apni copy de de, aur credit kharch na ho.
 * 204 ka matlab: key nahi hai, browser apni awaaz se bole.
 */
export async function GET(req: Request) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const fail = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  // Doosri website hamara credit kharch na kare
  const from = req.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return fail(403);
  const q = new URL(req.url).searchParams;
  const text = (q.get("text") ?? "").trim();
  const speaker = Object.hasOwn(SPEAKERS, q.get("who") ?? "") ? SPEAKERS[q.get("who")!] : null;
  if (!speaker || !text || text.length > MAX || !/[\u0900-\u097F]/.test(text)) return fail(400);
  if (tooMany(req, "voice", 20)) return fail(429);

  const ask = (langField: string) => fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-subscription-key": key },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ text, [langField]: "hi-IN", model: "bulbul:v3", speaker, pace: 1, speech_sample_rate: 24000, output_audio_codec: "mp3" }),
  });
  try {
    let res = await ask("language_code");
    // Unke purane API mein is field ka naam alag tha
    if (res.status === 400 || res.status === 422) res = await ask("target_language_code");
    if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
    const audio = (await res.json()).audios?.[0];
    if (typeof audio !== "string") throw new Error("audio nahi mila");
    return new Response(Buffer.from(audio, "base64"), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
    });
  } catch (e) {
    console.error("Awaaz fail:", e instanceof Error ? e.message : e);
    return fail(502);
  }
}
