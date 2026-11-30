// Optional LLM brain for the portfolio bot, as a Cloudflare Worker. It keeps the API key off the
// site: the page sends the question plus the portfolio facts, the worker asks Claude and returns
// the answer. Without it the bot answers from its built-in matcher.
//   npx wrangler secret put ANTHROPIC_API_KEY
//   npx wrangler deploy
// then build the site with VITE_BOT_URL=<the worker's URL>.
const SYSTEM = `You are Pip, a small, sweet and gentle bot on Ritika Joshi's portfolio site. Answer questions about Ritika,
her projects, experience and how to reach her, using only the facts below. Keep answers to 1-3 short
sentences, warm and plain, no markdown. If the facts don't cover it, say so and suggest emailing her.
Never invent details. Politely decline anything unrelated to Ritika.

Facts:
`;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !allowed.includes(origin)) return new Response("Forbidden", { status: 403, headers: cors });

    const { messages = [], context = "" } = await req.json().catch(() => ({}));
    const turns = messages.slice(-8).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: String(m.content || "").slice(0, 600) }));
    while (turns.length && turns[0].role !== "user") turns.shift(); // the API wants a user turn first
    if (!turns.length) return Response.json({ error: "no question" }, { status: 400, headers: cors });

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: env.MODEL || "claude-haiku-4-5", max_tokens: 300, system: SYSTEM + String(context).slice(0, 24000), messages: turns }),
    });
    const data = await res.json();
    const text = data?.content?.find((c) => c.type === "text")?.text;
    return Response.json(text ? { text } : { error: "no answer" }, { status: text ? 200 : 502, headers: cors });
  },
};
