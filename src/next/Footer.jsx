// The footer on every page: a black band, kept simple. My name across the top, then one row: the
// local time in a pill, Email and LinkedIn, and the year.
// Across the bottom, after sarahkim.com.au: my name, huge, drawn in fine dots that really move. The
// pointer shoves the dots out of its way, clearing a pocket around itself, and drags the nearby ones
// along as it moves; let go, and each dot springs back home on its own, so the letters stream back
// together in little trails.
import { useEffect, useRef, useState } from "react";
import { socials } from "../revamp/data/content";

const email = socials.find((s) => s.label === "Email");

const NAME = "Ritika Joshi";
function DotName() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, cx = cv.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, step = 5, R = 70, raf = 0, alive = true;
    // each dot: home (hx, hy), where it is (x, y) and how fast it's going (vx, vy)
    let hx = new Float32Array(0), hy = hx, x = hx, y = hx, vx = hx, vy = hx, count = 0;
    // the pointer, how far it moved since the last frame, and whether it's over the name
    const m = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, on: false };
    // sample the name, set in the header serif, on a grid: every grid point inside a letter is a dot
    const build = () => {
      // gone, or laid out at no width (a page mid-swap, a hidden tab): wait for the next resize
      if (!alive || !cv.parentElement || cv.parentElement.clientWidth < 20) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.parentElement.clientWidth;
      step = w < 700 ? 3.5 : 5;
      const off = document.createElement("canvas"), oc = off.getContext("2d");
      // a touch heavier on small screens, where light strokes would only be a dot or two wide
      const font = (px) => `${w < 700 ? 500 : 300} ${px}px Fraunces, Georgia, serif`;
      // the serif changes shape with size (optical sizing), so fit by measuring at the size itself
      let size = 100, mt;
      for (let n = 0; n < 4; n++) {
        oc.font = font(size);
        mt = oc.measureText(NAME);
        size *= (w - 2) / (mt.actualBoundingBoxRight + mt.actualBoundingBoxLeft);
      }
      oc.font = font(size);
      mt = oc.measureText(NAME);
      const top = mt.actualBoundingBoxAscent, bottom = mt.actualBoundingBoxDescent;
      h = Math.ceil(top + bottom) + 4;
      if (!(h > 4) || !isFinite(size)) return; // the font measured as nothing: try again on the next resize
      R = Math.max(34, h * 0.28);
      off.width = Math.ceil(w); off.height = h;
      oc.font = font(size); oc.fillStyle = "#000";
      oc.fillText(NAME, mt.actualBoundingBoxLeft, top + 2);
      const px = oc.getImageData(0, 0, off.width, off.height).data;
      const pts = [];
      for (let yy = step / 2; yy < h; yy += step) for (let xx = step / 2; xx < w; xx += step) {
        if (px[(Math.floor(yy) * off.width + Math.floor(xx)) * 4 + 3] > 128) pts.push(xx, yy);
      }
      count = pts.length / 2;
      hx = new Float32Array(count); hy = new Float32Array(count);
      for (let n = 0; n < count; n++) { hx[n] = pts[n * 2]; hy[n] = pts[n * 2 + 1]; }
      x = hx.slice(); y = hy.slice(); vx = new Float32Array(count); vy = new Float32Array(count);
      cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
      cv.style.height = `${h}px`;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const draw = () => {
      cx.clearRect(0, 0, w, h);
      cx.fillStyle = "rgba(255,255,255,.26)";
      const d = Math.max(1.4, step * 0.42), half = d / 2;
      for (let n = 0; n < count; n++) cx.fillRect(x[n] - half, y[n] - half, d, d);
    };
    // one step of the physics: a spring home, friction, the pointer's shove and its drag
    const tick = () => {
      raf = 0;
      if (!alive) return;
      const mvx = m.on ? m.x - m.px : 0, mvy = m.on ? m.y - m.py : 0;
      m.px = m.x; m.py = m.y;
      const R2 = R * R;
      let busy = m.on && (mvx || mvy);
      for (let n = 0; n < count; n++) {
        let ax = (hx[n] - x[n]) * 0.05, ay = (hy[n] - y[n]) * 0.05;
        if (m.on) {
          const dx = x[n] - m.x, dy = y[n] - m.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const dd = Math.sqrt(d2) || 1, f = 1 - dd / R;
            // pushed out to the edge of the pocket, and carried a little along with the pointer
            ax += (dx / dd) * f * f * 8 + mvx * f * 0.22;
            ay += (dy / dd) * f * f * 8 + mvy * f * 0.22;
          }
        }
        vx[n] = (vx[n] + ax) * 0.8; vy[n] = (vy[n] + ay) * 0.8;
        x[n] += vx[n]; y[n] += vy[n];
        if (!busy && (Math.abs(vx[n]) + Math.abs(vy[n]) > 0.02 || Math.abs(hx[n] - x[n]) + Math.abs(hy[n] - y[n]) > 0.15)) busy = true;
      }
      draw();
      if (busy || m.on) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && !still) raf = requestAnimationFrame(tick); };
    const move = (e) => {
      const b = cv.getBoundingClientRect();
      const nx = e.clientX - b.left, ny = e.clientY - b.top;
      const inside = ny > -R && ny < h + R && nx > -R && nx < w + R;
      if (inside && !m.on) { m.px = nx; m.py = ny; }
      m.x = nx; m.y = ny; m.on = inside;
      kick();
    };
    const leave = () => { m.on = false; kick(); };
    const foot = cv.closest("footer");
    const ro = new ResizeObserver(build);
    ro.observe(cv.parentElement);
    Promise.all([document.fonts?.load("300 100px Fraunces"), document.fonts?.load("500 100px Fraunces")]).then(() => alive && build());
    foot.addEventListener("pointermove", move);
    foot.addEventListener("pointerdown", move);
    foot.addEventListener("pointerleave", leave);
    return () => { alive = false; ro.disconnect(); cancelAnimationFrame(raf); foot.removeEventListener("pointermove", move); foot.removeEventListener("pointerdown", move); foot.removeEventListener("pointerleave", leave); };
  }, []);
  return <div className="ef-name"><canvas ref={ref} aria-hidden /></div>;
}

// the local time as people say it, "7:40 pm", ticking over each minute
const useTime = () => {
  const [t, setT] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "America/Los_Angeles" });
    const tick = () => setT(fmt.format(new Date()).toLowerCase());
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return t;
};
const linkedin = socials.find((s) => s.label === "LinkedIn");

export default function Footer() {
  const time = useTime();
  return (
    <footer className="site-foot ef" aria-label="Footer">
      <DotName />
      <div className="ef-row">
        <p className="ef-time">
          <span className="ef-live" aria-hidden />
          <span>Local time</span><span className="ef-sep" aria-hidden />
          <span>San Francisco</span>
          <time className="ef-clock">{time}</time>
        </p>
        <nav className="ef-links" aria-label="Contact">
          <a href={email.href}>Email</a>
          {linkedin && <a href={linkedin.href} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
        </nav>
        <p className="ef-copy">© {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
