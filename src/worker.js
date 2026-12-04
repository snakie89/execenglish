// Cloudflare Worker: serves the static site from ../public and answers GET/POST /api/ai.
// Keeps the DeepRelay key on the server. Set DEEPRELAY_API_KEY as an encrypted secret on the Worker
// (Settings > Variables and Secrets - the runtime section, not "Build" variables).
// Optional variables: DEEPRELAY_MODEL (default below), DEEPRELAY_BASE (default https://api.deeprelay.ai).
const DEFAULT_MODEL = "deepseek-v4.1-flash";   // same model name the existing scheduled_runs scripts use
const MAX_CHARS = 16000;      // total characters accepted per request
const MAX_OUT = 4000;         // tokens returned per answer (reasoning models spend some on thinking)
const WINDOW_MS = 60_000, MAX_PER_WINDOW = 12;   // per visitor, per server instance (best effort)
const hits = new Map();

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});

function onGet(env) {
  return json({ ok: !!env.DEEPRELAY_API_KEY });   // the page uses this to decide whether to show AI buttons
}

async function onPost(request, env) {
  if (!env.DEEPRELAY_API_KEY) return json({ error: "not_configured" }, 503);
  const origin = request.headers.get("origin"), host = new URL(request.url).origin;
  if (origin && origin !== host) return json({ error: "forbidden" }, 403);   // same-site calls only

  const ip = request.headers.get("cf-connecting-ip") || "anon", now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (arr.length >= MAX_PER_WINDOW) return json({ error: "rate_limited" }, 429);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();

  let body; try { body = await request.json(); } catch (e) { return json({ error: "bad_request" }, 400); }
  const msgs = Array.isArray(body.messages) ? body.messages.filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") : [];
  if (!msgs.length || msgs.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) return json({ error: "bad_request" }, 400);

  const base = (env.DEEPRELAY_BASE || "https://api.deeprelay.ai").replace(/\/$/, "");
  try {
    const r = await fetch(base + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + env.DEEPRELAY_API_KEY },
      body: JSON.stringify({ model: env.DEEPRELAY_MODEL || DEFAULT_MODEL, messages: msgs, max_tokens: MAX_OUT, temperature: 0.2 })
    });
    if (r.status === 429) return json({ error: "rate_limited" }, 429);
    if (!r.ok) return json({ error: "upstream" }, 502);
    const j = await r.json();
    let text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || "";
    text = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();                 // drop visible reasoning
    const mk = text.indexOf("MY FINAL ANSWER:"); if (mk !== -1) text = text.slice(mk + 16).trim();
    return json({ text });
  } catch (e) { return json({ error: "upstream" }, 502); }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/ai") {
      if (request.method === "GET") return onGet(env);
      if (request.method === "POST") return onPost(request, env);
      return json({ error: "method_not_allowed" }, 405);
    }
    // wrangler.jsonc sends only /api/* to this Worker; anything else falls through to the static site.
    return env.ASSETS ? env.ASSETS.fetch(request) : json({ error: "not_found" }, 404);
  }
};
