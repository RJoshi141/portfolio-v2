// The loading screen: the site's own off-white, with the real 3D Pip small in the middle of a ring of
// sixteen little black dots, like a clock face. They start as faint specks; as the page gets ready they
// pop to full size one by one, clockwise from 12 o'clock, each with a springy boing. Pip watches the
// newest one pop: its head turns and tips to follow (up at the top, right on the right, chin down at
// the bottom), eyes sliding a little further.
// When the last dot pops, a wave runs round the ring (each dot bounces in turn and flips to one of the
// dock's colours: red, purple, green, blue) and Pip squints happily at you; then the dots burst outward like confetti and fade while Pip twirls and flies down to the
// bottom corner, where the page-edge Pip takes over, and the screen fades away.
// Pip is the same model as the one at the bottom of the page (it lives in the BotScene chunk, so
// loading it here also warms up that one). The wait ends when the fonts and the page are in and Pip
// has been on screen for a moment, with a cap so slow media or a slow GPU never keep anyone waiting.
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../motion";

const LoaderPip = lazy(() => import("./BotScene").then((m) => ({ default: m.LoaderPip })));

const SEEN = 1500; // ms Pip is on screen at least, watching the dots
const MAX = 3600; // ms from the start, at most
const SIZE = 72; // the little canvas Pip floats in
const STAGE = 132; // the ring's box, in px
const N = 16, R = 56, DOT = 7; // how many dots, the ring's radius and each dot's size, in px
const HUES = ["#F2917A", "#AE8BEF", "#6FCB98", "#72B3EE"]; // softened dock icon colours: work, about, resume, contact

// each dot's direction from the centre, clockwise from 12 o'clock (screen: y down)
const DIRS = Array.from({ length: N }, (_, i) => {
  const a = (i / N) * Math.PI * 2;
  return { x: Math.sin(a), y: -Math.cos(a) };
});

const webgl = () => {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
};

export default function PipLoader({ onDone }) {
  const root = useRef(null), ring = useRef(null), pipEl = useRef(null);
  const pip = useMemo(() => ({ twirl: false, look: { x: 0, y: -1 }, happy: false }), []);
  const [gl] = useState(webgl);
  const [shown, setShown] = useState(false); // Pip fades in once its first frame is drawn
  const shownAt = useRef(0);
  const pipReady = useRef(null);
  if (!pipReady.current) { let r; pipReady.current = new Promise((res) => (r = res)); pipReady.current.resolve = r; }
  const onReady = () => { shownAt.current = performance.now(); setShown(true); pipReady.current.resolve(); };

  useLayoutEffect(() => {
    import("./Bot"); // warm up the chat too, so the handoff is seamless
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loaded = new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true })));
    const seen = (gl ? pipReady.current : Promise.resolve()).then(() => new Promise((r) => setTimeout(r, gl ? SEEN : 600)));
    const ready = Promise.race([Promise.all([loaded, document.fonts?.ready, seen]), new Promise((r) => setTimeout(r, MAX))]);

    const dots = [...ring.current.children];
    gsap.set(dots, { scale: 0.35, opacity: 0.18 });

    // as progress passes each dot, it pops: overshoots, springs back, and Pip turns to look at it
    let tl, alive = true, lit = 0;
    const prog = { p: 0 };
    const draw = () => {
      const want = Math.min(N, Math.floor(prog.p * N + 0.0001));
      while (lit < want) {
        const i = lit++;
        gsap.fromTo(dots[i], { scale: 0.35, opacity: 0.18 }, { scale: 1, opacity: 1, duration: reduced ? 0.2 : 0.7, ease: reduced ? "none" : "elastic.out(1.2, 0.4)" });
        if (!pip.happy) pip.look = DIRS[i];
      }
    };
    // it starts once Pip is there to watch (straight away without WebGL)
    const creep = gsap.to(prog, { p: 13.5 / N, duration: 1.8, ease: "none", onUpdate: draw, paused: true });
    (gl ? pipReady.current : Promise.resolve()).then(() => alive && creep.play());

    ready.then(() => {
      if (!alive) return;
      creep.kill();
      tl = gsap.timeline({ onComplete: onDone });
      // pop the rest, then a wave runs round the ring and Pip squints happily at you
      tl.to(prog, { p: 1, duration: 0.3, ease: "none", onUpdate: draw })
        .call(() => { pip.look = null; pip.happy = true; }, null, "+=0.25");
      tl.to(dots, { backgroundColor: (i) => HUES[i % HUES.length], duration: 0.15, stagger: reduced ? 0 : 0.03 }, "<");
      if (!reduced) tl.to(dots, { scale: 1.6, duration: 0.13, ease: "power2.out", yoyo: true, repeat: 1, stagger: 0.03 }, "<");
      if (reduced || !gl || !shownAt.current) { tl.to(root.current, { autoAlpha: 0, duration: 0.4 }, "+=0.2"); return; }
      // where the page-edge Pip starts: near the right edge, just above the bottom
      const W = innerWidth, H = innerHeight, edge = Math.min(70, W * 0.12);
      const box = pipEl.current.getBoundingClientRect();
      const toX = (W < 640 ? W - edge : W - edge - 40) - (box.left + box.width / 2);
      const toY = H - 40 - (box.top + box.height / 2);
      tl.call(() => { pip.happy = false; pip.twirl = true; }, null, "+=0.1")
        // the dots burst outward like confetti, each its own way, and fade
        .to(dots, {
          x: (i) => DIRS[i].x * (34 + Math.random() * 30), y: (i) => DIRS[i].y * (34 + Math.random() * 30),
          scale: () => 0.2 + Math.random() * 0.5, opacity: 0, duration: 0.6, ease: "power3.out", stagger: { each: 0.012, from: "random" },
        }, "<")
        .to(pipEl.current, { y: -12, duration: 0.3, ease: "power2.out" }, "<")
        .to(pipEl.current, { x: toX, y: toY, scale: 0.5, duration: 0.7, ease: "power3.inOut" }, "+=0.3")
        .to(root.current, { backgroundColor: "rgba(252,252,250,0)", duration: 0.6, ease: "power1.inOut" }, "<0.1")
        .to(pipEl.current, { autoAlpha: 0, duration: 0.18 }, ">-0.12");
    });
    return () => { alive = false; creep.kill(); tl?.kill(); gsap.killTweensOf(dots); };
  }, [onDone, pip, gl]);

  return (
    <div ref={root} className="pip-loader" role="status" aria-label="Loading">
      <div className="relative grid place-items-center" style={{ width: STAGE, height: STAGE }}>
        {/* the ring of dots, like a clock face */}
        <div ref={ring} className="absolute inset-0" aria-hidden>
          {DIRS.map((d, i) => (
            <span key={i} className="pl-dot" style={{ width: DOT, height: DOT, left: STAGE / 2 + d.x * R - DOT / 2, top: STAGE / 2 + d.y * R - DOT / 2 }} />
          ))}
        </div>
        <div ref={pipEl} className={`pl-pip ${shown ? "is-shown" : ""}`} style={{ width: SIZE, height: SIZE }}>
          {gl && <Suspense fallback={null}><LoaderPip pip={pip} size={SIZE} onReady={onReady} /></Suspense>}
        </div>
      </div>
    </div>
  );
}
