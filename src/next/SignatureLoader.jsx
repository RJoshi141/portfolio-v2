// The loading screen: my signature, signed as the site loads. The pen follows the order I sign it in:
// the straight stroke of the R, then the R's sweep (up, round the bowl, and out into the long line
// to the right), then the j, straight down, round its loop and up and out to the right. A small ink dot rides the pen tip and the count runs to 100.
// At 100 it holds a beat, lifts and fades, and the page appears.
// The wait ends when the page and fonts are in, with a short minimum so the signing reads, and a cap
// so a slow connection never holds anyone up.
import { useLayoutEffect, useRef } from "react";
import { gsap } from "./motion";

const SEEN = 700; // ms it shows at least
const MAX = 1800; // ms from the start, at most
const INK = "var(--ink)"; // follows the theme

// traced from the signature, on its own 350 x 294 grid, in signing order
const STROKES = [
  "M123 74C123.7 79.2 125.2 94.8 127 105C128.8 115.2 131.7 125 134 135C136.3 145 139.8 160 141 165", // R, the stem
  "M45 134C45.3 132.3 44.2 128.3 47 124C49.8 119.7 53.5 114.7 62 108C70.5 101.3 87.5 90.2 98 84C108.5 77.8 114.7 74.7 125 71C135.3 67.3 150.7 63.5 160 62C169.3 60.5 176.2 60.7 181 62C185.8 63.3 188.5 66.7 189 70C189.5 73.3 188 76.8 184 82C180 87.2 172.7 93.7 165 101C157.3 108.3 146.8 118.2 138 126C129.2 133.8 118.5 141.7 112 148C105.5 154.3 100.5 161 99 164C97.5 167 97.8 168.2 103 166C108.2 163.8 119.7 156.5 130 151C140.3 145.5 153.3 138.7 165 133C176.7 127.3 187.5 121.8 200 117C212.5 112.2 227 107.7 240 104C253 100.3 271.7 96.5 278 95", // R, the sweep
  "M201 87C201.8 91.7 204.7 106.2 206 115C207.3 123.8 207 130 209 140C211 150 215.3 164.2 218 175C220.7 185.8 224.3 196.7 225 205C225.7 213.3 224.2 220.5 222 225C219.8 229.5 215.2 231.8 212 232C208.8 232.2 205.5 231.3 203 226C200.5 220.7 197.3 209.3 197 200C196.7 190.7 199 180 201 170C203 160 206.2 149.7 209 140C211.8 130.3 213.7 121.5 218 112C222.3 102.5 232.2 87.8 235 83", // j
];
const LIFT = 0.04; // a short pause between strokes, as a share of the whole, while the pen lifts

export default function SignatureLoader({ onDone }) {
  const root = useRef(null), art = useRef(null), lines = useRef(null), tip = useRef(null), count = useRef(null);

  useLayoutEffect(() => {
    import("./bot/Bot"); // warm up the chat so Pip arrives right after
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loaded = new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true })));
    const seen = new Promise((r) => setTimeout(r, SEEN));
    const ready = Promise.race([Promise.all([loaded, document.fonts?.ready, seen]), new Promise((r) => setTimeout(r, MAX))]);

    // each stroke hidden by its own length; the progress walks through them in order, with lifts between
    const paths = [...lines.current.querySelectorAll("path")];
    const lens = paths.map((p) => p.getTotalLength());
    const ink = 1 - LIFT * (paths.length - 1);
    const total = lens.reduce((a, b) => a + b, 0);
    let start = 0;
    const spans = lens.map((l) => { const s = start, e = s + (l / total) * ink; start = e + LIFT; return [s, e]; });
    paths.forEach((p, i) => { p.style.strokeDasharray = `${lens[i]} ${lens[i]}`; p.style.strokeDashoffset = lens[i]; });

    const prog = { p: 0 };
    const draw = () => {
      let at = null;
      paths.forEach((p, i) => {
        const [s, e] = spans[i];
        const t = Math.max(0, Math.min(1, (prog.p - s) / (e - s)));
        p.style.strokeDashoffset = lens[i] * (1 - t);
        if (t > 0 && t < 1) at = p.getPointAtLength(lens[i] * t);
      });
      if (at) { tip.current.setAttribute("cx", at.x); tip.current.setAttribute("cy", at.y); tip.current.style.opacity = 1; }
      else tip.current.style.opacity = 0;
      count.current.textContent = String(Math.round(prog.p * 100)).padStart(2, "0");
    };
    const creep = gsap.to(prog, { p: 0.86, duration: reduced ? 0.2 : 0.75, ease: "power1.inOut", onUpdate: draw });

    let tl, alive = true;
    ready.then(() => {
      if (!alive) return;
      creep.kill();
      tl = gsap.timeline({ onComplete: onDone });
      tl.to(prog, { p: 1, duration: reduced ? 0.1 : 0.25, ease: "power1.out", onUpdate: draw })
        .to(count.current, { opacity: 0, duration: 0.2 }, "+=0.2")
        .to(art.current, { y: -8, opacity: 0, duration: 0.3, ease: "power2.in" }, "<")
        .to(root.current, { autoAlpha: 0, duration: 0.25, ease: "power1.inOut" }, "-=0.1");
    });
    return () => { alive = false; creep.kill(); tl?.kill(); };
  }, [onDone]);

  return (
    <div ref={root} className="pencil-loader" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-3">
        <svg ref={art} viewBox="35 52 255 190" width="220" height="164" aria-hidden className="overflow-visible">
          <g ref={lines} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            {STROKES.map((d) => <path key={d} d={d} />)}
          </g>
          <circle ref={tip} r="2.2" fill={INK} style={{ opacity: 0 }} />
        </svg>
        <span ref={count} className="geo-count">00</span>
      </div>
    </div>
  );
}
