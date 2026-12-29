// Home (the About route, which the site opens on), laid out like the case studies after
// motherdesign.com: a 12-column grid, two type sizes. My name and local time across the top, the
// statement at 60px, then sections that each open on a hairline with the name in columns 1 to 3:
// a first screen that says it all (Intro), then the longer About and a game. Writing has its own page.
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SocialIcon } from "../NextApp";
import { socials, writing, experience } from "../../revamp/data/content";
import xBme from "../../assets/bme.png";
import xToyota from "../../assets/toyota-icon.svg";
import xBeco from "../../assets/beco.png";
import xPg from "../../assets/P&G.svg";
import xKroger from "../../assets/kroger-icon.svg";
import jCard from "../../assets/case-studies/joydrop/joydrop-card-send.jpg";
import uHero from "../../assets/case-studies/utter/v2/hero-wrist.jpg";
import lCard from "../../assets/case-studies/layer2/layer-card.jpg";
import evCard from "../../assets/case-studies/even/even-card.jpg";
import bHome from "../../assets/case-studies/bound/bound-cover.jpg";
import bookCover from "../../assets/gallery/book-midnight-library.jpg";
import { gsap as G, ScrollTrigger } from "../motion";
import { go, useClock, getSettled } from "../shared";
// the game loads on its own, once you reach it
const ConnectFour = lazy(() => import("../ConnectFour"));
import { play } from "../sound";

// one game to end on: connect four against Pip
const Games = () => <Suspense fallback={<div className="game-box h-[30rem]" />}><ConnectFour /></Suspense>;


// gallery: one row of photos, all the same width (each keeps its own shape)
import galMe from "../../assets/gallery/me.jpg";
import joyShot from "../../assets/case-studies/joydrop/web-shot-feed.jpg";
import wopBadge from "../../assets/wop-badge.svg";
import galZip from "../../assets/gallery/zipline.jpg";
import galGame from "../../assets/gallery/game-night.jpg";
import galBridge from "../../assets/gallery/golden-gate.jpg";
import galBook from "../../assets/gallery/book-club.jpg";
import galRun from "../../assets/gallery/run.jpg";
import galCamera from "../../assets/gallery/camera.jpg";
import galZumba from "../../assets/gallery/zumba.jpg";
import galSpeech from "../../assets/gallery/commencement.jpg";
import galGov from "../../assets/gallery/student-gov.jpg";
import galBadminton from "../../assets/gallery/badminton.jpg";
import galGreek from "../../assets/gallery/greek-life.jpg";

const GALLERY = [
  [
    { src: galMe, caption: "Me", label: "Hi", pos: "50% 40%" },
    { src: galZip, caption: "Ziplining with the team", label: "Joydrop" },
    { src: galGame, caption: "Game night", pos: "50% 30%" },
    { src: galBridge, caption: "Say hi to Karl", label: "SF", pos: "35% 55%" },
  ],
  [
    { src: galCamera, caption: "Amateur photographer", label: "Hobbies" },
        { src: galRun, caption: "First 5K in the park", pos: "50% 35%" },

    { src: galBook, caption: "Book club at the park" },
    { src: galZumba, caption: "Community Zumba", pos: "50% 38%" },
  ],
  [
    { src: galSpeech, caption: "Public speaking", label: "University of Cincinnati", pos: "50% 22%" },
    { src: galGov, caption: "Student gov election" },
    { src: galBadminton, caption: "Badminton nights", label: "Singapore" },
    { src: galGreek, caption: "Phi Rho House", label: "Greek life" },
  ],
];

// After justinschueler.com: words arrive out of a soft blur, faint to full, one after another (a little
// out of order, so it reads like ink settling rather than typing); everything else blurs in as you reach it
// It plays on a fresh load only; coming back from another page, or closing the board, the page is
// simply there.
let introPlayed = false;
const useBlurIn = (root, run = 0) => {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (introPlayed && run === 0) return;
    el.classList.add("is-armed");
    let ctx, dead = false;
    const loaderGone = () => new Promise((r) => { const check = () => (document.querySelector(".pencil-loader") ? requestAnimationFrame(check) : r()); check(); });
    (getSettled() || Promise.resolve()).then(() => document.fonts.ready).then(loaderGone).then(() => {
      if (dead) return;
      // marked as played only once it really starts: React runs this effect twice in dev, and
      // marking it up front let the throwaway first run use up the intro
      introPlayed = true;
      ctx = G.context(() => {
        let t = 0.15; // the statements on the first screen play one after the other
        el.querySelectorAll("[data-words]").forEach((p) => {
          const words = p.querySelectorAll(".bw");
          // jitter each word a touch so they don't land in a strict line
          const delays = [...words].map((_, i) => i * 0.045 + Math.random() * 0.12);
          if (p.dataset.scroll != null) {
            words.forEach((w, i) => G.to(w, { opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "power2.out", delay: delays[i], scrollTrigger: { trigger: p, start: "top 88%", once: true } }));
          } else {
            words.forEach((w, i) => G.to(w, { opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "power2.out", delay: t + delays[i] }));
            // a highlighter mark in this line sweeps on only once every word of it has landed
            const marks = p.querySelectorAll(".hl-mark");
            if (marks.length) G.delayedCall(t + Math.max(0, ...delays) + 0.9, () => marks.forEach((m) => m.classList.add("is-lit")));
            t += words.length * 0.045 + 0.35; // the next line waits for this one to settle
          }
        });
        el.querySelectorAll("[data-blur]").forEach((b) => {
          const top = b.getBoundingClientRect().top < window.innerHeight * 0.9;
          G.fromTo(b, { opacity: 0, filter: "blur(8px)", y: 10 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1, ease: "power2.out", delay: (top ? t : 0) + parseFloat(b.dataset.delay || 0), clearProps: "filter,transform", // on the first screen, only once the statement has landed
            scrollTrigger: top ? undefined : { trigger: b, start: "top 90%", once: true } });
        });
      }, el);
      ScrollTrigger.refresh();
    });
    return () => { dead = true; ctx?.revert(); el.classList.remove("is-armed"); };
  }, [root, run]);
};

// Off the clock, laid out like a playground (after portfolder.framer.website/playground): a sheet of
// sage paper with a dot grid, the title set big and bold, and the photos along a strip you drag or
// scroll sideways. Each one sits at its own height, with a small number, its place in mono and a
// handwritten note; a huge faint script runs along the bottom, and "swipe" points the way.
// y and h are fractions of the strip's height: where the photo's top sits, and how tall it is.
const PLAY = [
  { y: .42, h: .46, gap: 0 }, { y: .06, h: .36, gap: 5 }, { y: .5, h: .36, gap: 3 }, { y: .12, h: .5, gap: 6 },
  { y: .05, h: .32, gap: 4 }, { y: .44, h: .44, gap: 2 }, { y: .1, h: .4, gap: 6 }, { y: .52, h: .34, gap: 3 },
  { y: .08, h: .5, gap: 5 }, { y: .58, h: .3, gap: 2 }, { y: .12, h: .38, gap: 6 }, { y: .46, h: .42, gap: 3 },
];
const PLAY_FONTS = "https://fonts.googleapis.com/css2?family=Reenie+Beanie&family=Pinyon+Script&display=swap";
const OffTheClock = ({ open, onClose }) => {
  const panel = useRef(null), track = useRef(null), clock = useRef(null);
  useClock(clock);
  useLayoutEffect(() => {
    if (!open) return;
    if (!document.querySelector("link[data-play-fonts]")) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = PLAY_FONTS; l.dataset.playFonts = ""; document.head.appendChild(l);
    }
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    document.documentElement.classList.add("board-open");
    const tr = track.current;
    // a vertical wheel scrolls the strip sideways
    const wheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tr.scrollLeft += e.deltaY; e.preventDefault(); } };
    tr.addEventListener("wheel", wheel, { passive: false });
    // the sheet slides up, then the photos drift in from the right one after another
    const tw = G.timeline()
      .fromTo(panel.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", clearProps: "transform" })
      .fromTo(panel.current.querySelectorAll("[data-play-item]"), { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.8, ease: "power3.out", stagger: 0.06, clearProps: "transform" }, 0.15);
    return () => { window.removeEventListener("keydown", key); tr.removeEventListener("wheel", wheel); document.documentElement.classList.remove("board-open"); tw.kill(); };
  }, [open, onClose]);
  // drag the strip with the pointer (touch scrolls it natively)
  const drag = useRef(null);
  const down = (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; drag.current = { x: e.clientX, left: track.current.scrollLeft }; track.current.classList.add("is-dragging"); };
  const move = (e) => { if (drag.current) track.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x); };
  const up = () => { drag.current = null; track.current?.classList.remove("is-dragging"); };
  if (!open) return null;
  const photos = GALLERY.flat();
  return createPortal(
    <div className="board-veil pg-veil" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Off the clock" className="pg">
        <div className="pg-head">
          <h2 className="pg-title">Off the clock</h2>
          <div className="pg-meta">
            <p>San Francisco, CA<br /><span ref={clock} /> PT</p>
            <span className="pg-links">
              {socials.filter((s) => s.label !== "Email").map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} data-brand={s.label} className="no-red"><SocialIcon kind={s.label} /></a>
              ))}
            </span>
          </div>
        </div>
        <div ref={track} className="pg-track" data-lenis-prevent onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
          <div className="pg-strip">
            <p className="pg-hand pg-hello" data-play-item>hey!<br />this is me,<br /><span>off the clock</span></p>
            {photos.map((g, i) => {
              const L = PLAY[i % PLAY.length], below = L.y < 0.35;
              return (
                <figure key={g.src} data-play-item className={`pg-item${below ? " is-below" : ""}`} style={{ "--y": L.y, "--h": L.h, "--gap": L.gap }}>
                  <span className="pg-n">({String(i + 1).padStart(2, "0")}){g.label ? <b>{g.label}</b> : null}</span>
                  <img src={g.src} alt={g.caption} draggable={false} style={g.pos ? { objectPosition: g.pos } : undefined} />
                  <figcaption>{g.caption}</figcaption>
                </figure>
              );
            })}
            <figure data-play-item className="pg-item pg-book is-below" style={{ "--y": .16, "--h": .34, "--gap": 6 }}>
              <span className="pg-n">Now<b>reading</b></span>
              <img src={bookCover} alt="The Midnight Library by Matt Haig" draggable={false} />
              <figcaption>The Midnight Library</figcaption>
            </figure>
            <p className="pg-hand pg-bye" data-play-item>that's all<br />for now :)</p>
          </div>
        </div>
        <p className="pg-hand pg-swipe" aria-hidden>swipe<svg viewBox="0 0 60 12" width="54" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 7c14-1 34-1 54-1M49 2l7 4-7 4" /></svg></p>
        <p className="pg-mark" aria-hidden>Off the clock</p>
        <button type="button" onClick={onClose} aria-label="Close" className="pg-close no-red">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </div>,
    document.body
  );
};

// the Wall of Portfolios badge, pinned beside the statement like a foil sticker: pointing at it
// tilts it toward the cursor in 3D while a silver glint slides across, and a label pops up above
const tiltWop = (e) => {
  const a = e.currentTarget, r = a.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  a.style.setProperty("--rx", `${((0.5 - y) * 26).toFixed(1)}deg`);
  a.style.setProperty("--ry", `${((x - 0.5) * 30).toFixed(1)}deg`);
  a.style.setProperty("--gx", `${(x * 100).toFixed(0)}%`);
  a.style.setProperty("--gy", `${(y * 100).toFixed(0)}%`);
};
const untiltWop = (e) => ["--rx", "--ry", "--gx", "--gy"].forEach((k) => e.currentTarget.style.removeProperty(k));
const WopBadge = () => (
  <a href="https://www.wallofportfolios.in/portfolios/ritika-joshi/" target="_blank" rel="noopener noreferrer"
    className="wop-badge no-red" aria-label="Featured on Wall of Portfolios, 2026" onPointerMove={tiltWop} onPointerLeave={untiltWop}>
    <span className="wop-card">
      <img src={wopBadge} alt="" width="52" height="96" draggable={false} />
      <span className="wop-glint" aria-hidden />
    </span>
    <span aria-hidden className="wop-tip">Featured on Wall of Portfolios</span>
  </a>
);

// Home as a bento board (after a dashboard-style portfolio): one screen of rounded cards, each holding
// one thing. The intro (who, the statement with its highlighter strokes sweeping on by themselves, the
// date and my time); San Francisco; the work, cycling through its covers; what I'm doing now; a game
// against Pip; where I've been; writing; and off the clock. The cards arrive one after another.
const CLOSER = "always starting from the people who'll use them.";
// the cards play in once, on the first visit; coming back to Home later, they're simply there
let bentoPlayed = false;
const useIntroReady = () => {
  const [ready, setReady] = useState(bentoPlayed);
  useEffect(() => {
    if (bentoPlayed) return;
    let dead = false;
    const loaderGone = () => new Promise((r) => { const check = () => (document.querySelector(".pencil-loader") ? requestAnimationFrame(check) : r()); check(); });
    (getSettled() || Promise.resolve()).then(() => document.fonts.ready).then(loaderGone).then(() => { if (dead) return; bentoPlayed = true; setReady(true); });
    return () => { dead = true; };
  }, []);
  return ready;
};
const WORK = [
  { slug: "joydrop", name: "Joydrop", line: "Joy, uncontained.", src: jCard, pos: "50% 40%" },
  { slug: "utter", name: "Utter", line: "Voice capture for your wrist", src: uHero, pos: "50% 45%" },
  { slug: "layer", name: "Layer", line: "Ingredient-smart skincare planner", src: lCard, pos: "50% 50%" },
  { slug: "even", name: "Even", line: "Directions that know the hills", src: evCard, pos: "50% 45%" },
  { slug: "bound", name: "Bound", line: "A book club app with spoiler-safe notes", src: bHome, pos: "45% 45%" },
];
// the work, one cover at a time: it moves on every few seconds, hovered or not
const WorkCard = () => {
  const [i, setI] = useState(0), tip = useRef(null), [over, setOver] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % WORK.length), 4500); // keeps moving, hovered or not
    return () => clearInterval(id);
  }, []);
  // the tooltip follows the pointer, kept inside the card at its edges
  const move = (e) => {
    const el = tip.current; if (!el) return;
    const b = e.currentTarget.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.min(Math.max(e.clientX - b.left + 14, 10), b.width - w - 10), y = Math.min(Math.max(e.clientY - b.top + 18, 10), b.height - h - 10);
    el.style.transform = `translate(${x}px, ${y}px)`;
  };
  const w = WORK[i];
  return (
    <a href="#/work" onClick={go("#/work")} aria-label="Selected work" className="bx bx-work no-red" style={{ "--d": 3 }}
      onPointerEnter={(e) => { setOver(true); move(e); }} onPointerMove={move} onPointerLeave={() => setOver(false)}>
      {WORK.map((x, k) => <img key={x.slug} src={x.src} alt="" className={k === i ? "is-on" : ""} style={{ objectPosition: x.pos }} draggable={false} />)}
      <span className="bx-label">Selected work</span>
      {/* the project on the current slide, in a tooltip at the pointer */}
      <span ref={tip} className={`bx-work-tip${over ? " is-on" : ""}`} aria-hidden><b>{w.name}</b><span>{w.line}</span></span>
    </a>
  );
};
// previous roles (everything before Joydrop), with their logo tiles from the resume
const PAST = experience.filter((e) => e.company !== "Joydrop").map((e) => ({ ...e, logo: { "Bright Mind Enrichment": xBme, Toyota: xToyota, "BECO Ventures": xBeco, "P&G": xPg, Kroger: xKroger }[e.company] }));
// a stack of folders (after a CSS folder micro-interaction on CodePen): the current role's folder sits
// in front, the others fanned out and tilted behind it to either side. Each folder has a tab, a back,
// a sheet of paper inside and a front in two halves; the front shows the logo, company and dates, and on
// hover it folds down while the paper rises out with the role. The stack turns every few seconds (it
// holds while you point at the card); the dots pick a folder. The card opens the resume.
// the folders' colours, in two palettes to compare: set FOLDER_LOOK to "bright", "earth" or "chosen". Each lists the
// folder colours in order (Bright Mind, Toyota, BECO, P&G, Kroger) and the colour of the dates on them
const FOLDERS = {
  bright: { inks: ["#6d4df2", "#ff6a3d", "#2f7cf6", "#14b37d", "#ffbe1a"], text: ["#fff", "#fff", "#fff", "#fff", "#4a3200"] },
  earth: { inks: ["#7d2a36", "#c2582b", "#22406f", "#2f5e43", "#7a5234"], text: ["#fff", "#fff", "#fff", "#fff", "#fff"] }, // maroon, burnt orange, dark blue, dark green, brown
  // velvet orchid, burnt rose, dusty denim, deep teal, light gold (dark olive dates on the gold)
  chosen: { inks: ["#5F3E84", "#963A3A", "#538BC4", "#476955", "#EBE58F"], text: ["#fff", "#fff", "#fff", "#fff", "#4d4a1f"] },
};
const FOLDER_LOOK = "chosen";
const FOLDER_INKS = FOLDERS[FOLDER_LOOK].inks, FOLDER_TEXT = FOLDERS[FOLDER_LOOK].text;
const Experience = () => {
  const [i, setI] = useState(0), [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setI((n) => (n + 1) % PAST.length), 3600);
    return () => clearTimeout(id);
  }, [i, held]);
  const n = PAST.length;
  return (
    // the card is a div so the arrows can be real buttons; a link stretched over it opens the resume
    <div className="bx bx-exp" style={{ "--d": 6 }} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <a href="#/resume" onClick={go("#/resume")} className="bx-exp-link no-red"
        aria-label={`Previous work experience: ${PAST.map((x) => `${x.title} at ${x.company}`).join(", ")}. Open the resume`} />
      <span className="bx-label">Previous work experience</span>
      <span className="bx-stack" aria-hidden>
        {PAST.map((x, k) => {
          const d0 = (k - i + n) % n, d = d0 <= 2 ? d0 : d0 - n; // place in the fan: 0 in front, then 1, 2 to the right and -1, -2 to the left
          return (
            <span key={x.company} className={`bx-folder${d === 0 ? " is-front" : ""}`} style={{ "--o": d, "--a": Math.abs(d), "--c": FOLDER_INKS[k % FOLDER_INKS.length], "--ct": FOLDER_TEXT[k % FOLDER_TEXT.length], zIndex: 10 - Math.abs(d) * 2 + (d < 0 ? 1 : 0) }}>
              <span className="bx-folder-back">
                <span className="bx-folder-paper"><em>{x.company}</em><b>{x.title.split(", ")[0]}</b><span>{[...x.title.split(", ").slice(1), x.where].join(" · ")}</span></span>
                <span className="bx-folder-front" />
                <span className="bx-folder-front is-right" />
                <span className="bx-folder-label"><span className="bx-folder-logo" style={{ "--r": `${[-8, 6, -4, 9, -6][k % 5]}deg` }}><img src={x.logo} alt="" draggable={false} /></span><span className="bx-folder-when">{x.when.split(" – ").map((part, j) => <span key={j}>{j ? `– ${part}` : part}</span>)}</span></span>
              </span>
            </span>
          );
        })}
      </span>
      {/* arrows on either side turn the stack */}
      {[-1, 1].map((dir) => (
        <button key={dir} type="button" className={`bx-fold-nav ${dir < 0 ? "is-prev" : "is-next"}`} aria-label={dir < 0 ? "Previous role" : "Next role"}
          onClick={() => setI((m) => (m + dir + n) % n)}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><polyline points={dir < 0 ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} /></svg>
        </button>
      ))}
    </div>
  );
};
// fog on the San Francisco photo: the pointer leaves soft puffs of mist in a soft periwinkle grey (#a7b0c6), that drift up a little, spread and fade out over two seconds or so. A
// canvas over the photo (under the text); it only animates while there is fog left to draw
const Fog = () => {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, card = cv?.parentElement;
    if (!cv || !card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    let puffs = [], raf = 0, last = null, dpr = 1;
    const size = () => { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = card.clientWidth * dpr; cv.height = card.clientHeight * dpr; };
    size();
    const ro = new ResizeObserver(size); ro.observe(card);
    const draw = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const now = performance.now();
      puffs = puffs.filter((f) => now - f.t < f.life);
      for (const f of puffs) {
        const k = (now - f.t) / f.life, a = f.a * Math.sin(Math.PI * Math.min(1, k * 1.6 + .05)) * (1 - k);
        const x = (f.x + f.vx * k * 40) * dpr, y = (f.y - k * 26) * dpr, r = (f.r + k * f.r * 1.3) * dpr;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(167, 176, 198, ${a})`); g.addColorStop(.45, `rgba(167, 176, 198, ${a * .55})`); g.addColorStop(1, "rgba(167, 176, 198, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      raf = puffs.length ? requestAnimationFrame(draw) : 0;
    };
    const move = (e) => {
      const b = card.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      // a puff every few pixels of travel, so a quick swipe leaves a trail and resting leaves none
      if (last && Math.hypot(x - last.x, y - last.y) < 9) return;
      last = { x, y };
      puffs.push({ x, y, t: performance.now(), life: 2000 + Math.random() * 700, r: 36 + Math.random() * 28, a: .42 + Math.random() * .16, vx: Math.random() - .5 });
      if (puffs.length > 140) puffs.shift();
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const leave = () => { last = null; };
    card.addEventListener("pointermove", move); card.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); card.removeEventListener("pointermove", move); card.removeEventListener("pointerleave", leave); };
  }, []);
  return <canvas ref={ref} className="bx-sf-fog" aria-hidden />;
};
// the Currently at card: a soft light follows the pointer across its pastel wash
const glow = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
  e.currentTarget.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
};
const today = () => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date());
const Bento = ({ onBoard }) => {
  const instant = useRef(bentoPlayed).current, ready = useIntroReady(), clock = useRef(null);
  useClock(clock);
  return (
    <section className={`bx-board${ready ? " is-in" : ""}${instant ? " is-instant" : ""}`} aria-label="Introduction">
      {/* who I am, and the statement */}
      <div className="bx bx-intro" style={{ "--d": 0 }}>
        <div className="bx-who">
          <button type="button" onClick={onBoard} className="bx-me no-red" aria-haspopup="dialog" aria-label="Ritika Joshi, open Off the clock">
            <img src={galMe} alt="" />
            <span><b>Ritika Joshi</b>Product Engineer</span>
          </button>
          <div className="mh-wop"><WopBadge /></div>
        </div>
        <p className="bx-say">building products with <em className="hx-hl hx-hl1" style={{ "--c": "#f7b9cc" }}>care</em> and <em className="hx-hl hx-hl2" style={{ "--c": "#cdbdf5" }}>intention,</em> <span className="bx-closer">{CLOSER}</span></p>
        <p className="bx-about">I grew up surrounded by color and stories (comics, plays, the illustrated pages of my textbooks), and noticing the care behind them made me fall in love with making things. I love untangling what's confusing until it feels obvious, and I'm happiest when something I build makes someone's day a little easier.</p>
      </div>
      {/* where I am, and where to find me */}
      <div className="bx bx-sf" style={{ "--d": 1 }}>
        <img src={galBridge} alt="The Golden Gate Bridge in the fog" draggable={false} />
        <Fog />
        <span className="bx-label">Based in</span>
        <span className="bx-sf-foot">
          <b>San Francisco</b><span><span ref={clock} /> PT · {today()}</span>
          {/* where to find me, as frosted buttons on the photo */}
          <span className="bx-socials">
            {socials.filter((x) => x.label !== "Email").map((x) => (
              <a key={x.label} href={x.href} target="_blank" rel="noopener noreferrer" aria-label={x.label} className="no-red"><SocialIcon kind={x.label} fill="currentColor" /><span>{x.label}</span></a>
            ))}
          </span>
        </span>
      </div>
      <WorkCard />
      {/* the game */}
      <div className="bx bx-game" style={{ "--d": 2 }}>
        <span className="bx-label">A quick game</span>
        <div className="bx-game-fit"><Games /></div>
      </div>
      {/* now */}
      <a href="https://app.joydrop.me/joydrop-moments" target="_blank" rel="noopener noreferrer" className="bx bx-now no-red" style={{ "--d": 4 }} onPointerMove={glow}>
        <span className="bx-now-glow" aria-hidden />
        <span className="bx-label">Currently at</span>
        <span className="bx-now-mark" aria-label="Joydrop">{"joydrop".split("").map((c, k) => <span key={k} style={{ "--k": k }} aria-hidden>{c}</span>)}</span>
        <span className="bx-now-foot">Founding Product Engineer<br />building across web and iOS</span>
        {/* on hover, the web app rises into view in a little browser window */}
        <span className="bx-now-peek" aria-hidden>
          <span className="bx-now-bar"><i /><i /><i /><span>app.joydrop.me</span></span>
          <img src={joyShot} alt="" draggable={false} />
        </span>
      </a>
      {/* previous work experience: one role at a time (logo, company, role, when and where), moving on every
          few seconds; the logo tabs along the bottom show which, and pointing at one picks it. The card opens the resume */}
      <Experience />
      {/* writing: a dark card, one row per piece (where and when on the left, the title on the right), each opening the piece; the arrow opens the Writing page */}
      <div className="bx bx-writing" style={{ "--d": 7 }}>
        <a href="#/writing" onClick={go("#/writing")} className="bx-writing-head no-red"><span className="bx-label">Writing</span></a>
        <ul className="bx-pieces">
          {writing.map((w) => (
            <li key={w.link}>
              <a href={w.link} target="_blank" rel="noopener noreferrer" className="no-red">
                <span className="bx-m">{w.where} · {w.when}</span>
                <span className="bx-t">{w.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default function About() {
  const root = useRef(null);
  const [board, setBoard] = useState(false);
  useBlurIn(root);
  // closing the board just closes it; the page underneath stays as it was
  const closeBoard = useCallback(() => setBoard(false), []);
  const openBoard = () => { setBoard(true); play("tap", false, 0.35); };
  return (
    <main ref={root} className="case-mother home mh">
      <h1 className="sr-only">Ritika Joshi, product engineer</h1>
      <Bento onBoard={openBoard} />
      <OffTheClock open={board} onClose={closeBoard} />
    </main>
  );
}
