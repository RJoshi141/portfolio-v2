// Ink drops, the calm one of the two games on About: a round bowl of still water. Press to drop ink
// and it blooms out; keep pressing and drag to pour a line of it; just move over the water and your
// cursor stirs a soft current that swirls and marbles what's there. Pick any colour, from the
// swatches or the colour wheel. Inks mix like real ones (blue into yellow goes green), the water
// turns slowly on its own, and over time the colour fades back to clear.
// Under the hood it's a small "stable fluids" simulation (Jos Stam's): a velocity field, kept
// swirl-only by a pressure solve, carrying three channels of how much light the ink soaks up.
// It's drawn at a low resolution and scaled up soft, which reads as ink in water.
// The colours sit under the bowl as ink blots, warm to cool, with one last rainbow blot for any colour.
// "Take a picture" snaps the bowl; you can keep it, or pin it to the wall: a strip of everyone's mixes
// under the bowl, kept by a tiny worker (see ink-worker/). Without that worker set up, the camera
// still works and only the wall is hidden.
import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "./sound";
// the games sit a little lower in the mix than the rest of the site
const VOL = 0.45;
const sfx = (name, force, v = 1, rate) => play(name, force, v * VOL, rate);

const N = 140; // simulation cells across
const S = N + 2; // with a border
const ITER = 14; // pressure solve passes
const PAPER = [251, 250, 246];
// the inks, warm to cool and ending on black, each shown as its own blot
const PANS = [
  { name: "Vermilion", hex: "#e0472f" },
  { name: "Ochre", hex: "#e0a526" },
  { name: "Pip pink", hex: "#E784B0" },
  { name: "Teal", hex: "#1f8a8a" },
  { name: "Indigo", hex: "#3b4cc0" },
  { name: "Ink", hex: "#141413" },
];
const WALL = import.meta.env.VITE_INK_URL; // the wall's worker; unset means no wall
const SHOT = 480; // the picture is this many pixels square
const IX = (i, j) => i + S * j;

// how much of each channel a colour soaks up, so drops mix the way pigments do
const absorb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => -Math.log(Math.max(c / 255, 0.04)));
};

const makeSim = () => {
  const f = () => new Float32Array(S * S);
  const inside = new Uint8Array(S * S); // the bowl: a circle inside the grid
  const c = (N + 1) / 2, r = N / 2 - 0.5;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) inside[IX(i, j)] = (i - c) ** 2 + (j - c) ** 2 < r * r ? 1 : 0;
  return { u: f(), v: f(), u0: f(), v0: f(), p: f(), div: f(), d: [f(), f(), f()], d0: [f(), f(), f()], inside };
};

const bnd = (b, x) => {
  for (let i = 1; i <= N; i++) {
    x[IX(0, i)] = b === 1 ? -x[IX(1, i)] : x[IX(1, i)];
    x[IX(N + 1, i)] = b === 1 ? -x[IX(N, i)] : x[IX(N, i)];
    x[IX(i, 0)] = b === 2 ? -x[IX(i, 1)] : x[IX(i, 1)];
    x[IX(i, N + 1)] = b === 2 ? -x[IX(i, N)] : x[IX(i, N)];
  }
};

const advect = (b, d, d0, u, v, dt) => {
  const dt0 = dt * N;
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
    let x = i - dt0 * u[IX(i, j)], y = j - dt0 * v[IX(i, j)];
    x = Math.max(0.5, Math.min(N + 0.5, x)); y = Math.max(0.5, Math.min(N + 0.5, y));
    const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, s0 = 1 - s1, t0 = 1 - t1;
    d[IX(i, j)] = s0 * (t0 * d0[IX(i0, j0)] + t1 * d0[IX(i0, j0 + 1)]) + s1 * (t0 * d0[IX(i0 + 1, j0)] + t1 * d0[IX(i0 + 1, j0 + 1)]);
  }
  bnd(b, d);
};

const project = (s) => {
  const { u, v, p, div, inside } = s, h = 1 / N;
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
    div[IX(i, j)] = -0.5 * h * (u[IX(i + 1, j)] - u[IX(i - 1, j)] + v[IX(i, j + 1)] - v[IX(i, j - 1)]);
    p[IX(i, j)] = 0;
  }
  bnd(0, div); bnd(0, p);
  for (let k = 0; k < ITER; k++) {
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      p[IX(i, j)] = (div[IX(i, j)] + p[IX(i - 1, j)] + p[IX(i + 1, j)] + p[IX(i, j - 1)] + p[IX(i, j + 1)]) / 4;
    }
    bnd(0, p);
  }
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
    const k = IX(i, j);
    if (!inside[k]) { u[k] = 0; v[k] = 0; continue; } // the bowl's wall
    u[k] -= 0.5 * (p[IX(i + 1, j)] - p[IX(i - 1, j)]) / h;
    v[k] -= 0.5 * (p[IX(i, j + 1)] - p[IX(i, j - 1)]) / h;
  }
  bnd(1, u); bnd(2, v);
};

const stepSim = (s, dt, fade) => {
  const { u, v, u0, v0, d, d0, inside } = s;
  project(s);
  u0.set(u); v0.set(v);
  advect(1, u, u0, u0, v0, dt); advect(2, v, v0, u0, v0, dt);
  project(s);
  for (let k = 0; k < S * S; k++) { u[k] *= 0.996; v[k] *= 0.996; }
  for (let c = 0; c < 3; c++) {
    d0[c].set(d[c]);
    advect(0, d[c], d0[c], u, v, dt);
    const dc = d[c];
    for (let k = 0; k < S * S; k++) dc[k] = inside[k] ? dc[k] * fade : 0;
  }
};

// an ink blot: a wobbly round splat and a few droplets thrown off it, different for every seed
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const blot = (seed) => {
  const r = rnd(seed * 97 + 13), pts = [], n = 11;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, rad = 13 + r() * 5 + (r() < 0.25 ? 4 : 0);
    pts.push([24 + Math.cos(a) * rad, 24 + Math.sin(a) * rad]);
  }
  // a smooth closed curve through the points
  let d = "";
  pts.forEach((p, k) => {
    const p0 = pts[(k - 1 + n) % n], p1 = p, p2 = pts[(k + 1) % n], p3 = pts[(k + 2) % n];
    if (!k) d += `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  });
  const drops = Array.from({ length: 2 + Math.floor(r() * 2) }, () => {
    const a = r() * Math.PI * 2, dist = 20 + r() * 3.5;
    return [24 + Math.cos(a) * dist, 24 + Math.sin(a) * dist, 1.3 + r() * 1.7];
  });
  return { d: d + "Z", drops };
};
const BLOTS = Array.from({ length: 7 }, (_, k) => blot(k + 3));
const Blot = ({ shape, fill }) => (
  <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible" aria-hidden>
    <path d={shape.d} fill={fill} />
    {shape.drops.map(([x, y, rr], k) => <circle key={k} cx={x} cy={y} r={rr} fill={fill} />)}
  </svg>
);

// colour maths for the picker
const hsvHex = (h, sat, val) => {
  const f = (n) => { const k = (n + h / 60) % 6; return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1)); };
  return "#" + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
};
const hexHsv = (hex) => {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  const h = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
};

// the any-colour picker, in the site's own style: a white card (like the settings popover) with a
// soft square to pick how strong and how dark, a hue strip, and the colour as a blot with its code
const Picker = ({ value, onPick, onClose }) => {
  const [hsv, setHsv] = useState(() => hexHsv(value));
  const card = useRef(null);
  const [h, sat, val] = hsv;
  const hex = hsvHex(h, sat, val);
  const [code, setCode] = useState(hex.toUpperCase());
  useEffect(() => setCode(hex.toUpperCase()), [hex]);
  // close on a click outside or Escape
  useEffect(() => {
    const out = (e) => { if (card.current && !card.current.closest(".ink-pick-wrap").contains(e.target)) onClose(); };
    const esc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [onClose]);
  const set = (next) => { setHsv(next); onPick(hsvHex(...next), true); };
  const drag = (fn) => (e) => {
    const el = e.currentTarget; el.setPointerCapture(e.pointerId);
    const move = (ev) => { const r = el.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))); };
    move(e);
    el.onpointermove = move;
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  };
  const nudge = (e, i, step, lo, hi) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? step : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -step : 0;
    if (!d) return; e.preventDefault();
    const next = [...hsv]; next[i] = Math.max(lo, Math.min(hi, next[i] + d)); set(next);
  };
  return (
    <div ref={card} className="ink-pick" role="dialog" aria-label="Mix any colour">
      <div className="ink-pick-sv" style={{ "--hue": `hsl(${h} 100% 50%)` }} onPointerDown={drag((x, y) => set([h, x, 1 - y]))}
        role="slider" tabIndex={0} aria-label="Strength and darkness" aria-valuetext={code} onKeyDown={(e) => nudge(e, 1, 0.05, 0, 1)}>
        <i style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%`, background: hex }} />
      </div>
      <div className="ink-pick-hue" onPointerDown={drag((x) => set([x * 359.9, sat, val]))}
        role="slider" tabIndex={0} aria-label="Hue" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(h)} onKeyDown={(e) => nudge(e, 0, 6, 0, 359.9)}>
        <i style={{ left: `${(h / 360) * 100}%`, background: `hsl(${h} 100% 50%)` }} />
      </div>
      <div className="flex items-center gap-2.5 mt-1">
        <span className="w-7 h-7 shrink-0"><Blot shape={BLOTS[6]} fill={hex} /></span>
        <input className="ink-pick-code" value={code} size={8} spellCheck={false} maxLength={7} aria-label="Colour code"
          onChange={(e) => { const v = e.target.value.toUpperCase(); setCode(v); if (/^#[0-9A-F]{6}$/.test(v)) { setHsv(hexHsv(v)); onPick(v.toLowerCase(), true); } }} />
        <button type="button" onClick={onClose} className="res-download no-red ink-pick-done">Done</button>
      </div>
    </div>
  );
};

export default function InkDrops() {
  const canvas = useRef(null), small = useRef(null);
  const sim = useRef(null);
  const ptr = useRef({ x: 0, y: 0, px: 0, py: 0, down: false, over: false, moved: false });
  const ink = useRef(absorb(PANS[2].hex));
  const clearing = useRef(0);
  const visible = useRef(true);
  const [color, setColor] = useState(PANS[2].hex);
  const [shot, setShot] = useState(null); // { url, blob } of the picture just taken
  const [flash, setFlash] = useState(false);
  const [wall, setWall] = useState([]); // [{ id, t, url }], newest first
  const [open, setOpen] = useState(false); // the wall, expanded
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = (hex, quiet) => { setColor(hex); ink.current = absorb(hex); if (!quiet) sfx("tap", false, 0.3); };
  const [mixing, setMixing] = useState(false); // the any-colour picker is open
  const closeMix = useCallback(() => setMixing(false), []);

  // the wall: everyone's pictures, newest first
  const loadWall = useCallback(() => {
    if (!WALL) return;
    fetch(`${WALL}/ink`).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.items) setWall(d.items.map((x) => ({ ...x, url: `${WALL}/ink/${x.id}` })));
    }).catch(() => {});
  }, []);
  useEffect(loadWall, [loadWall]);

  // a picture of the bowl as it is right now: the water inside its white rim, on the box's grey
  const snap = () => {
    const c = canvas.current, out = document.createElement("canvas");
    out.width = out.height = SHOT;
    const x = out.getContext("2d"), m = SHOT / 2;
    x.fillStyle = "#f1f0ed"; x.fillRect(0, 0, SHOT, SHOT);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(m, m, m - 8, 0, Math.PI * 2); x.fill();
    x.save(); x.beginPath(); x.arc(m, m, m - 22, 0, Math.PI * 2); x.clip();
    x.drawImage(c, 22, 22, SHOT - 44, SHOT - 44); x.restore();
    setFlash(true); setTimeout(() => setFlash(false), 450);
    sfx("toggle-on", false, 0.4);
    out.toBlob((blob) => {
      if (!blob) return;
      if (shot) URL.revokeObjectURL(shot.url);
      setShot({ blob, url: URL.createObjectURL(blob) });
      setNote("");
    }, "image/jpeg", 0.9);
  };
  const keep = () => {
    const a = document.createElement("a");
    a.href = shot.url; a.download = "ink-drops.jpg"; a.click();
  };
  const pin = async () => {
    setBusy(true); setNote("");
    try {
      const r = await fetch(`${WALL}/ink`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: shot.blob });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "");
      // on the wall straight away, before the worker's list catches up
      setWall((w) => [{ id: d.id, t: Date.now(), url: shot.url }, ...w]);
      setShot(null); setNote("Pinned to the wall. Thank you!");
      sfx("swipe", false, 0.3);
    } catch (e) {
      setNote(e.message === "limit" ? "That's today's limit of pictures. Come back tomorrow?" : "Couldn't reach the wall. Try again in a moment?");
    }
    setBusy(false);
  };
  const discard = () => { URL.revokeObjectURL(shot.url); setShot(null); };

  useEffect(() => {
    const s = (sim.current = makeSim());
    const c = canvas.current, ctx = c.getContext("2d");
    const sm = document.createElement("canvas"); sm.width = N; sm.height = N; small.current = sm;
    const sctx = sm.getContext("2d"), img = sctx.createImageData(N, N);
    // ink thins out over the last few cells before the bowl's edge, so the rim reads round, not stepped
    const edge = new Float32Array(N * N), mid0 = (N - 1) / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) edge[i + j * N] = Math.max(0, Math.min(1, (N / 2 - 1.5 - Math.hypot(i - mid0, j - mid0)) / 4));

    const fit = () => {
      const w = c.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(w * dpr); c.height = Math.round(w * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0 });
    io.observe(c);

    // a soft splash of ink (amount 0 to 1) and, optionally, a bloom pushing outward
    const splash = (cx, cy, rad, amount, col, bloom, swirl = 0) => {
      const r2 = rad * rad, R = Math.ceil(rad * 2.2);
      for (let j = Math.max(1, (cy | 0) - R); j <= Math.min(N, (cy | 0) + R); j++) {
        for (let i = Math.max(1, (cx | 0) - R); i <= Math.min(N, (cx | 0) + R); i++) {
          const dx = i - cx, dy = j - cy, q = (dx * dx + dy * dy) / r2;
          if (q > 4.8) continue;
          const k = IX(i, j), g = Math.exp(-q) * amount;
          for (let ch = 0; ch < 3; ch++) s.d[ch][k] = Math.min(7, s.d[ch][k] + col[ch] * g);
          if (bloom) { const l = Math.sqrt(dx * dx + dy * dy) || 1; s.u[k] += ((dx * bloom - dy * swirl) / l) * g; s.v[k] += ((dy * bloom + dx * swirl) / l) * g; }
        }
      }
    };
    const push = (cx, cy, fx, fy, rad) => {
      const r2 = rad * rad, R = Math.ceil(rad * 2);
      for (let j = Math.max(1, (cy | 0) - R); j <= Math.min(N, (cy | 0) + R); j++) {
        for (let i = Math.max(1, (cx | 0) - R); i <= Math.min(N, (cx | 0) + R); i++) {
          const q = ((i - cx) ** 2 + (j - cy) ** 2) / r2; if (q > 4) continue;
          const g = Math.exp(-q); s.u[IX(i, j)] += fx * g; s.v[IX(i, j)] += fy * g;
        }
      }
    };
    sim.current.splash = splash;

    // a little colour to start, so the bowl is never empty
    splash(N * 0.4, N * 0.42, 7, 0.9, absorb("#141413"), 0.06);
    splash(N * 0.6, N * 0.58, 7, 0.9, absorb("#E784B0"), 0.06);

    let raf, prev = performance.now(), t = 0, lastDrip = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.033, (now - prev) / 1000); prev = now; t += dt;
      if (!visible.current || document.hidden) return;
      const P = ptr.current;

      // the water turns slowly on its own, a gentle current round the middle
      const mid = (N + 1) / 2;
      for (let j = 1; j <= N; j += 1) for (let i = 1; i <= N; i += 1) {
        const k = IX(i, j); if (!s.inside[k]) continue;
        const dx = i - mid, dy = j - mid;
        const w = 0.0000022 * (1 + 0.35 * Math.sin(t * 0.4)); s.u[k] += -dy * w; s.v[k] += dx * w;
      }
      // your cursor: stirs when it moves, pours while pressed
      if (P.over && P.moved) {
        // the cursor's speed, in bowls per second, handed to the water a little at a time
        const k = (P.down ? 0.22 : 0.14) / (N * Math.max(dt, 0.008));
        const fx = Math.max(-1.2, Math.min(1.2, (P.x - P.px) * k)), fy = Math.max(-1.2, Math.min(1.2, (P.y - P.py) * k));
        push(P.x, P.y, fx, fy, P.down ? 4 : 6);
        if (P.down) {
          splash(P.x, P.y, 3.2, 0.35, ink.current, 0);
          // pouring: a soft drip every so often
          if (now - lastDrip > 260 + Math.random() * 220) { lastDrip = now; sfx("drop", false, 0.14, 1.05 + Math.random() * 0.3); }
        }
        P.px = P.x; P.py = P.y; P.moved = false;
      } else if (P.down) splash(P.x, P.y, 3, 0.04, ink.current, 0); // held still: it keeps seeping

      const fade = clearing.current > 0 ? 0.94 : 0.9996;
      if (clearing.current > 0) clearing.current -= dt;
      stepSim(s, dt, fade);

      // light through the inks: paper times how much each channel lets through
      const data = img.data;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = IX(i + 1, j + 1), o = (i + j * N) * 4, e = edge[i + j * N];
        data[o] = PAPER[0] * Math.exp(-s.d[0][k] * e);
        data[o + 1] = PAPER[1] * Math.exp(-s.d[1][k] * e);
        data[o + 2] = PAPER[2] * Math.exp(-s.d[2][k] * e);
        data[o + 3] = 255;
      }
      sctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sm, 0, 0, c.width, c.height);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  // the pointer, in simulation cells
  const toSim = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: 1 + ((e.clientX - r.left) / r.width) * N, y: 1 + ((e.clientY - r.top) / r.height) * N };
  };
  const onMove = (e) => {
    const P = ptr.current, q = toSim(e);
    if (!P.over) { P.px = q.x; P.py = q.y; P.over = true; }
    P.x = q.x; P.y = q.y; P.moved = true;
  };
  const onDown = (e) => {
    const P = ptr.current, q = toSim(e);
    canvas.current.setPointerCapture?.(e.pointerId);
    P.x = P.px = q.x; P.y = P.py = q.y; P.down = true; P.over = true;
    // each drop blooms out with a slight, random twist, so no two look the same
    sim.current.splash(q.x, q.y, 5.5, 1.35, ink.current, 0.09, (Math.random() - 0.5) * 0.16);
    sfx("drop", false, 0.35, 0.9 + Math.random() * 0.25);
  };
  const onUp = () => { ptr.current.down = false; };
  const onLeave = () => { ptr.current.over = false; ptr.current.down = false; };

  const shown = open ? wall : wall.slice(0, 7);
  const custom = !PANS.some((x) => x.hex === color);
  return (
    <div className="game-box flex flex-col items-center text-center">
      <div className="relative w-full max-w-[22rem] mx-auto">
        <canvas
          ref={canvas}
          className="ink-bowl"
          onPointerMove={onMove}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={onLeave}
          onPointerLeave={onLeave}
          aria-label="A bowl of water. Press to drop ink, drag to pour, move over it to stir."
        />
        <span className={`ink-flash${flash ? " is-on" : ""}`} aria-hidden />
      </div>

      {/* the paints: a little watercolour tin */}
      {/* the inks, as blots of each colour along the bottom of the bowl */}
      <div className="ink-blots mt-7" role="radiogroup" aria-label="Ink colour">
        {PANS.map((x, k) => (
          <button key={x.hex} type="button" role="radio" aria-checked={color === x.hex} aria-label={x.name} title={x.name}
            onClick={() => pick(x.hex)} className={`ink-blot no-red${color === x.hex ? " is-on" : ""}`} style={{ "--r": `${(k * 47) % 40 - 20}deg` }}>
            <Blot shape={BLOTS[k]} fill={x.hex} />
          </button>
        ))}
        {/* any colour at all: a rainbow blot until you've mixed one; it opens the picker above it */}
        <span className="ink-pick-wrap relative">
          <button type="button" onClick={() => { setMixing((m) => !m); sfx("tap", false, 0.3); }} aria-expanded={mixing} aria-label="Mix any colour" title="Any colour"
            className={`ink-blot ink-any no-red${custom ? " is-on" : ""}`} style={{ "--r": "14deg" }}>
            <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible" aria-hidden>
              <defs><linearGradient id="ink-rainbow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0472f" /><stop offset=".3" stopColor="#e0a526" /><stop offset=".55" stopColor="#1f8a8a" /><stop offset=".8" stopColor="#3b4cc0" /><stop offset="1" stopColor="#E784B0" /></linearGradient></defs>
              <path d={BLOTS[6].d} fill={custom ? color : "url(#ink-rainbow)"} />
              {BLOTS[6].drops.map(([x, y, rr], k) => <circle key={k} cx={x} cy={y} r={rr} fill={custom ? color : "url(#ink-rainbow)"} />)}
            </svg>
          </button>
          {mixing && <Picker value={custom ? color : "#8a4fd0"} onPick={pick} onClose={closeMix} />}
        </span>
      </div>
      <p className="mt-3 text-[0.8rem] text-[var(--muted)]">{custom ? "Your own colour" : PANS.find((x) => x.hex === color).name}</p>

      {shot ? (
        // the picture just taken: keep it, pin it to the wall, or let it go
        <div className="ink-shot mt-6">
          <img src={shot.url} alt="Your ink mix" className="w-20 h-20 rounded-full" />
          <div className="flex flex-col items-start gap-2">
            <p className="text-[0.95rem] text-[var(--ink)]">Nice mix. What should we do with it?</p>
            <div className="flex flex-wrap gap-2">
              {WALL && <button type="button" onClick={pin} disabled={busy} className="res-download no-red">{busy ? "Pinning…" : "Pin to the wall"}</button>}
              <button type="button" onClick={keep} className="res-format no-red">Download</button>
              <button type="button" onClick={discard} className="res-format no-red">Not this one</button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-5 text-[0.85rem] text-[var(--muted)] max-w-[20rem] leading-snug">Press to drop ink, drag to pour, move over the water to stir.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={snap} className="res-download no-red inline-flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
              Take a picture
            </button>
            <button type="button" onClick={() => { clearing.current = 1.2; sfx("swipe", false, 0.25); }} className="res-format no-red">Clear the water</button>
          </div>
        </>
      )}
      {note && <p className="mt-3 text-[0.85rem] text-[var(--ink)]" aria-live="polite">{note}</p>}

      {/* the wall: everyone's mixes, newest first */}
      {WALL && wall.length > 0 && (
        <div className="ink-wall mt-9 w-full max-w-[26rem]">
          <div className="flex items-baseline justify-center gap-3 text-[0.8rem] text-[var(--muted)]">
            <span>The wall · {wall.length} {wall.length === 1 ? "mix" : "mixes"}</span>
            {wall.length > 7 && <button type="button" onClick={() => setOpen((o) => !o)} className="no-red text-[var(--ink)] hover:opacity-60 transition-opacity">{open ? "Show less" : "See all"}</button>}
          </div>
          <ul className={`mt-3 ${open ? "grid grid-cols-5 sm:grid-cols-6 gap-3" : "flex gap-2.5 justify-center"}`}>
            {shown.map((x) => (
              <li key={x.id} className="ink-pin" title={new Date(x.t).toLocaleDateString("en-US", { month: "short", day: "numeric" })}>
                <img src={x.url} alt="A visitor's ink mix" loading="lazy" className="w-full h-full rounded-full object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
