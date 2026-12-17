/**
 * Server par AI service ko call. API key sirf yahin rehti hai, browser tak nahi jaati.
 * Pehle se Google Gemini set hai. Koi aur OpenAI-compatible service bhi chalegi: .env.local mein badlo.
 */
import type { Ask } from "./brain";

export const aiReady = () => Boolean(process.env.LLM_API_KEY);

const GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai";

export const askServer: Ask = async (system, data) => {
  const base = (process.env.LLM_BASE_URL || GEMINI).replace(/\/$/, "");
  const send = (extra: object) =>
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LLM_API_KEY}` },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: process.env.LLM_MODEL || "gemini-3.8-flash",
        messages: [{ role: "system", content: system }, { role: "user", content: JSON.stringify(data) }],
        ...extra,
      }),
    });
  // Kam sochega to jaldi jawab dega: game mein intezaar bura lagta hai
  let res = await send({ response_format: { type: "json_object" }, reasoning_effort: "low" });
  // Kuch services yeh do settings nahi samajhti, unhe bina inke bhejo
  if (res.status === 400) res = await send({});
  if (!res.ok) throw new Error(`AI service ne ${res.status} bheja${res.status === 429 ? " (limit poori ho gayi)" : res.status === 401 || res.status === 403 ? " (API key check karo)" : ""}`);
  const content = String((await res.json()).choices[0].message.content);
  // Kabhi kabhi JSON ke aage-peeche ```json likha aata hai
  return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
};
