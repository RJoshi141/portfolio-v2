// The 3D bot: a small glass head with a dark visor, two eyes, side antennas and a hover ring,
// after the "bot" glass icon. It floats along the bottom edge of the page, leans into its turns,
// looks at the cursor, blinks, and parks under the chat when it's open. When the page goes quiet it
// yawns and dozes off (eyes shut, sinking a little, slow breathing, Zzz), and it twirls when clicked.
// Every so often, when it's resting between strolls, it breaks into a little dance (or on request).
// Now and then, when it's resting and nobody's reaching for it, it does a little idle quirk with a
// prop floating in front of it: a big stretch, sunbathing on its side in sunglasses, reading a book
// (pages turning), or coding on a tiny laptop. Reach for it and it puts the prop away.
// Scroll too fast and it gets dizzy (wobbly head, eyes going round, stars), then shakes it off.
// Late at night (the visitor's time) it strolls slower and dozes off sooner.
// It never floats under the nav dock while the dock is showing: to get past it, it pops out on one
// side and back in on the other. When the dock slides away on scroll, the whole edge is its again.
// Everything it reads or writes per frame lives on the shared `bot` object (see Bot.jsx), so React
// never re-renders while it moves.
import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const STRIP = 92; // canvas height in px
const S = 19; // px per model unit: the whole bot is ~42px tall, so it slips under the dock
const GROUND = 12; // px from the bottom of the page to the hover ring
const SPEED = 46; // px per second at full stroll
const NAP_AFTER = 18; // seconds of quiet before it gets sleepy (half that late at night)
const EYE_X = 0.27, EYE_Y = 0.02; // where the eyes sit on the visor
const TWIRL = 0.9; // seconds for one spin
const DANCE = 3.6; // seconds of dancing
const BPM = 1.8; // bounces per second
const nextDance = (t) => t + 90 + Math.random() * 90; // every couple of minutes at most, never on a timer you can predict
const QUIRKS = { stretch: 16, sun: 16, read: 16, code: 16 }; // each idle quirk and how long it lasts, in seconds
const nextQuirk = (t) => t + 14 + Math.random() * 16;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// glass with a white-to-pink fade baked into the vertices, like the nav icons' back shapes
const fade = (geo, top, bottom) => {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const pos = geo.attributes.position, c = new THREE.Color(), a = new THREE.Color(top), b = new THREE.Color(bottom);
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - min.y) / (max.y - min.y);
    c.copy(b).lerp(a, Math.pow(t, 0.85)).toArray(cols, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return geo;
};

const useParts = () => useMemo(() => {
  const glass = (opacity = 0.94) => new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: 0.35, iridescenceIOR: 1.25, sheen: 0.5, sheenColor: new THREE.Color("#ffffff"),
    transparent: true, opacity, envMapIntensity: 1.25,
  });
  return {
    head: fade(new RoundedBoxGeometry(1.7, 1.15, 1.1, 5, 0.48), "#FFF2F8", "#E784B0"),
    visor: new RoundedBoxGeometry(1.32, 0.8, 0.3, 5, 0.3),
    body: fade(new RoundedBoxGeometry(0.95, 0.55, 0.78, 4, 0.25), "#FBD2E4", "#D9679B"),
    glass: glass(), bodyGlass: glass(0.9),
    visorMat: new THREE.MeshPhysicalMaterial({ color: "#3a1230", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
    eyeMat: new THREE.MeshBasicMaterial({ color: "#FFE6F2", toneMapped: false }),
    blushMat: new THREE.MeshBasicMaterial({ color: "#FF8FBD", transparent: true, opacity: 0.55, toneMapped: false }),
    rodMat: new THREE.MeshPhysicalMaterial({ color: "#C65989", roughness: 0.25, clearcoat: 1 }),
    tipMat: new THREE.MeshPhysicalMaterial({ color: "#F7A8CB", emissive: "#E2579A", emissiveIntensity: 0.35, roughness: 0.15, clearcoat: 1 }),
    ringMat: new THREE.MeshBasicMaterial({ color: "#FFB3D3", transparent: true, opacity: 0.85, toneMapped: false }),
  };
}, []);

// a cat-eye lens outline, flat-ish top sweeping up into a wing at the outer corner (d = -1 left, 1 right)
const catEye = (d, k, depth) => {
  const P = [[-0.2, 0.08], [0.12, 0.11], [0.26, 0.15], [0.3, 0.22], [0.27, 0.04], [0.2, -0.07], [0.1, -0.16], [-0.04, -0.17], [-0.16, -0.13], [-0.22, -0.03]]
    .map(([x, y]) => [x * d * k, y * k]);
  const sh = new THREE.Shape();
  sh.moveTo(...P[0]); sh.lineTo(...P[1]);
  sh.quadraticCurveTo(...P[2], ...P[3]); sh.quadraticCurveTo(...P[4], ...P[5]);
  sh.quadraticCurveTo(...P[6], ...P[7]); sh.quadraticCurveTo(...P[8], ...P[9]);
  sh.quadraticCurveTo(-0.23 * d * k, 0.05 * k, ...P[0]);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
};

// the idle quirks' props: sunglasses, an open book, a tiny laptop
const useProps = () => useMemo(() => {
  const ink = new THREE.MeshPhysicalMaterial({ color: "#141413", roughness: 0.3, clearcoat: 1 });
  return {
    rimL: catEye(-1, 1, 0.05), rimR: catEye(1, 1, 0.05),
    lensL: catEye(-1, 0.82, 0.03), lensR: catEye(1, 0.82, 0.03),
    frame: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 1 }),
    tint: new THREE.MeshPhysicalMaterial({ color: "#E0307F", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.9 }),
    glint: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 }),
    shades: new THREE.MeshPhysicalMaterial({ color: "#0b0b0b", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }),
    cover: ink,
    paper: new THREE.MeshStandardMaterial({ color: "#fbfaf6", roughness: 0.9 }),
    line: new THREE.MeshBasicMaterial({ color: "#b9b6ae" }),
    metal: new THREE.MeshPhysicalMaterial({ color: "#d4d4d8", roughness: 0.35, metalness: 0.6, clearcoat: 1 }),
    keys: new THREE.MeshStandardMaterial({ color: "#3a3a3c", roughness: 0.6 }),
    logo: new THREE.MeshBasicMaterial({ color: "#E784B0", toneMapped: false }),
  };
}, []);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = THREE.MathUtils.damp;

function Bot({ bot }) {
  const P = useParts();
  const Q = useProps();
  const shades = useRef(), book = useRef(), page = useRef(), laptop = useRef();
  const root = useRef(), lean = useRef(), spin = useRef(), head = useRef(), eyes = useRef(), eyeL = useRef(), eyeR = useRef(), ring = useRef(), blushL = useRef(), blushR = useRef();
  const { size } = useThree();
  const m = useRef({ yaw: 0, pitch: 0, roll: 0, ex: 0, ey: 0, blinkAt: 2, blink: 0, pause: 1.5, hop: 0, squash: 1, mode: "awake", modeT: 0, sink: 0, phase: 0, spin: -1, wide: 0, shake: 0, wasDizzy: false, warp: -1, warpTo: 0, warped: false, dance: -1, danceAt: 60 + Math.random() * 40, quirk: null, qT: 0, qDur: 0, qHop: false, quirkAt: 10 + Math.random() * 8, lastQuirk: "" });

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = state.clock.elapsedTime, k = m.current;
    const W = size.width, half = W / 2, edge = Math.min(70, W * 0.12);
    const lo = -half + edge, hi = half - edge;
    if (bot.x == null) bot.x = W < 640 ? hi : hi - 40; // start near the right edge

    // ---- sleep: awake -> yawn -> asleep -> (any activity) -> waking -> awake
    const idle = (performance.now() - bot.lastActive) / 1000;
    k.modeT += dt;
    const set = (mode) => { k.mode = mode; k.modeT = 0; };
    if (k.mode === "awake" && idle > (bot.night ? NAP_AFTER / 2 : NAP_AFTER) && !bot.open && !bot.thinking && !bot.hover && k.spin < 0 && k.dance < 0 && !k.quirk) set("yawn");
    else if (k.mode === "yawn") { if (idle < 0.3) set("awake"); else if (k.modeT > 1.9) set("asleep"); }
    else if (k.mode === "asleep" && idle < 0.3) { set("waking"); k.hop = 1; k.wide = 1; bot.wokeAt = performance.now(); }
    else if (k.mode === "waking" && k.modeT > 1) set("awake");
    bot.mode = k.mode;
    const sleepy = k.mode === "yawn" || k.mode === "asleep", asleep = k.mode === "asleep";

    // ---- twirl when clicked: one full spin with a hop
    if (bot.twirl) { bot.twirl = false; k.spin = 0; k.hop = 1; }
    if (k.spin >= 0) { k.spin += dt / TWIRL; if (k.spin >= 1) k.spin = -1; }
    spin.current.rotation.y = k.spin >= 0 ? ease(k.spin) * Math.PI * 2 : 0;

    // ---- dance: on request, or now and then while it's resting between strolls
    const resting = Math.abs((bot.target ?? bot.x) - bot.x) < 2 && Math.abs(bot.vx || 0) < 4;
    const free = k.mode === "awake" && !bot.thinking && !bot.hover && k.spin < 0 && !bot.reduced;
    if (bot.dance) { bot.dance = false; if (k.mode === "awake" && !bot.reduced) k.dance = 0; }
    else if (k.dance < 0 && free && resting && !bot.open && !k.quirk && t > k.danceAt) k.dance = 0;
    let dz = 0, dHop = 0, dYaw = 0, dRoll = 0, dX = 0, dSq = 0, env = 0;
    if (k.dance >= 0) {
      k.dance += dt;
      if (k.mode !== "awake") k.dance = DANCE; // stop if it gets sleepy
      if (k.dance >= DANCE) {
        k.dance = -1; k.danceAt = nextDance(t);
        if (Math.random() < 0.6) bot.twirl = true; // a little finishing spin, sometimes
      } else {
        const d = k.dance, b = d * Math.PI * BPM;
        env = Math.min(1, d / 0.35, (DANCE - d) / 0.35); // ease in and out of the groove
        dHop = Math.abs(Math.sin(b)) * 5.5 * env; // a bounce on every beat
        dz = Math.sin(b / 2) * 0.26 * env; // sway side to side every two beats
        dX = Math.sin(b / 2) * 5 * env; // a little shimmy
        dYaw = Math.sin(b / 2 + 0.6) * 0.4 * env;
        dRoll = Math.sin(b) * 0.12 * env;
        dSq = (Math.abs(Math.sin(b)) - 0.5) * 0.08 * env; // stretch at the top, squash on landing
      }
    }
    const dancing = k.dance >= 0;

    // ---- dizzy: set from Bot.jsx when the page is flung; ends with a quick shake of the head
    const dizzy = performance.now() < (bot.dizzyUntil || 0) && k.mode === "awake";
    if (dizzy && k.dance >= 0) k.dance = DANCE; // no dancing while the room spins
    if (k.wasDizzy && !dizzy) k.shake = 1;
    k.wasDizzy = dizzy;
    k.shake = Math.max(0, k.shake - dt * 2.2);

    // ---- idle quirks: when it's resting and left alone, now and then it does a little something
    const nearP = bot.pointer.active && Math.abs(bot.pointer.x - bot.x) < 170 && bot.pointer.y < 260;
    const calm = k.mode === "awake" && !bot.open && !bot.thinking && !bot.hover && !dancing && !dizzy && k.spin < 0 && k.warp < 0 && !bot.reduced;
    const forced = bot.quirkNow; // set from the console (window.__pip.quirkNow = "sun") to try one
    if (forced) bot.quirkNow = null;
    if (!k.quirk && ((calm && !nearP && resting && t > k.quirkAt) || QUIRKS[forced])) {
      const kinds = Object.keys(QUIRKS).filter((n) => n !== k.lastQuirk);
      k.quirk = QUIRKS[forced] ? forced : kinds[Math.floor(Math.random() * kinds.length)];
      k.qT = 0; k.qDur = QUIRKS[k.quirk]; k.qHop = false;
    }
    let q = null; // the quirk in progress: { kind, t (s in), u (0..1 through), e (0..1 eased in/out) }
    if (k.quirk) {
      k.qT += dt;
      if (!calm || nearP) k.qT = Math.max(k.qT, k.qDur - 0.45); // reached for: put it away
      if (k.qT >= k.qDur) { k.lastQuirk = k.quirk; k.quirk = null; k.quirkAt = nextQuirk(t); }
      else q = { kind: k.quirk, t: k.qT, u: k.qT / k.qDur, e: ease(Math.min(1, k.qT / 0.45, (k.qDur - k.qT) / 0.45)) };
    }
    const qk = q?.kind;
    // the stretch: three slow, lazy stretches up on its toes, then a little hop at the end
    const sT = qk === "stretch" ? q.t - 0.6 : -1, rep = 5;
    const reach = sT >= 0 && sT < rep * 3 - 0.6 ? Math.sin(Math.PI * clamp((sT % rep) / (rep - 1), 0, 1)) : 0;
    if (qk === "stretch" && q.t > k.qDur - 1.1 && !k.qHop) { k.qHop = true; k.hop = 1; }
    if (qk === "code" && q.u > 0.78 && !k.qHop) { k.qHop = true; k.hop = 1; } // it compiled
    const lie = qk === "sun" ? q.e : 0; // lying down on its side to sunbathe

    // ---- where to go
    const near = bot.pointer.active && Math.abs(bot.pointer.x - bot.x) < 170 && bot.pointer.y < 260;
    // small screens: the dock fills the bottom middle, so the bot keeps to its corner
    if (bot.reduced || W < 640) bot.target = hi;
    else if (bot.open) bot.target = clamp(bot.openX - half, lo, hi);
    else if (bot.hover || near || sleepy || dancing || dizzy || q || k.mode === "waking") bot.target = bot.x; // stop: to look at you, nap, dance, steady itself or do its thing
    else if (Math.abs(bot.target - bot.x) < 2) {
      k.pause -= dt;
      if (k.pause <= 0) {
        let next;
        do next = lo + Math.random() * (hi - lo); while (Math.abs(next - bot.x) < 140 && hi - lo > 300);
        bot.target = next; k.pause = 1.5 + Math.random() * 3.5;
      }
    }
    bot.target = clamp(bot.target ?? bot.x, lo, hi);

    // ---- the dock: while it's on screen, the strip under it (plus a little room) is off limits
    let zone = null;
    const dock = bot.dockEl?.isConnected ? bot.dockEl : (bot.dockEl = document.querySelector('nav[aria-label="Site"] ul'));
    if (dock) {
      const r = dock.getBoundingClientRect();
      if (r.width && r.top < window.innerHeight - 4) zone = [r.left - half - 30, r.right - half + 30];
    }
    // never aim for a spot under it: stop at the edge on this side instead
    if (zone && bot.target > zone[0] && bot.target < zone[1]) bot.target = bot.x <= zone[0] ? zone[0] : bot.x >= zone[1] ? zone[1] : bot.target;

    const pace = SPEED * (bot.open ? 3 : bot.night ? 0.7 : 1);
    const want = clamp((bot.target - bot.x) * 1.6, -pace, pace);
    bot.vx = damp(bot.vx || 0, want, 3, dt);
    const prevX = bot.x;
    if (k.warp < 0) bot.x += bot.vx * dt;

    // reaching the dock: shrink away here, pop back on the far side. Caught under it (the dock just
    // slid back in): pop out at the nearer edge.
    const warp = (to) => { k.warp = 0; k.warpTo = to; k.warped = false; };
    if (zone && k.warp < 0) {
      if (prevX <= zone[0] && bot.x > zone[0]) { bot.x = zone[0]; warp(zone[1]); }
      else if (prevX >= zone[1] && bot.x < zone[1]) { bot.x = zone[1]; warp(zone[0]); }
      else if (bot.x > zone[0] && bot.x < zone[1]) warp(bot.x - zone[0] < zone[1] - bot.x ? zone[0] : zone[1]);
    }
    let pop = 1;
    if (k.warp >= 0) {
      k.warp += dt / 0.5;
      if (k.warp < 0.4) pop = 1 - ease(k.warp / 0.4); // shrink to nothing
      else {
        if (!k.warped) { bot.x = clamp(k.warpTo, lo, hi); k.warped = true; k.hop = 1; }
        const u = Math.min(1, (k.warp - 0.4) / 0.6);
        pop = Math.min(1.12, ease(u) + Math.sin(u * Math.PI) * 0.12); // grow back with a tiny overshoot
      }
      if (k.warp >= 1) { k.warp = -1; pop = 1; }
    }

    // ---- body: float, lean into the glide, a hop when poked
    k.hop = Math.max(0, k.hop - dt * 3.2);
    if (bot.poke) { k.hop = 1; bot.poke = false; }
    const hop = Math.sin(k.hop * Math.PI) * 10;
    k.phase += dt * (asleep ? 1.1 : 2.3); // slower, deeper floating while asleep
    const bob = bot.reduced ? 0 : Math.sin(k.phase) * (asleep ? 1.6 : 2.6);
    k.sink = damp(k.sink, asleep ? 1 : 0, 2.2, dt);
    const typing = qk === "code" ? Math.abs(Math.sin(q.t * 18)) * 0.7 * q.e : 0; // tap tap tap
    const y = -size.height / 2 + GROUND + 0.27 * S + bob + hop + dHop - k.sink * 5 + reach * 4 + lie * 9 + typing;
    root.current.position.set(bot.x + dX, y, 0);
    root.current.scale.setScalar(Math.max(0.001, pop));
    lean.current.rotation.z = dancing ? dz : dizzy ? Math.sin(t * 7) * 0.16 : lie ? lie * 1.5 : damp(lean.current.rotation.z, clamp(-bot.vx * 0.006, -0.28, 0.28), 6, dt);
    k.squash = dancing ? 1 + dSq : damp(k.squash, bot.hover ? 1.06 : 1, 10, dt);
    const breathe = asleep || lie ? 1 + Math.sin(k.phase) * 0.025 : 1;
    lean.current.scale.set((2 - k.squash) * (1 - reach * 0.1), k.squash * breathe * (1 + reach * 0.2), 1).multiplyScalar(S);

    // ---- head: look at the cursor, else where it's going; up at the chat when it's open
    let yaw, pitch, roll = 0;
    if (asleep) { yaw = 0; pitch = 0.24; roll = 0.2; } // chin down, head on one side
    else if (k.mode === "yawn") { yaw = 0; pitch = -0.28 * Math.sin(Math.min(1, k.modeT / 1.4) * Math.PI); roll = 0.1 * Math.min(1, k.modeT); }
    else if (dizzy) { yaw = Math.sin(t * 9) * 0.3; pitch = 0.05; roll = Math.cos(t * 9) * 0.22; } // head going round
    else if (dancing) { yaw = dYaw; pitch = -0.08; roll = dRoll; } // head bopping along
    else if (qk === "stretch") { yaw = 0; pitch = -0.42 * reach; } // head back, mid-stretch
    else if (qk === "sun") { yaw = 0; pitch = -0.1; roll = 0.06; } // face up to the sun
    else if (qk === "read") { yaw = Math.sin(q.t * 0.7) * 0.08; pitch = 0.34 * q.e; } // nose in the book
    else if (qk === "code") { yaw = 0; pitch = 0.28 * q.e; } // eyes on the screen
    else if (bot.open) { yaw = 0.18; pitch = -0.3; }
    else if (bot.pointer.active) {
      yaw = clamp((bot.pointer.x - bot.x) / 320, -1, 1) * 0.75;
      pitch = -clamp((bot.pointer.y - 40) / 420, -0.3, 1) * 0.42;
    } else { yaw = clamp(bot.vx / SPEED, -1, 1) * 0.55; pitch = 0; }
    const rate = sleepy ? 2.2 : 7; // drifting off is slow, waking up is quick
    k.yaw = damp(k.yaw, yaw, rate, dt); k.pitch = damp(k.pitch, pitch, rate, dt); k.roll = damp(k.roll, roll - yaw * 0.12, rate, dt);
    const shake = Math.sin(t * 38) * 0.22 * k.shake; // "brr", shaking it off
    head.current.rotation.set(k.pitch, k.yaw + shake, k.roll);

    // ---- eyes: slide toward the look, wiggle while thinking, squint when happy, blink
    let ex = bot.thinking ? Math.sin(t * 9) * 0.1 : k.yaw * 0.16;
    let ey = bot.thinking ? 0.02 : -k.pitch * 0.14;
    if (qk === "read") { ex = Math.sin(q.t * 2.4) * 0.1; ey = -0.06; } // reading along the lines
    if (qk === "code") { ex = Math.sin(q.t * 6) * 0.04; ey = -0.05; } // quick little glances
    k.ex = damp(k.ex, ex, 12, dt); k.ey = damp(k.ey, ey, 12, dt);
    eyes.current.position.set(k.ex, k.ey, 0);
    // dizzy eyes go round in little circles, opposite ways
    const a = t * 12, r = dizzy ? 0.065 : 0;
    eyeL.current.position.x = damp(eyeL.current.position.x, -EYE_X + Math.cos(a) * r, 14, dt);
    eyeL.current.position.y = damp(eyeL.current.position.y, EYE_Y + Math.sin(a) * r, 14, dt);
    eyeR.current.position.x = damp(eyeR.current.position.x, EYE_X + Math.cos(-a + 1) * r, 14, dt);
    eyeR.current.position.y = damp(eyeR.current.position.y, EYE_Y + Math.sin(-a + 1) * r, 14, dt);
    if (t > k.blinkAt && !sleepy) { k.blink = 1; k.blinkAt = t + 2.2 + Math.random() * 3.5; }
    k.blink = Math.max(0, k.blink - dt * 7);
    k.wide = Math.max(0, k.wide - dt * 1.6); // eyes pop wide when it's startled awake
    const happy = (bot.open && !bot.thinking) || bot.hover || dancing;
    const open = 1 - Math.sin(k.blink * Math.PI) * 0.9;
    let sy = (happy ? 0.5 : 1) * open + k.wide * 0.4, sx = 1;
    if (k.mode === "yawn") { const y2 = Math.sin(Math.min(1, k.modeT / 1.4) * Math.PI); sy = 1 - 0.75 * y2; sx = 1 + 0.15 * y2; }
    if (asleep) { sy = 0.12; sx = 1.15; } // shut, like two little lines
    if (dizzy) { sy = 0.8; sx = 0.85; }
    if (qk === "stretch") { sy = Math.min(sy, 1 - 0.85 * reach); sx = 1 + 0.15 * reach; } // eyes squeezed shut, mid-stretch
    if (qk === "sun") sy = Math.min(sy, 1 - q.e); // eyes shut behind the shades, so nothing peeks out
    eyeL.current.scale.y = damp(eyeL.current.scale.y, sy, asleep ? 4 : 18, dt);
    eyeL.current.scale.x = damp(eyeL.current.scale.x, sx, 8, dt);
    eyeR.current.scale.copy(eyeL.current.scale);

    // cheeks glow when it's complimented
    const blush = performance.now() < bot.blushUntil;
    P.blushMat.opacity = damp(P.blushMat.opacity, blush ? 0.95 : asleep ? 0.35 : 0.55, 5, dt);
    const bs = damp(blushL.current.scale.x, blush ? 1.6 : 1, 6, dt);
    blushL.current.scale.setScalar(bs); blushR.current.scale.setScalar(bs);

    ring.current.material.opacity = damp(ring.current.material.opacity, asleep ? 0.22 : (0.55 + Math.sin(t * 2.3 + 1) * 0.25) * (1 - lie), 4, dt);

    // ---- the props: each pops in and out with its quirk; the book's page turns every couple of seconds
    const pop3 = (el, on) => el.current.scale.setScalar(Math.max(0.0001, on));
    pop3(shades, qk === "sun" ? q.e : 0);
    pop3(book, qk === "read" ? q.e : 0);
    pop3(laptop, qk === "code" ? q.e : 0);
    if (qk === "read") {
      const f = (q.t % 2.4) / 0.7; // turn a page every 2.4s, taking 0.7s
      page.current.visible = f < 1;
      page.current.rotation.z = f < 1 ? Math.PI * ease(f) : 0;
    }
    P.visorMat.emissive.set(qk === "code" ? "#1d2a4a" : "#000"); // the screen's glow on its face
    P.visorMat.emissiveIntensity = qk === "code" ? 0.8 * q.e : 0;
    ring.current.scale.setScalar(1 + (bob + hop) * 0.012);

    // ---- keep the DOM bits (click target, speech bubble, shadow) under the bot
    const px = bot.x + half;
    if (bot.hitEl) bot.hitEl.style.transform = `translate3d(${px - 28}px, 0, 0)`;
    if (bot.bubbleEl) bot.bubbleEl.style.transform = `translate3d(${clamp(px, 120, W - 120)}px, 0, 0)`;
    if (bot.zzzEl) {
      bot.zzzEl.style.transform = `translate3d(${px + 10}px, 0, 0)`;
      const on = asleep ? "1" : "0";
      if (bot.zzzEl.dataset.on !== on) bot.zzzEl.dataset.on = on;
    }
    if (bot.starsEl) {
      bot.starsEl.style.transform = `translate3d(${px}px, 0, 0)`;
      const on = dizzy ? "1" : "0";
      if (bot.starsEl.dataset.on !== on) bot.starsEl.dataset.on = on;
    }
    if (bot.notesEl) {
      bot.notesEl.style.transform = `translate3d(${px - 6}px, 0, 0)`;
      const on = dancing ? "1" : "0";
      if (bot.notesEl.dataset.on !== on) bot.notesEl.dataset.on = on;
    }
    if (bot.raysEl) { // soft sun rays slanting in from the upper right while it sunbathes
      bot.raysEl.style.transform = `translate3d(${px}px, 0, 0)`;
      const on = qk === "sun" && q.e > 0.3 ? "1" : "0";
      if (bot.raysEl.dataset.on !== on) bot.raysEl.dataset.on = on;
    }
    if (bot.shadowEl) {
      const lift = (bob + hop + dHop + 3) / 16;
      bot.shadowEl.style.transform = `translate3d(${px + dX - 18}px, 0, 0) scale(${1 - lift * 0.35})`;
      bot.shadowEl.style.opacity = String((0.55 - lift * 0.3) * Math.min(1, pop));
    }
  });

  return (
    <group ref={root}>
      <PipBody P={P} r={{ lean, spin, head, eyes, eyeL, eyeR, ring, blushL, blushR }}
        onHead={
          // cat-eye sunglasses over the visor: white frames with upswept outer corners, solid pink lenses,
          // a white glint
          <group ref={shades} position={[0, 0.01, 0.72]} scale={0.0001}>
            {[-1, 1].map((d) => (
              <group key={d} position={[d * 0.27, 0, 0]}>
                <mesh geometry={d < 0 ? Q.rimL : Q.rimR} material={Q.frame} />
                <mesh geometry={d < 0 ? Q.lensL : Q.lensR} material={Q.tint} position={[0, 0, 0.03]} />
                <mesh material={Q.glint} position={[-0.07, 0.03, 0.075]} rotation={[0, 0, -0.6]}><planeGeometry args={[0.13, 0.03]} /></mesh>
              </group>
            ))}
            <mesh material={Q.frame} position={[0, 0.05, 0.01]}><boxGeometry args={[0.1, 0.04, 0.04]} /></mesh>
          </group>
        }>
        {/* an open book, tipped up so you can see the pages; one page turns over now and then */}
        <group ref={book} position={[0, 0.2, 0.72]} rotation={[0.95, 0, 0]} scale={0.0001}>
          <mesh material={Q.cover} position={[-0.26, -0.02, 0]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.52, 0.04, 0.66]} /></mesh>
          <mesh material={Q.cover} position={[0.26, -0.02, 0]} rotation={[0, 0, -0.1]}><boxGeometry args={[0.52, 0.04, 0.66]} /></mesh>
          <mesh material={Q.paper} position={[-0.24, 0.02, 0]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.47, 0.05, 0.6]} /></mesh>
          <mesh material={Q.paper} position={[0.24, 0.02, 0]} rotation={[0, 0, -0.1]}><boxGeometry args={[0.47, 0.05, 0.6]} /></mesh>
          {[-0.18, -0.06, 0.06, 0.18].map((z) => [-0.24, 0.24].map((x) => (
            <mesh key={`${x}${z}`} material={Q.line} position={[x, x < 0 ? 0.07 + 0.024 : 0.07 + 0.024, z]} rotation={[0, 0, x < 0 ? 0.1 : -0.1]}><boxGeometry args={[0.34, 0.005, 0.025]} /></mesh>
          )))}
          {/* the turning page, hinged at the spine */}
          <group ref={page} position={[0, 0.06, 0]}>
            <mesh material={Q.paper} position={[0.23, 0, 0]}><boxGeometry args={[0.46, 0.012, 0.58]} /></mesh>
          </group>
        </group>
        {/* a tiny laptop, its back to you: screen facing Pip, a pink logo on the lid */}
        <group ref={laptop} position={[0, -0.02, 0.74]} scale={0.0001}>
          <mesh material={Q.keys} position={[0, 0, -0.05]}><boxGeometry args={[0.95, 0.05, 0.6]} /></mesh>
          <group position={[0, 0.02, 0.22]} rotation={[-0.22, 0, 0]}>
            <mesh material={Q.metal} position={[0, 0.3, 0]}><boxGeometry args={[0.95, 0.6, 0.04]} /></mesh>
            <mesh material={Q.logo} position={[0, 0.31, 0.022]}><circleGeometry args={[0.07, 20]} /></mesh>
          </group>
        </group>
      </PipBody>
    </group>
  );
}

// Pip's body, shared by the page-edge bot and the loading screen. The parent owns the refs and moves them.
export function PipBody({ P, r, children, onHead }) {
  return (
      <group ref={r.lean}>
       <group ref={r.spin}>
        {/* hover ring */}
        <mesh ref={r.ring} position={[0, -0.27, 0]} rotation={[Math.PI / 2, 0, 0]} material={P.ringMat}>
          <torusGeometry args={[0.38, 0.055, 12, 40]} />
        </mesh>
        {/* body */}
        <mesh geometry={P.body} material={P.bodyGlass} position={[0, 0.12, 0]} />
        {/* head */}
        <group ref={r.head} position={[0, 0.92, 0]}>
          <mesh geometry={P.head} material={P.glass} />
          <mesh geometry={P.visor} material={P.visorMat} position={[0, -0.02, 0.43]} />
          <group ref={r.eyes}>
            <mesh ref={r.eyeL} position={[-0.27, 0.02, 0.6]} material={P.eyeMat}><capsuleGeometry args={[0.085, 0.13, 6, 14]} /></mesh>
            <mesh ref={r.eyeR} position={[0.27, 0.02, 0.6]} material={P.eyeMat}><capsuleGeometry args={[0.085, 0.13, 6, 14]} /></mesh>
          </group>
          <mesh ref={r.blushL} position={[-0.45, -0.2, 0.585]} material={P.blushMat}><circleGeometry args={[0.07, 20]} /></mesh>
          <mesh ref={r.blushR} position={[0.45, -0.2, 0.585]} material={P.blushMat}><circleGeometry args={[0.07, 20]} /></mesh>
          {onHead}
          {/* antennas, like the icon's raised arms */}
          {[-0.7, 0.7].map((x) => (
            <group key={x} position={[x, 0.45, 0]}>
              <mesh material={P.rodMat} position={[0, 0.16, 0]}><cylinderGeometry args={[0.045, 0.05, 0.36, 10]} /></mesh>
              <mesh material={P.tipMat} position={[0, 0.38, 0]}><sphereGeometry args={[0.1, 18, 14]} /></mesh>
            </group>
          ))}
        </group>
        {children}
       </group>
      </group>
  );
}

// soft studio reflections for the glass, made from shapes so nothing is downloaded
const Studio = ({ rim = false }) => (
  <>
    <ambientLight intensity={0.55} />
    <hemisphereLight args={["#ffffff", "#B8427C", 0.7]} />
    <directionalLight position={[-120, 200, 260]} intensity={1.6} />
    {rim && <directionalLight position={[160, 80, -200]} intensity={1.4} color="#ffd6ea" />}
    <Environment resolution={64}>
      <Lightformer intensity={2.2} position={[0, 5, 2]} scale={[10, 3, 1]} />
      <Lightformer intensity={1.2} position={[-5, 1, 3]} scale={[3, 6, 1]} color="#ffd6ea" />
      <Lightformer intensity={0.9} position={[5, -1, 3]} scale={[3, 6, 1]} color="#d9ccff" />
    </Environment>
  </>
);

// ---------------------------------------------------------------- the loading screen's Pip
// The same 3D Pip, alone in a small canvas: floating and swaying gently on the beat, blinking, ring
// breathing, and watching the loading ring around it: head and eyes follow the ring's tip as it
// travels round. pip.look is the tip's direction (or null to face you); pip.twirl spins it once.
function LoaderBot({ pip, size, onReady }) {
  const P = useParts();
  const r = { lean: useRef(), spin: useRef(), head: useRef(), eyes: useRef(), eyeL: useRef(), eyeR: useRef(), ring: useRef(), blushL: useRef(), blushR: useRef() };
  const root = useRef();
  const k = useRef({ ready: false, blinkAt: 1.2, blink: 0, spin: -1, yaw: 0, pitch: 0, ex: 0, ey: 0 });
  const sc = size * 0.3; // px per unit: Pip (about 2.3 units tall, antennas included) sits inside its canvas with room to sway
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = state.clock.elapsedTime, m = k.current;
    if (!m.ready) { m.ready = true; onReady?.(); }
    const beat = Math.sin(t * Math.PI); // one sway each second
    root.current.position.set(0, -0.82 * sc + Math.sin(t * 2) * 3, 0); // centred on the model's middle, floating
    r.lean.current.scale.setScalar(sc);
    r.lean.current.rotation.z = beat * 0.07; // a small sway, so the watching reads
    // it watches the loader: pip.look is where the ring's travelling tip is, as a direction from Pip
    // (x right, y down, about -1..1). Head turns and tips toward it, eyes slide further; with no
    // look (done), it faces you
    const L = pip.look;
    const yaw = L ? clamp(L.x, -1, 1) * 0.6 : 0;
    const pitch = L ? clamp(L.y, -1, 1) * 0.38 : -0.08; // chin down when the tip is below, up when above
    k.current.yaw = damp(k.current.yaw, yaw, 7, dt); k.current.pitch = damp(k.current.pitch, pitch, 7, dt);
    r.head.current.rotation.set(k.current.pitch, k.current.yaw, beat * 0.05 - k.current.yaw * 0.15);
    k.current.ex = damp(k.current.ex, L ? clamp(L.x, -1, 1) * 0.13 : 0, 10, dt);
    k.current.ey = damp(k.current.ey, L ? -clamp(L.y, -1, 1) * 0.07 : 0.01, 10, dt);
    r.eyes.current.position.set(k.current.ex, k.current.ey, 0);
    if (t > m.blinkAt) { m.blink = 1; m.blinkAt = t + 2.4 + Math.random() * 2; }
    m.blink = Math.max(0, m.blink - dt * 7);
    const sy = (1 - Math.sin(m.blink * Math.PI) * 0.9) * (pip.happy ? 0.5 : 1); // happy squint once it's done
    r.eyeL.current.scale.y = damp(r.eyeL.current.scale.y, sy, 18, dt); r.eyeR.current.scale.y = r.eyeL.current.scale.y;
    r.ring.current.material.opacity = 0.6 + Math.sin(t * 2 + 1) * 0.25;
    if (pip.twirl) { pip.twirl = false; m.spin = 0; }
    if (m.spin >= 0) { m.spin += dt / TWIRL; if (m.spin >= 1) m.spin = -1; }
    r.spin.current.rotation.y = m.spin >= 0 ? ease(m.spin) * Math.PI * 2 : 0;
  });
  return <group ref={root}><PipBody P={P} r={r} /></group>;
}

export function LoaderPip({ pip, size = 120, onReady }) {
  return (
    <Canvas orthographic dpr={[1, 2]} gl={{ alpha: true, antialias: true }} camera={{ zoom: 1, position: [0, 30, 300], near: 1, far: 1000 }}
      style={{ width: size, height: size }} aria-hidden>
      <Studio />
      <LoaderBot pip={pip} size={size} onReady={onReady} />
    </Canvas>
  );
}

export default function BotScene({ bot }) {
  return (
    <Canvas
      orthographic
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ zoom: 1, position: [0, 34, 300], near: 1, far: 1000 }}
      style={{ position: "fixed", left: 0, right: 0, bottom: 0, height: STRIP, width: "100%", pointerEvents: "none", zIndex: 90 }}
      aria-hidden
    >
      <Studio />
      <Bot bot={bot} />
    </Canvas>
  );
}
