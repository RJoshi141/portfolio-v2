// A small glass bot that floats along the bottom of every page. Poke it and it counts: every tap
// gets a hop and a line with the tally, and it grows a personality as the number climbs (shy,
// then chuffed, then a little dance, then mock-offended, then resigned to being your pet). Poke
// too fast and it gets dizzy; poke it while it naps and it grumbles awake. The count is kept
// between visits, so it remembers you. The 3D scene (BotScene) moves it; this file owns the tap
// target and the speech bubble. Loaded lazily from NextApp, so three.js never sits in the first page load.
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { firstHello, whisper, dizzyLine, partOfDay } from "./brain";
import { BotFace } from "./BotFace";

const BotScene = lazy(() => import("./BotScene"));


const webgl = () => {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
};
const seen = () => { try { return sessionStorage.getItem("bot-hi") === "1"; } catch { return false; } };
const markSeen = () => { try { sessionStorage.setItem("bot-hi", "1"); } catch { /* private mode */ } };

// the tally, kept between visits
const loadTotal = () => { try { return parseInt(localStorage.getItem("pip-pokes") || "0", 10) || 0; } catch { return 0; } };
const saveTotal = (n) => { try { localStorage.setItem("pip-pokes", String(n)); } catch { /* private mode */ } };

// a random line, never the one it said last
let lastLine = "";
// Where a dropped Pip lands: the first flat top edge below the drop point that's wide enough to
// stand on. Pictures and videos, cards, buttons, a section's rule, the dock, the footer.
const SURFACES = "img, video, picture, canvas, button, .mh-art, .ix-fill, .wx-row, .c4-rack, .m-section, .case-mother section, footer, nav[aria-label='Site'] ul, hr, .game-box, .home-board-stack";
const findLanding = (x, fromY) => {
  const H = window.innerHeight;
  let best = null, bestTop = Infinity;
  for (const el of document.querySelectorAll(SURFACES)) {
    if (el.closest(".bot-hit, .bot-bubble-track, [data-pip]")) continue;
    // nothing in a fixed layer (Pip's own canvas, overlays), except the dock
    if (!el.matches("nav[aria-label='Site'] ul") && el.closest('[style*="position: fixed"], .fixed')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 56 || r.height < 6 || x < r.left + 14 || x > r.right - 14) continue;
    if (r.top < fromY - 8 || r.top >= bestTop || r.top < 60 || r.top > H - 40) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== "visible" || +cs.opacity < 0.2) continue;
    // something drawn over that edge (a fixed layer, another page fading in) means it isn't really there
    const top = document.elementFromPoint(Math.min(Math.max(x, r.left + 2), r.right - 2), r.top + 2);
    if (top && !el.contains(top) && !top.contains(el) && !top.closest(".bot-hit")) continue;
    best = el; bestTop = r.top;
  }
  return best;
};
const LANDED = ["Nice view up here.", "I'll just sit here.", "Comfy.", "Ooh, a ledge.", "This is my spot now."];
const FLOOR = ["Oof.", "Back on the ground.", "Safe landing.", "Ta-da!"];
const CARRIED = ["Wheee!", "Whoa, where are we going?", "Up we go!", "I can fly!"];

const pickFrom = (arr) => {
  let line;
  do line = arr[Math.floor(Math.random() * arr.length)]; while (line === lastLine && arr.length > 1);
  return (lastLine = line);
};

// What Pip says for poke number n (the running total), and what it does about it. Most pokes just
// get a reaction; only now and then does it tell you the tally so far.
// mood: hop (default), blush, dance, twirl, dizzy
const MILESTONES = {
  1: ["Oh! Hi.", "blush"],
  5: ["5 pokes so far. Does this mean we're friends?", "blush"],
  10: ["That's 10! This calls for a dance.", "dance"],
  20: ["20 so far. I'm not ticklish. (I'm a little ticklish.)", "blush"],
  30: ["30 pokes. My glass is getting smudgy.", "hop"],
  42: ["42. The answer to everything, apparently.", "twirl"],
  50: ["50 pokes so far. Fine. I'm your pet now.", "dance"],
  75: ["75. Ritika's going to ask why I'm so bouncy.", "hop"],
  100: ["100 POKES. You are the poke champion. 🏆", "dance"],
  200: ["200 so far. We've been through a lot together.", "twirl"],
  500: ["500?! Okay, you really like me.", "dance"],
  1000: ["1,000 pokes. I'll tell my grandchildren about you.", "dance"],
};
const FILLER = [
  "Boop.", "Hey!", "Eep!", "Hehe.", "I felt that one.", "Rude!", "Hi again.", "Wheee!",
  "That tickles.", "Again?", "I'm awake, I'm awake!", "Careful, I'm glass.", "You're very poky today.",
  "Ow. (Not really.)", "Hello to you too.", "Boing!",
];
const SLEEPY = ["Mm..? Oh. I was napping.", "Five more minutes…", "Huh? I wasn't sleeping. Nope."];
const NIGHT = ["Shh, it's late.", "A midnight poke.", "Shouldn't you be asleep?"];
const DIZZY = ["Whoa whoa, slow down!", "Too fast! The room is spinning.", "My eyes are swirling…"];

const reaction = (n, { asleep, rapid, night }) => {
  if (MILESTONES[n]) return MILESTONES[n];
  if (n % 100 === 0) return [`${n} so far! Another hundred. You're relentless.`, "dance"];
  if (rapid) return [pickFrom(DIZZY), "dizzy"];
  if (asleep) return [pickFrom(SLEEPY), "hop"];
  if (night && Math.random() < 0.4) return [pickFrom(NIGHT), "hop"];
  return [pickFrom(FILLER), Math.random() < 0.2 ? "twirl" : "hop"];
};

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
  // picked up and carried: press, move a few px, and it's in your hand; let go and it drops
  const grab = useRef(null);
  useEffect(() => {
    bot.findLanding = findLanding;
    bot.onLand = (perched) => { if (!bot.hover) say(pickFrom(perched ? LANDED : FLOOR), "land", 2200); };
    return () => { bot.findLanding = null; bot.onLand = null; };
  }, [bot, say]);
  const down = (e) => {
    if (!gl || e.button > 0) return;
    grab.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    // hold on to the pointer from the start, so a quick flick can't slip off before it counts as a drag
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) {
      g.moved = true;
      bot.state = "drag"; bot.surface = null; bot.vy = 0; bot.lastActive = performance.now();
      say(pickFrom(CARRIED), "carry");
      document.documentElement.classList.add("pip-carrying");
    }
    if (g.moved) bot.drag = { x: e.clientX, y: e.clientY };
  };
  const up = (e) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.moved) {
      // let go: find what's under it and fall onto it
      const y = Math.max(60, window.innerHeight - bot.lift - 12);
      bot.surface = findLanding(e.clientX, y);
      bot.state = "fall"; bot.vy = 0; bot.drag = null;
      hush("carry");
      document.documentElement.classList.remove("pip-carrying");
      g.dropped = performance.now();
    }
    grab.current = g.moved ? { dropped: performance.now() } : null;
  };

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

  // a poke: count it, react, say so. Taps that come in quick succession make it dizzy.
  const pokes = useRef({ total: 0, recent: [] });
  useEffect(() => { pokes.current.total = loadTotal(); }, []);
  const [count, setCount] = useState(0); // pokes this visit, for the little tally
  const poke = () => {
    const now = performance.now(), P = pokes.current;
    P.recent = [...P.recent.filter((t) => now - t < 1500), now];
    const n = (P.total += 1);
    saveTotal(n);
    setCount((c) => c + 1);
    const asleep = bot.mode === "asleep" || bot.mode === "yawn";
    const [line, mood] = reaction(n, { asleep, rapid: P.recent.length >= 5, night: bot.night });
    bot.lastActive = now;
    bot.poke = true;
    if (mood === "blush") bot.blushUntil = now + 2200;
    if (mood === "dance") bot.dance = true;
    if (mood === "twirl") bot.twirl = true;
    if (mood === "dizzy") { bot.dizzyUntil = now + 1800; P.recent = []; }
    say(line, "poke", mood === "dance" ? 4200 : 2800);
  };

  return (
    <>
      {gl && <Suspense fallback={null}><BotScene bot={bot} /></Suspense>}
      {gl && <div ref={(el) => (bot.shadowEl = el)} className="bot-shadow" aria-hidden />}
      {gl && <div ref={(el) => (bot.zzzEl = el)} className="bot-zzz" data-on="0" aria-hidden><span>z</span><span>z</span><span>Z</span></div>}
      {gl && <div ref={(el) => (bot.starsEl = el)} className="bot-stars" data-on="0" aria-hidden><span>✦</span><span>✦</span><span>✦</span></div>}
      {gl && <div ref={(el) => (bot.notesEl = el)} className="bot-notes" data-on="0" aria-hidden><span>♪</span><span>♫</span><span>♪</span></div>}
      <div ref={(el) => (bot.bubbleEl = el)} className="bot-bubble-track" >
        <p className={`bot-bubble ${bubble ? "is-on" : ""}`} aria-live="polite">{bubble}</p>
      </div>
      <button
        ref={(el) => { hit.current = el; bot.hitEl = gl ? el : null; }}
        type="button"
        aria-label={count ? `Poke Pip (poked ${count} ${count === 1 ? "time" : "times"} this visit)` : "Poke Pip"}
        onClick={() => { if (grab.current?.dropped && performance.now() - grab.current.dropped < 400) { grab.current = null; return; } grab.current = null; poke(); }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        title="Poke me, or pick me up and drop me somewhere"
        onPointerEnter={(e) => { if (e.pointerType !== "mouse") return; bot.hover = true; if (!pokes.current.total) say("Psst. Poke me.", "hover"); else if (!count) say(`Welcome back! You've poked me ${pokes.current.total === 1 ? "once" : `${pokes.current.total} times`}.`, "hover"); }}
        onPointerLeave={() => { bot.hover = false; hush("hover"); }}
        onFocus={() => (bot.hover = true)}
        onBlur={() => (bot.hover = false)}
        className={gl ? "bot-hit" : "bot-hit bot-hit-flat"}
      >
        {!gl && <BotFace className="w-9 h-9" />}
      </button>
    </>
  );
}
