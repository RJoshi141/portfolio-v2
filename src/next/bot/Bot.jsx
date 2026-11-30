// A small glass bot that floats along the bottom of every page and answers questions about Ritika.
// The 3D scene (BotScene) moves it; this file owns the click target, the speech bubble and the chat.
// Loaded lazily from NextApp, so three.js never sits in the first page load.
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ask, STARTERS, greeting, woken, firstHello, whisper, dizzyLine, partOfDay } from "./brain";
import { go } from "../shared";
import { BotFace } from "./BotFace";

const BotScene = lazy(() => import("./BotScene"));

// the nav dock's colours, so the bot's chips read as part of the same family
const TONE = {
  work: { bg: "#FFE6DC", ink: "#C2502F" },
  about: { bg: "#EEE6FF", ink: "#6A4AD8" },
  resume: { bg: "#DDF7E6", ink: "#1E8A50" },
  contact: { bg: "#DDF0FF", ink: "#2C79C4" },
  pip: { bg: "#FBE3EE", ink: "#A83F72" }, // Pip's own pink, for the fun one
};

const webgl = () => {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
};
const seen = () => { try { return sessionStorage.getItem("bot-hi") === "1"; } catch { return false; } };
const markSeen = () => { try { sessionStorage.setItem("bot-hi", "1"); } catch { /* private mode */ } };

const Action = ({ a, onNav }) => (
  <a href={a.href} target={a.external ? "_blank" : undefined} rel={a.external ? "noopener noreferrer" : undefined}
    onClick={a.external ? undefined : (e) => { go(a.href)(e); onNav(); }}
    className="bot-action">{a.label}</a>
);

// the newest bot reply types itself out
const Typed = ({ text, onDone }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) { onDone?.(); return; }
    const id = setTimeout(() => setN((v) => Math.min(text.length, v + 2 + Math.floor(Math.random() * 3))), 14);
    return () => clearTimeout(id);
  }, [n, text, onDone]);
  return <>{text.slice(0, n)}</>;
};

function Chat({ open, onClose, bot, returnFocus, woke, queued, onQueued }) {
  const [msgs, setMsgs] = useState(() => [{ from: "bot", text: greeting(), done: true, follow: "starters" }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef(null), input = useRef(null);

  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);
  // opened while it was napping: it says so
  useEffect(() => { if (woke) setMsgs((m) => [...m, { from: "bot", text: woken(), follow: "starters" }]); }, [woke]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") { onClose(); returnFocus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, returnFocus]);
  const scroll = () => requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }));
  useEffect(() => { scroll(); }, [msgs, busy]);

  const send = async (text) => {
    const q = text.trim();
    if (!q || busy) return;
    setDraft("");
    const history = msgs.filter((m) => m.text).slice(-8).map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: m.text }));
    setMsgs((m) => [...m, { from: "me", text: q }]);
    setBusy(true); bot.thinking = true;
    const a = await ask(q, history);
    bot.thinking = false; bot.poke = true; setBusy(false);
    if (a.mood === "blush") bot.blushUntil = performance.now() + 3000;
    if (a.mood === "dance") bot.dance = true;
    setMsgs((m) => [...m, { from: "bot", ...a }]);
  };
  // a question handed over from the page (e.g. Contact's "Show me around"), asked once the chat is open
  useEffect(() => {
    if (!open || !queued) return;
    const id = setTimeout(() => { send(queued); onQueued(); }, 450);
    return () => clearTimeout(id);
  }, [open, queued]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (i) => setMsgs((m) => m.map((x, k) => (k === i ? { ...x, done: true } : x)));
  // chips under the newest reply: the four starters, or that answer's own gentle next steps
  const last = msgs[msgs.length - 1];
  const chips = last?.from === "bot" && last.done && !busy
    ? last.follow === "starters" ? STARTERS : (last.follow || []).map((label) => ({ label }))
    : [];

  return (
    <section role="dialog" aria-label="Chat with Pip, Ritika's helper" aria-hidden={!open}
      className={`bot-panel ${open ? "is-open" : ""}`} inert={!open}>
      <header className="flex items-center gap-2.5 px-4 pt-3.5 pb-3">
        <BotFace className="w-8 h-8 shrink-0" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[0.86rem] font-medium text-[#141413]">Pip</p>
          <p className="text-[0.74rem] text-[#7a7975]">Ritika's little helper</p>
        </div>
        <button type="button" onClick={() => { onClose(); returnFocus(); }} aria-label="Close chat" className="bot-close">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      </header>

      <div ref={list} data-lenis-prevent className="bot-list" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={m.from === "me" ? "flex justify-end" : "flex"}>
            <div className={m.from === "me" ? "bot-msg bot-msg-me" : "bot-msg bot-msg-bot"}>
              {m.from === "bot" && !m.done ? <Typed text={m.text} onDone={() => { finish(i); scroll(); }} /> : m.text}
              {m.from === "bot" && m.done && m.actions?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">{m.actions.map((a) => <Action key={a.href + a.label} a={a} onNav={onClose} />)}</div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="flex"><div className="bot-msg bot-msg-bot bot-dots" aria-label="Thinking"><i /><i /><i /></div></div>}
        {chips.length > 0 && (
          <div className="bot-chips flex flex-wrap gap-1.5 pt-1">
            {chips.map((c) => (
              <button key={c.label} type="button" onClick={() => send(c.label)} className="bot-chip" style={c.tone ? { background: TONE[c.tone].bg, color: TONE[c.tone].ink } : undefined}>{c.label}</button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="bot-form">
        <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask anything about Ritika…" aria-label="Your question" maxLength={300} className="bot-input" />
        <button type="submit" disabled={!draft.trim() || busy} aria-label="Send" className="bot-send">
          <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden><path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
        </button>
      </form>
    </section>
  );
}

// if anything in the bot breaks, it quietly disappears instead of taking the page with it
class Safe extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e) { console.warn("bot:", e); }
  render() { return this.state.broken ? null : this.props.children; }
}

export default function Bot() {
  return <Safe><BotDock /></Safe>;
}

function BotDock() {
  const bot = useMemo(() => ({ x: null, target: null, vx: 0, open: false, thinking: false, hover: false, poke: false, twirl: false, mode: "awake", lastActive: performance.now(), blushUntil: 0, openX: 0, reduced: false, pointer: { x: 0, y: 999, active: false } }), []);
  if (import.meta.env.DEV) window.__pip = bot; // poke at Pip from the console while developing
  const [open, setOpen] = useState(false);
  const [woke, setWoke] = useState(0);
  const [bubble, setBubbleText] = useState("");
  // what the bubble is saying, so a whisper or a "whoa" only clears itself
  const { say, hush } = useMemo(() => {
    const said = { kind: "", timer: 0 };
    const say = (text, kind = "", ms = 0) => {
      clearTimeout(said.timer);
      said.kind = text ? kind : "";
      setBubbleText(text);
      if (text && ms) said.timer = setTimeout(() => { said.kind = ""; setBubbleText(""); }, ms);
    };
    return { say, hush: (kind) => { if (said.kind === kind) say(""); } };
  }, []);
  const [gl] = useState(webgl);
  const hit = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const setR = () => (bot.reduced = mq.matches);
    setR(); mq.addEventListener("change", setR);
    // the cursor, in the strip's coordinates: x from its centre, y up from the bottom edge
    let idle;
    // anything you do on the page counts as company; quiet for a while and it naps
    const active = () => (bot.lastActive = performance.now());
    const acts = ["scroll", "keydown", "pointerdown", "wheel", "touchstart"];
    acts.forEach((a) => window.addEventListener(a, active, { passive: true }));
    const move = (e) => {
      active();
      if (e.pointerType && e.pointerType !== "mouse") return;
      bot.pointer.x = e.clientX - window.innerWidth / 2;
      bot.pointer.y = window.innerHeight - e.clientY;
      bot.pointer.active = true;
      clearTimeout(idle); idle = setTimeout(() => (bot.pointer.active = false), 4000);
    };
    const leave = () => (bot.pointer.active = false);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    // say hi once per visit
    const hi = !seen() && setTimeout(() => { say(firstHello(), "hi", 4500); markSeen(); }, 2600);

    // the visitor's clock: sleepier late at night
    const tick = () => (bot.night = partOfDay() === "night");
    tick(); const clock = setInterval(tick, 60000);

    // flinging the page makes Pip dizzy: scroll distance piles up and drains away over ~0.4s.
    // Only your own scrolling counts: a page change (from the chat, the dock, a link) jumps the
    // page back to the top, which isn't a fling, so it's ignored for a moment after navigating.
    let energy = 0, lastY = window.scrollY, lastT = performance.now(), calmAt = 0;
    const onNav = () => { calmAt = performance.now() + 2500; energy = 0; };
    const onScroll = () => {
      const now = performance.now(), y = window.scrollY, jump = Math.abs(y - lastY);
      lastY = y;
      if (now < calmAt || jump > 1200) { energy = 0; lastT = now; return; } // a teleport, not a fling
      energy = energy * Math.exp(-(now - lastT) / 400) + jump;
      lastT = now;
      if (energy > 1100 && !bot.open) {
        bot.dizzyUntil = now + 2000; calmAt = now + 7000; energy = 0;
        setTimeout(() => { if (!bot.open) say(dizzyLine(), "dizzy", 2200); }, 350);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onNav);

    // hovering a project card: Pip whispers a little something about it
    let card = null, dwell = 0, lastSlug = "", lastAt = 0;
    const over = (e) => {
      if (e.pointerType !== "mouse" || bot.open) return;
      const el = e.target.closest?.("[data-slug]");
      if (!el || el === card) return;
      card = el; clearTimeout(dwell);
      const slug = el.dataset.slug;
      dwell = setTimeout(() => {
        if (bot.open || card !== el) return;
        if (slug === lastSlug && performance.now() - lastAt < 10000) return; // not the same line again right away
        lastSlug = slug; lastAt = performance.now();
        bot.blushUntil = performance.now() + 1200; bot.poke = true; // a happy little hop
        say(whisper(slug), "whisper", 3000);
      }, 350);
    };
    const out = (e) => {
      const el = e.target.closest?.("[data-slug]");
      if (!el || el.contains(e.relatedTarget)) return;
      if (el === card) { card = null; clearTimeout(dwell); setTimeout(() => !card && hush("whisper"), 900); }
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    return () => { clearInterval(clock); clearTimeout(dwell); window.removeEventListener("scroll", onScroll); window.removeEventListener("hashchange", onNav); document.removeEventListener("pointerover", over); document.removeEventListener("pointerout", out);
      acts.forEach((a) => window.removeEventListener(a, active)); mq.removeEventListener("change", setR); window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); clearTimeout(idle); clearTimeout(hi); };
  }, [bot, say, hush]);

  // where the bot parks while the chat is open: under the panel's centre
  useEffect(() => {
    const place = () => (bot.openX = window.innerWidth < 640 ? window.innerWidth - 60 : window.innerWidth - 24 - 180);
    place(); window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [bot]);

  const setO = (v) => { bot.open = v; setOpen(v); if (v) say(""); };

  // other parts of the site can open Pip: window.dispatchEvent(new CustomEvent("pip:open", { detail: { ask } }))
  const [queued, setQueued] = useState("");
  useEffect(() => {
    const onOpen = (e) => { bot.twirl = true; bot.lastActive = performance.now(); bot.open = true; setOpen(true); say(""); if (e.detail?.ask) setQueued(e.detail.ask); };
    window.addEventListener("pip:open", onOpen);
    return () => window.removeEventListener("pip:open", onOpen);
  }, [bot, say]);

  return (
    <>
      {gl && <Suspense fallback={null}><BotScene bot={bot} /></Suspense>}
      {gl && <div ref={(el) => (bot.shadowEl = el)} className="bot-shadow" aria-hidden />}
      {gl && <div ref={(el) => (bot.zzzEl = el)} className="bot-zzz" data-on="0" aria-hidden><span>z</span><span>z</span><span>Z</span></div>}
      {gl && <div ref={(el) => (bot.starsEl = el)} className="bot-stars" data-on="0" aria-hidden><span>✦</span><span>✦</span><span>✦</span></div>}
      {gl && <div ref={(el) => (bot.notesEl = el)} className="bot-notes" data-on="0" aria-hidden><span>♪</span><span>♫</span><span>♪</span></div>}
      <div ref={(el) => (bot.bubbleEl = el)} className="bot-bubble-track" aria-hidden={!bubble}>
        <p className={`bot-bubble ${bubble ? "is-on" : ""}`}>{bubble}</p>
      </div>
      <button
        ref={(el) => { hit.current = el; bot.hitEl = gl ? el : null; }}
        type="button"
        data-cursor="Chat"
        aria-label={open ? "Close chat with Pip" : "Chat with Pip, Ritika's helper"}
        aria-expanded={open}
        onClick={() => {
          // it twirls every time; if it was napping, it wakes up and says so
          bot.twirl = true;
          if (!open && (bot.mode === "asleep" || performance.now() - (bot.wokeAt || -1e9) < 5000)) setWoke((n) => n + 1);
          setO(!open);
        }}
        onPointerEnter={(e) => { if (e.pointerType !== "mouse") return; bot.hover = true; if (!open) say("Hello! Want to chat?", "hover"); }}
        onPointerLeave={() => { bot.hover = false; hush("hover"); }}
        onFocus={() => (bot.hover = true)}
        onBlur={() => (bot.hover = false)}
        className={gl ? "bot-hit" : "bot-hit bot-hit-flat"}
      >
        {!gl && <BotFace className="w-9 h-9" />}
      </button>
      <Chat open={open} onClose={() => setO(false)} bot={bot} woke={woke} queued={queued} onQueued={() => setQueued("")} returnFocus={() => hit.current?.focus()} />
    </>
  );
}
