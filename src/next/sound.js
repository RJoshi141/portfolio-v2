// Little interface sounds, with an on/off switch (the nav's settings) that's remembered between visits:
//   tap        the main nav's buttons
//   type       the case study legend (jumping between sections), played quieter
//   tap        also the case study's back button (← Work), as quiet as the legend
//   (the toggles play quieter too; the settings button itself is silent)
//   toggle-on / toggle-off   the Sound switch itself
//   smack      air hockey: the puck off a striker, and a goal (two takes, picked at random)
//   drop       ink drops: ink landing in the bowl (three takes, picked at random, each a little
//              higher or lower so no two sound the same)
//   coin       connect four: a disc landing in the rack (four takes cut from a recording of a real game
//              on a hardwood floor, picked at random)
// Each plays through Web Audio from a decoded buffer, so it starts instantly and can overlap.
import tapUrl from "../assets/sounds/tap.wav";
import typeUrl from "../assets/sounds/type.wav";
import toggleOnUrl from "../assets/sounds/toggle-on.wav";
import toggleOffUrl from "../assets/sounds/toggle-off.wav";
import swipeUrl from "../assets/sounds/swipe.wav";
import smack1 from "../assets/sounds/smack-1.mp3";
import smack2 from "../assets/sounds/smack-2.mp3";
import drop1 from "../assets/sounds/drop-1.mp3";
import drop2 from "../assets/sounds/drop-2.mp3";
import drop3 from "../assets/sounds/drop-3.mp3";
import coin1 from "../assets/sounds/coin-1.mp3";
import coin2 from "../assets/sounds/coin-2.mp3";
import coin3 from "../assets/sounds/coin-3.mp3";
import coin4 from "../assets/sounds/coin-4.mp3";
const KEY = "next-sound";
const listeners = new Set();
let on = (() => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } })();

export const soundOn = () => on;
export const setSound = (v) => {
  on = !!v;
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ }
  listeners.forEach((f) => f(on));
};
export const onSound = (f) => { listeners.add(f); return () => listeners.delete(f); };

const SOUNDS = { tap: tapUrl, type: typeUrl, "toggle-on": toggleOnUrl, "toggle-off": toggleOffUrl, swipe: swipeUrl };
// sounds with several takes: each play picks one
const TAKES = { smack: [smack1, smack2], drop: [drop1, drop2, drop3], coin: [coin1, coin2, coin3, coin4] };
const buffers = {};
let ctx;
const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());

const load = (ac, url) => (buffers[url] ||= fetch(url).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)));

// decode every sound on the visitor's first touch or click, so even the first tap plays instantly
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", () => {
    try { const ac = audio(); [...Object.values(SOUNDS), ...Object.values(TAKES).flat()].forEach((u) => load(ac, u).catch(() => {})); } catch { /* no audio */ }
  }, { once: true, capture: true });
}

// volume: 0..1 of the file's own level; rate: playback speed (1 = as recorded, higher = higher pitch)
export const play = async (name, force = false, volume = 1, rate = 1) => {
  if (!on && !force) return;
  try {
    const ac = audio();
    if (ac.state === "suspended") await ac.resume();
    const url = SOUNDS[name] || (TAKES[name] && TAKES[name][Math.floor(Math.random() * TAKES[name].length)]);
    if (!url) return;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = await load(ac, url); g.gain.value = volume; src.playbackRate.value = rate;
    src.connect(g).connect(ac.destination); src.start();
  } catch { /* no audio: stay quiet */ }
};
