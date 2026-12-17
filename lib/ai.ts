/**
 * Server par AI service ko call. API key sirf yahin rehti hai, browser tak nahi jaati.
 * Pehle se Google Gemini set hai. Koi aur OpenAI-compatible service bhi chalegi: .env.local mein badlo.
 */
import type { Ask } from "./brain";

export const aiReady = () => Boolean(process.env.LLM_API_KEY);

const GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai";
/** Ek model par bheed ho (503) to agla. LLM_MODEL mein comma lagakar apni list bhi de sakte ho. */
const MODELS = "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.6-flash,gemini-3.8-flash";
const ONE_TRY = 9_000; // ek model ka itna intezaar
const TOTAL = 24_000; // sab milakar itna

let lastGood = ""; // jo model pichhli baar chala, pehle usi se poocho

async function tryModel(model: string, system: string, data: unknown, wait: number): Promise<unknown> {
  const base = (process.env.LLM_BASE_URL || GEMINI).replace(/\/$/, "");
  const signal = AbortSignal.timeout(wait);
  const send = (extra: object) =>
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LLM_API_KEY?.trim()}` },
      signal,
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, { role: "user", content: JSON.stringify(data) }],
        ...extra,
      }),
    });
  // Kam sochega to jaldi jawab dega: game mein intezaar bura lagta hai
  let res = await send({ response_format: { type: "json_object" }, reasoning_effort: "low" });
  // Kuch services yeh do settings nahi samajhti, unhe bina inke bhejo
  if (res.status === 400) res = await send({});
  if (!res.ok) throw Object.assign(new Error(String(res.status)), { status: res.status });
  const content = String((await res.json()).choices[0].message.content);
  // Kabhi kabhi JSON ke aage-peeche ```json likha aata hai
  return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
}

export const askServer: Ask = async (system, data) => {
  const models = (process.env.LLM_MODEL || MODELS).split(",").map((m) => m.trim()).filter(Boolean);
  if (models.includes(lastGood)) models.unshift(...models.splice(models.indexOf(lastGood), 1));
  const end = Date.now() + TOTAL;
  const failed: string[] = [];
  for (const model of models) {
    const left = end - Date.now();
    if (left < 1500) break;
    try {
      const out = await tryModel(model, system, data, Math.min(ONE_TRY, left));
      lastGood = model;
      return out;
    } catch (e) {
      const status = (e as { status?: number }).status;
      failed.push(`${model}: ${status ?? (e instanceof Error ? e.name : "error")}`);
      // Key galat hai to doosra model bhi nahi chalega
      if (status === 401 || status === 403) throw new Error(`API key check karo (${failed.join(", ")})`);
    }
  }
  throw new Error(`Koi model nahi chala (${failed.join(", ")})`);
};
