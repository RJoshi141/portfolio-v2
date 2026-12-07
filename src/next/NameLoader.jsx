// The loading screen, after the Gavin Schneider Productions intro: a black screen, my initials rise
// into the middle, one after the other (R, then J), then they slide apart and the rest of
// "Ritika Joshi" fades in between them, left to right. Once the page is ready the name fades away left to
// right, then the black splits down the middle and opens like two doors to show the page.
// The wait ends when the page and fonts are in, with a short minimum so the name reads, and a cap
// so a slow connection never holds anyone up.
// The older loader, kept to switch back: SignatureLoader.jsx.
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { gsap } from "./motion";

const NAME = "Ritika Joshi";
const INITIALS = new Set([0, 7]); // R and J
const STRIPS = 2; // the black is two halves that part down the middle
const SEEN = 2100; // ms it shows at least (long enough for the name to open out)
const MAX = 4000; // ms from the start, at most

export default function NameLoader({ onDone }) {
  const root = useRef(null), word = useRef(null), strips = useRef(null);
  const done = useRef(onDone);
  done.current = onDone; // the effect runs once; a new onDone from a re-render must not restart it

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loaded = new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true })));
    const seen = new Promise((r) => setTimeout(r, reduced ? 400 : SEEN));
    const ready = Promise.race([Promise.all([loaded, document.fonts?.ready, seen]), new Promise((r) => setTimeout(r, MAX))]);

    const chars = [...word.current.querySelectorAll(".nl-char")];
    const initials = chars.filter((c) => c.dataset.initial != null);
    const rest = chars.filter((c) => c.dataset.initial == null);
    const bars = [...strips.current.children];

    let intro, out, alive = true;
    // while the loader runs, a frozen frame pauses the animation instead of jumping it ahead (by default
    // GSAP only does that for freezes over half a second, so a shorter one could skip R's fade entirely)
    gsap.ticker.lagSmoothing(80, 16);
    // the first moments of a page load are busy (the app mounting, images decoding), and a stalled
    // frame there swallowed R's fade. So wait for the browser to go quiet, then start.
    const settled = document.fonts.ready.then(() => new Promise((r) => {
      const go = () => requestAnimationFrame(() => requestAnimationFrame(r));
      "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 700 }) : setTimeout(go, 250);
    }));
    settled.then(() => {
      if (!alive) return;
      // the name is laid out in full from the start; only R and J move, and only with transforms
      // (animating widths re-lays the text every frame, which made the letters tremble).
      // R and J start pushed together in the middle, then glide out to their places.
      gsap.set(rest, { opacity: 0 });
      gsap.set(word.current, { opacity: 1 });
      const [r, j] = initials.map((c) => c.parentElement); // move the masks, not the letters inside
      gsap.set([r, j], { clearProps: "transform" }); // measure where they really sit (a re-run may have moved them)
      const box = word.current.getBoundingClientRect(), rb = r.getBoundingClientRect(), jb = j.getBoundingClientRect();
      const left = box.left + box.width / 2 - (rb.width + jb.width) / 2; // R and J side by side, centred
      const dr = left - rb.left, dj = left + rb.width - jb.left;
      intro = gsap.timeline();
      if (reduced) { intro.set(rest, { opacity: 1 }); return; }
      gsap.set(r, { x: dr, force3D: true });
      gsap.set(j, { x: dj, force3D: true });
      intro.fromTo(initials, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: "power3.out", stagger: 0.22, delay: 0.15 }) // R rises out of its mask, then J
        // R and J slide apart to make room, then the rest of the name fades in, left to right
        .to([r, j], { x: 0, duration: 0.9, ease: "power3.inOut", force3D: true }, "+=0.25")
        .to(rest, { opacity: 1, duration: 0.3, ease: "power1.out", stagger: 0.022 }, "-=0.3") // as R and J are settling
        .set([r, j], { clearProps: "transform" });
    });

    Promise.all([ready, settled]).then(() => { // never leave before the name has started
      if (!alive) return;
      if (window.matchMedia("(min-width: 768px)").matches) import("./bot/Bot"); // warm up the chat now, after the name is up, so Pip arrives right after
      const go = () => {
        out = gsap.timeline({ onComplete: () => done.current?.() });
        out.to(chars, { opacity: 0, duration: 0.4, ease: "power1.in", stagger: reduced ? 0 : 0.025 }, "+=0.35")
          // once the name is gone, the black splits down the middle and the two halves slide apart
          .to(bars, { xPercent: (i) => (i ? 100 : -100), duration: reduced ? 0.3 : 1, ease: "power3.inOut", force3D: true }, "+=0.15")
          .set(root.current, { pointerEvents: "none" }, "<");
      };
      // let the opening finish first, however quickly the page arrived
      if (intro && intro.isActive()) intro.eventCallback("onComplete", go);
      else go();
    });
    return () => { alive = false; intro?.kill(); out?.kill(); gsap.ticker.lagSmoothing(500, 33); };
  }, []);

  // straight onto <body>, outside #root: the whole app fades in on load, and inside it the black
  // screen (and R) faded in with it, so R never seemed to rise. Out here it's black from the first frame.
  return createPortal(
    <div ref={root} className="pencil-loader name-loader" role="status" aria-label="Loading">
      <div ref={strips} className="nl-strips" aria-hidden>
        {Array.from({ length: STRIPS }, (_, i) => <span key={i} />)}
      </div>
      <p ref={word} className="nl-word" aria-hidden>
        {[...NAME].map((c, i) => (
          <span key={i} className="nl-mask">
            <span className="nl-char" data-initial={INITIALS.has(i) ? "" : undefined}>{c === " " ? " " : c}</span>
          </span>
        ))}
      </p>
    </div>,
    document.body
  );
}
