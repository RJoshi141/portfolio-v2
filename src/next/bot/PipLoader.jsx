// The loading screen: the site's own off-white, with the real 3D Pip small in the middle, bopping
// side to side while the page gets ready, and a black pill filling up underneath. Pip is the same model as the one at the
// bottom of the page (it lives in the BotScene chunk, so loading it here also warms up that one).
// When the fonts and the page are in and Pip has been on screen for a moment (with a cap so slow
// media or a slow GPU never keep anyone waiting), Pip twirls and flies down to the bottom corner, where
// the page-edge Pip takes over, while the screen fades away.
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../motion";

const LoaderPip = lazy(() => import("./BotScene").then((m) => ({ default: m.LoaderPip })));

const SEEN = 1500; // ms Pip is on screen at least, watching the pill fill
const MAX = 3600; // ms from the start, at most: slow media or a slow GPU never keep anyone waiting
const SIZE = 72; // the little canvas Pip floats in
const BAR = 150; // the pill's width; Pip watches its filling edge

const webgl = () => {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
};

export default function PipLoader({ onDone }) {
  const root = useRef(null), pipEl = useRef(null), bar = useRef(null);
  const pip = useMemo(() => ({ twirl: false, progress: 0.04, barW: BAR, barBelow: 46 }), []);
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
    // ready = the page is in and Pip has been seen for a moment; or the cap, whichever comes first
    const seen = (gl ? pipReady.current : Promise.resolve()).then(() => new Promise((r) => setTimeout(r, gl ? SEEN : 600)));
    const ready = Promise.race([Promise.all([loaded, document.fonts?.ready, seen]), new Promise((r) => setTimeout(r, MAX))]);

    // the bar creeps toward the end while we wait, then fills when everything's in
    let tl, alive = true;
    const track = () => (pip.progress = gsap.getProperty(bar.current, "scaleX")); // so Pip can watch it fill
    // the pill starts filling once Pip is there to watch it (straight away without WebGL)
    const creep = gsap.to(bar.current, { scaleX: 0.85, duration: 1.7, ease: "power1.inOut", onUpdate: track, paused: true });
    (gl ? pipReady.current : Promise.resolve()).then(() => alive && creep.play());
    ready.then(() => {
      if (!alive) return;
      creep.kill();
      tl = gsap.timeline({ onComplete: onDone });
      tl.to(bar.current, { scaleX: 1, duration: 0.3, ease: "power2.out", onUpdate: track })
        .call(() => (pip.progress = -1)) // done watching: look back up for the exit
        .to(bar.current.parentNode, { autoAlpha: 0, duration: 0.2, ease: "power1.in" }, "+=0.05");
      if (reduced || !gl || !shownAt.current) { tl.to(root.current, { autoAlpha: 0, duration: 0.4 }); return; }
      // where the page-edge Pip starts: near the right edge, just above the bottom
      const W = innerWidth, H = innerHeight, edge = Math.min(70, W * 0.12);
      const box = pipEl.current.getBoundingClientRect();
      const toX = (W < 640 ? W - edge : W - edge - 40) - (box.left + box.width / 2);
      const toY = H - 40 - (box.top + box.height / 2);
      tl.call(() => (pip.twirl = true), null, "<")
        .to(pipEl.current, { y: -14, duration: 0.3, ease: "power2.out" }, "<")
        .to(pipEl.current, { x: toX, y: toY, scale: 0.5, duration: 0.7, ease: "power3.inOut" }, "+=0.45")
        .to(root.current, { backgroundColor: "rgba(252,252,250,0)", duration: 0.6, ease: "power1.inOut" }, "<0.1")
        .to(pipEl.current, { autoAlpha: 0, duration: 0.18 }, ">-0.12");
    });
    return () => { alive = false; creep.kill(); tl?.kill(); };
  }, [onDone, pip, gl]);

  return (
    <div ref={root} className="pip-loader" role="status" aria-label="Loading">
      <div className="flex flex-col items-center">
        <div ref={pipEl} className={`pl-pip ${shown ? "is-shown" : ""}`} style={{ width: SIZE, height: SIZE }}>
          {gl && <Suspense fallback={null}><LoaderPip pip={pip} size={SIZE} onReady={onReady} /></Suspense>}
        </div>
        <div className="pl-track mt-3" aria-hidden><div ref={bar} className="pl-bar" /></div>
      </div>
    </div>
  );
}
