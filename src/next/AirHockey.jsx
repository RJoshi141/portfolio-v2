// Air hockey for the end of the About page, played with the cursor (or a finger): your striker IS
// the pointer, kept to your half of a small white table, against Pip (in Pip's own pink) on the far
// side. First to 5.
//   the table: a white surface with a faint grid of air holes, hairline markings, a soft rim
//   the pieces have weight: soft shadows, a sheen on the strikers, a short trail behind a fast puck,
//   a ring that ripples out on every hit and a burst at the goal mouth when one goes in
//   the score sits huge and faint in each half, like a real table, and bumps when it changes;
//   under the table, five dots each count toward the win
//   leaving the table pauses the game, so scrolling past it never costs a goal; the puck breathes
//   while it waits for you
//   Pip is quick but not perfect: it guards its goal and strikes when the puck is in its half
// Physics are simple and steady: a few substeps a frame, a little friction, strikers that push
// with their own speed, and a speed cap so the puck never tunnels through anything.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { play } from "./sound";
// the games sit a little lower in the mix than the rest of the site
const VOL = 0.45;
const sfx = (name, force, v = 1, rate) => play(name, force, v * VOL, rate);

const H = 1.5; // the table is 1 wide and 1.5 tall
const PR = 0.042, SR = 0.075; // puck and striker radius
const GOAL = 0.36; // goal mouth width
const MAX = 2.4; // puck top speed, tables per second
const DRAG = 0.72; // share of speed the puck keeps each second
const AI_SPEED = 1.05;
const TO = 5;
const INK = "#141413", PINK = "#E784B0", LINE = "#e6e5e1", FAINT = "#f2f1ed";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fresh = (toward = 0) => ({
  puck: { x: 0.5, y: toward === 0 ? H / 2 : toward > 0 ? H * 0.68 : H * 0.32, vx: 0, vy: 0 },
  me: { x: 0.5, y: H * 0.85, vx: 0, vy: 0 },
  pip: { x: 0.5, y: H * 0.15, vx: 0, vy: 0 },
});

const Dots = ({ n, color, label }) => (
  <span className="flex items-center gap-1.5" aria-label={`${label} ${n}`}>
    {Array.from({ length: TO }, (_, i) => (
      <i key={i} className="hockey-dot" style={i < n ? { background: color, boxShadow: "none" } : undefined} />
    ))}
  </span>
);

export default function AirHockey() {
  const canvas = useRef(null);
  const st = useRef(fresh());
  const aim = useRef(null); // where the pointer is, in table units
  const live = useRef(false); // the pointer is on the table
  const lastHit = useRef(0);
  const fx = useRef({ rings: [], trail: [], bump: { me: 0, pip: 0 }, flash: null });
  const score = useRef({ me: 0, pip: 0 });
  const [view, setView] = useState({ me: 0, pip: 0 });
  const [msg, setMsg] = useState("Move onto the table to play.");
  const [over, setOver] = useState(false);
  const overRef = useRef(false);
  const size = useRef({ w: 300, dpr: 1 });

  const restart = useCallback(() => {
    st.current = fresh();
    score.current = { me: 0, pip: 0 };
    fx.current = { rings: [], trail: [], bump: { me: 0, pip: 0 }, flash: null };
    setView({ me: 0, pip: 0 });
    overRef.current = false; setOver(false);
    setMsg("Move onto the table to play.");
  }, []);

  // the canvas follows its box, drawn sharp on retina screens
  useLayoutEffect(() => {
    const c = canvas.current;
    const fit = () => {
      const w = c.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(w * dpr); c.height = Math.round(w * H * dpr);
      size.current = { w, dpr };
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current, ctx = c.getContext("2d");
    let raf, prev = performance.now(), clock = 0;
    const ring = (x, y, color, big = false) => fx.current.rings.push({ x, y, color, t: 0, life: big ? 0.7 : 0.4, from: big ? 0.05 : SR * 0.9, to: big ? 0.32 : SR * 1.9 });

    const hit = (s, p, vol, color) => {
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), min = SR + PR;
      if (d >= min || d === 0) return;
      const nx = dx / d, ny = dy / d;
      p.x = s.x + nx * min; p.y = s.y + ny * min; // out of the striker
      const rel = (p.vx - s.vx) * nx + (p.vy - s.vy) * ny;
      if (rel < 0) { p.vx -= 1.9 * rel * nx; p.vy -= 1.9 * rel * ny; }
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > MAX) { p.vx *= MAX / sp; p.vy *= MAX / sp; }
      const now = performance.now();
      if (now - lastHit.current > 120) {
        // harder hits sound louder
        lastHit.current = now; sfx("smack", false, vol * (0.45 + 0.55 * Math.min(1, Math.hypot(p.vx, p.vy) / MAX)), 0.95 + Math.random() * 0.1);
        ring(s.x + nx * SR, s.y + ny * SR, color);
      }
    };

    const goal = (mine) => {
      const s = score.current, f = fx.current;
      if (mine) s.me++; else s.pip++;
      setView({ ...s });
      sfx("smack", false, 0.4, 0.8); // a goal: the same smack, deeper
      const x = clamp(st.current.puck.x, 0.5 - GOAL / 2, 0.5 + GOAL / 2);
      ring(x, mine ? 0 : H, mine ? INK : PINK, true);
      f.bump[mine ? "me" : "pip"] = 1;
      f.flash = { half: mine ? "top" : "bottom", t: 0, color: mine ? "20,20,19" : "231,132,176" };
      f.trail = [];
      if (s.me >= TO || s.pip >= TO) {
        overRef.current = true; setOver(true);
        setMsg(s.me > s.pip ? `You win, ${s.me} to ${s.pip}. Nicely played.` : `Pip wins, ${s.pip} to ${s.me}. One more?`);
        st.current = fresh();
        return;
      }
      setMsg(mine ? "Goal! Pip serves." : "Pip scores. Your serve.");
      const keep = { me: st.current.me, pip: st.current.pip };
      st.current = { ...fresh(mine ? -1 : 1), ...keep }; // the side that let it in gets the puck
    };

    const step = (dt) => {
      const { puck: p, me, pip } = st.current;

      // you: the striker goes where the pointer is, within your half
      const ox = me.x, oy = me.y;
      if (aim.current) {
        me.x = clamp(aim.current.x, SR, 1 - SR);
        me.y = clamp(aim.current.y, H / 2 + SR, H - SR);
      }
      me.vx = clamp((me.x - ox) / dt, -5, 5); me.vy = clamp((me.y - oy) / dt, -5, 5);

      // Pip: strike from behind when the puck is on its side, otherwise guard the goal
      let tx, ty;
      if (p.y < H / 2 + 0.02) {
        if (pip.y < p.y - 0.01) { tx = p.x; ty = p.y; }
        else { tx = p.x + (p.x < 0.5 ? SR * 2 : -SR * 2); ty = p.y - SR * 2; }
      } else { tx = 0.5 + (p.x - 0.5) * 0.55; ty = H * 0.14; }
      const dx = tx - pip.x, dy = ty - pip.y, d = Math.hypot(dx, dy), go = Math.min(d, AI_SPEED * dt);
      const px = pip.x, py = pip.y;
      if (d > 0) { pip.x += (dx / d) * go; pip.y += (dy / d) * go; }
      pip.x = clamp(pip.x, SR, 1 - SR); pip.y = clamp(pip.y, SR, H / 2 - SR);
      pip.vx = (pip.x - px) / dt; pip.vy = (pip.y - py) / dt;

      // the puck
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = Math.pow(DRAG, dt); p.vx *= k; p.vy *= k;
      if (p.x < PR) { p.x = PR; p.vx = Math.abs(p.vx) * 0.9; }
      if (p.x > 1 - PR) { p.x = 1 - PR; p.vx = -Math.abs(p.vx) * 0.9; }
      const inMouth = Math.abs(p.x - 0.5) < GOAL / 2 - PR * 0.3;
      if (p.y < PR && !inMouth) { p.y = PR; p.vy = Math.abs(p.vy) * 0.9; }
      if (p.y > H - PR && !inMouth) { p.y = H - PR; p.vy = -Math.abs(p.vy) * 0.9; }
      hit(me, p, 0.35, INK); hit(pip, p, 0.25, PINK);
      p.x = clamp(p.x, PR, 1 - PR);
      if (p.y < -PR) return goal(true);
      if (p.y > H + PR) return goal(false);
    };

    // the effects age with real time, paused or not, so nothing hangs mid-air
    const age = (dt) => {
      const f = fx.current, p = st.current.puck;
      f.rings.forEach((r) => (r.t += dt));
      f.rings = f.rings.filter((r) => r.t < r.life);
      f.bump.me = Math.max(0, f.bump.me - dt * 2.2); f.bump.pip = Math.max(0, f.bump.pip - dt * 2.2);
      if (f.flash) { f.flash.t += dt; if (f.flash.t > 0.6) f.flash = null; }
      const fast = Math.hypot(p.vx, p.vy) > 0.5;
      f.trail.push({ x: p.x, y: p.y, on: fast });
      if (f.trail.length > 9) f.trail.shift();
    };

    const draw = () => {
      const { w, dpr } = size.current, u = w * dpr;
      const { puck: p, me, pip } = st.current, f = fx.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.scale(u, u);
      const lw = 1.5 / w;

      // surface, with a faint grid of air holes
      ctx.save();
      ctx.beginPath(); ctx.roundRect(0, 0, 1, H, 0.06); ctx.clip();
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 1, H);
      ctx.fillStyle = "rgba(20,20,19,.07)";
      for (let y = 0.05; y < H; y += 0.05) for (let x = 0.05; x < 1; x += 0.05) { ctx.beginPath(); ctx.arc(x, y, 0.0045, 0, Math.PI * 2); ctx.fill(); }

      // a soft wash over the half that was just scored on
      if (f.flash) {
        const a = 0.09 * (1 - f.flash.t / 0.6);
        ctx.fillStyle = `rgba(${f.flash.color},${a})`;
        ctx.fillRect(0, f.flash.half === "top" ? 0 : H / 2, 1, H / 2);
      }

      // the score, huge and faint in each half, swelling a little when it changes
      ctx.fillStyle = FAINT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const num = (n, y, b) => {
        ctx.save(); ctx.translate(0.5, y); const s = 1 + 0.18 * Math.sin(b * Math.PI); ctx.scale(s, s);
        ctx.fillStyle = b > 0 ? `rgba(20,20,19,${0.05 + 0.08 * b})` : FAINT;
        ctx.font = "600 0.32px Inter, system-ui, sans-serif"; ctx.fillText(String(n), 0, 0.01); ctx.restore();
      };
      num(score.current.pip, H * 0.27, f.bump.pip);
      num(score.current.me, H * 0.73, f.bump.me);

      // markings
      ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.2;
      ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(1, H / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0.5, H / 2, 0.13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = LINE; ctx.beginPath(); ctx.arc(0.5, H / 2, 0.012, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0.5, 0, 0.21, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(0.5, H, 0.21, Math.PI, Math.PI * 2); ctx.stroke();

      // ripples from hits and goals
      f.rings.forEach((r) => {
        const k = r.t / r.life, e = 1 - Math.pow(1 - k, 3);
        ctx.strokeStyle = r.color; ctx.globalAlpha = 0.45 * (1 - k); ctx.lineWidth = lw * (r.to > 0.2 ? 2 : 1.4);
        ctx.beginPath(); ctx.arc(r.x, r.y, r.from + (r.to - r.from) * e, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // the trail behind a fast puck
      f.trail.forEach((t, i) => {
        if (!t.on) return;
        ctx.fillStyle = `rgba(20,20,19,${0.1 * (i / f.trail.length)})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, PR * (0.55 + 0.45 * (i / f.trail.length)), 0, Math.PI * 2); ctx.fill();
      });

      // a piece with weight: a soft shadow, a body, a sheen
      const shadow = (on) => {
        ctx.shadowColor = on ? "rgba(20,20,19,.28)" : "transparent";
        ctx.shadowBlur = on ? 9 * dpr : 0; ctx.shadowOffsetY = on ? 3 * dpr : 0;
      };
      const striker = (s, dark, light) => {
        shadow(true);
        const g = ctx.createRadialGradient(s.x - SR * 0.35, s.y - SR * 0.4, SR * 0.1, s.x, s.y, SR);
        g.addColorStop(0, light); g.addColorStop(1, dark);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, SR, 0, Math.PI * 2); ctx.fill();
        shadow(false);
        // the knob
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(s.x, s.y, SR * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(s.x, s.y, SR * 0.5, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.arc(s.x - SR * 0.15, s.y - SR * 0.18, SR * 0.2, 0, Math.PI * 2); ctx.fill();
      };
      striker(pip, "#d96a9c", "#f6b9d4");
      striker(me, INK, "#4a4a46");

      // the puck, breathing while it waits for you
      const waiting = !live.current && !overRef.current && Math.hypot(p.vx, p.vy) < 0.01;
      if (waiting) {
        const k = (Math.sin(clock * 3) + 1) / 2;
        ctx.strokeStyle = `rgba(20,20,19,${0.08 + 0.12 * k})`; ctx.lineWidth = lw * 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, PR * (1.5 + 0.4 * k), 0, Math.PI * 2); ctx.stroke();
      }
      shadow(true);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.x, p.y, PR, 0, Math.PI * 2); ctx.fill();
      shadow(false);
      ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(p.x, p.y, PR * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // the rim
      ctx.strokeStyle = "#e9e8e4"; ctx.lineWidth = 0.014;
      ctx.beginPath(); ctx.roundRect(0.007, 0.007, 1 - 0.014, H - 0.014, 0.055); ctx.stroke();
      // goal mouths, dark slots cut into the rim
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.roundRect(0.5 - GOAL / 2, 0, GOAL, 0.02, 0.01); ctx.fill();
      ctx.beginPath(); ctx.roundRect(0.5 - GOAL / 2, H - 0.02, GOAL, 0.02, 0.01); ctx.fill();
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now; clock += dt;
      if (live.current && !overRef.current && !document.hidden) {
        const n = 4; for (let i = 0; i < n; i++) step(dt / n);
      }
      age(dt);
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // the pointer, in table units
  const toTable = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.width };
  };
  const onMove = (e) => {
    aim.current = toTable(e);
    if (!live.current) {
      live.current = true;
      // land the striker under the pointer, so entering doesn't fling it across the table
      const me = st.current.me; me.x = clamp(aim.current.x, SR, 1 - SR); me.y = clamp(aim.current.y, H / 2 + SR, H - SR);
      if (!overRef.current) setMsg("First to 5. Keep the puck out of your goal.");
    }
  };
  const onLeave = () => {
    live.current = false; aim.current = null;
    if (!overRef.current) setMsg("Paused. Move back onto the table to keep playing.");
  };

  return (
    <div className="game-box flex flex-col items-center text-center">
      <canvas
        ref={canvas}
        className="hockey-table"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={onLeave}
        onPointerCancel={onLeave}
        aria-label="Air hockey table. Move the pointer over it to move your striker."
      />
      <div className="mt-6 w-full max-w-[18rem]">
        <div className="flex items-center justify-between text-[0.8rem] text-[var(--muted)]">
          <span className="flex items-center gap-2.5">You <Dots n={view.me} color="var(--ink)" label="You" /></span>
          <span className="flex items-center gap-2.5"><Dots n={view.pip} color={PINK} label="Pip" /> Pip</span>
        </div>
        <p className="mt-4 text-[1rem] leading-snug text-[var(--ink)] min-h-[2.6em]" aria-live="polite">{msg}</p>
        <div className="mt-3 flex justify-center">
          {over
            ? <button type="button" onClick={restart} className="res-download no-red">Play again</button>
            : <button type="button" onClick={restart} className="res-format no-red">Reset</button>}
        </div>
      </div>
    </div>
  );
}
