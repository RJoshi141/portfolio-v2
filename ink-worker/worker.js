// The wall for Ink drops on About: visitors pin a picture of their ink mix and everyone sees the latest.
// One small Cloudflare Worker with Workers KV, no database to run.
//   GET  /ink                       the newest 60 pictures: { items: [{ id, t }] }
//   GET  /ink/:id                   one picture (a JPEG)
//   POST /ink                       pin a picture (the JPEG itself as the body); a few a day per visitor
//   GET  /ink/:id/remove?key=...    take one down (your ADMIN_KEY), e.g. straight from the browser
// Set up once:
//   npx wrangler kv namespace create INK      (paste the id into wrangler.toml)
//   npx wrangler secret put ADMIN_KEY         (any long random string; keep it to yourself)
//   npx wrangler deploy
// then build the site with VITE_INK_URL=<the worker's URL> (in .env.local, or the deploy's env).
const MAX_BYTES = 160 * 1024; // a 480 x 480 JPEG is well under this
const SHOW = 60;

const isJpeg = (b) => b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
// newest first: KV lists keys in order, so the key counts down from far in the future
const keyFor = (t) => `img:${String(1e13 - t).padStart(13, "0")}-${crypto.randomUUID().slice(0, 8)}`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", Vary: "Origin" };
    const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { ...cors, ...extra } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const parts = url.pathname.split("/").filter(Boolean); // ["ink", id?, "remove"?]
    if (parts[0] !== "ink") return json({ error: "not found" }, 404);

    // the list
    if (req.method === "GET" && parts.length === 1) {
      const list = await env.INK.list({ prefix: "img:", limit: SHOW });
      const items = list.keys.map((k) => ({ id: k.name.slice(4), t: k.metadata?.t || 0 }));
      return json({ items }, 200, { "Cache-Control": "public, max-age=30" });
    }

    // one picture
    if (req.method === "GET" && parts.length === 2) {
      const img = await env.INK.get(`img:${parts[1]}`, "arrayBuffer");
      if (!img) return new Response("Not found", { status: 404 });
      return new Response(img, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "Access-Control-Allow-Origin": "*" } });
    }

    // take one down
    if (req.method === "GET" && parts[2] === "remove") {
      if (!env.ADMIN_KEY || url.searchParams.get("key") !== env.ADMIN_KEY) return new Response("Forbidden", { status: 403 });
      await env.INK.delete(`img:${parts[1]}`);
      return new Response("Removed.");
    }

    // pin a picture: only from the site, only a real JPEG, only a few a day per visitor
    if (req.method === "POST" && parts.length === 1) {
      if (!allowed.includes(origin)) return json({ error: "forbidden" }, 403);
      const body = new Uint8Array(await req.arrayBuffer());
      if (body.length > MAX_BYTES || !isJpeg(body)) return json({ error: "not a picture" }, 400);
      const ip = req.headers.get("CF-Connecting-IP") || "anon";
      const day = new Date().toISOString().slice(0, 10);
      const rl = `rl:${ip}:${day}`;
      const n = Number((await env.INK.get(rl)) || 0);
      if (n >= Number(env.PER_DAY || 8)) return json({ error: "limit" }, 429);
      await env.INK.put(rl, String(n + 1), { expirationTtl: 60 * 60 * 26 });
      const t = Date.now(), key = keyFor(t);
      await env.INK.put(key, body, { metadata: { t } });
      return json({ id: key.slice(4) });
    }

    return json({ error: "not found" }, 404);
  },
};
