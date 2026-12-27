// Home (the About route, which the site opens on), laid out like the case studies after
// motherdesign.com: a 12-column grid, two type sizes. My name and local time across the top, the
// statement at 60px, then sections that each open on a hairline with the name in columns 1 to 3:
// About, Selected work as a grid of tiles, Writing as rows, Off the clock, and a game to end on.
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { featured, selected } from "../../revamp/data/projects";
import { CardArt } from "./Work";
import { Tags } from "../Tags";
import { SocialIcon } from "../NextApp";
import { Grid, at, Section, PageFoot } from "../mother";
import { writing, socials } from "../../revamp/data/content";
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
import logoToyota from "../../assets/toyota-logo.png";
import logoBeco from "../../assets/beco-ventures.png";
import logoPg from "../../assets/pg-logo.png";
import logoKroger from "../../assets/kroger-logo.png";

// the co-op companies as their logos, inline in the sentence (heights tuned so they read the same size)
const Logo = ({ name, src, h, href }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="home-logo">
    <img src={src} alt={name} className="past-logo" style={{ height: h }} />
  </a>
);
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

{ let n = 0; GALLERY.flat().forEach((g) => { if (g.label) g.n = String(++n).padStart(2, "0"); }); }

// consecutive photos belong to the label above them
const PILES = [];
GALLERY.flat().forEach((g) => { if (g.label || !PILES.length) PILES.push({ label: g.label, n: g.n, items: [] }); PILES[PILES.length - 1].items.push(g); });
const TILT = [-6, 4, -2, 7, -4, 3];

// a polaroid: a thick white border (deeper at the bottom), no caption
const Polaroid = ({ g, style, className = "" }) => (
  <figure className={`absolute left-1/2 top-0 w-[92%] bg-[#fdfcf9] p-[5%] pb-[18%] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`} style={style}>
    <img src={g.src} alt={g.caption} loading="lazy" className="w-full aspect-square object-cover" style={g.pos ? { objectPosition: g.pos } : undefined} />
  </figure>
);
const Pile = ({ pile }) => {
  const n = pile.items.length;
  return (
    <div className="group relative hover:z-20 focus-within:z-20 outline-none" tabIndex={0}>
      <p className="text-[0.8rem] md:text-[0.85rem] text-[var(--muted)] whitespace-nowrap"><span className="mr-2">{pile.n}</span>{pile.label}</p>
      <div className="relative mt-3 aspect-[6/7]">
        {pile.items.map((g, i) => {
          const rest = TILT[(i + pile.label.length) % TILT.length];
          const spread = (i - (n - 1) / 2) * 72; // % of a polaroid's width
          return (
            <Polaroid key={g.caption} g={g}
              className="[transform:translateX(var(--x0))_rotate(var(--r0))] group-hover:[transform:translateX(var(--x1))_translateY(-6%)_rotate(var(--r1))] group-focus-within:[transform:translateX(var(--x1))_translateY(-6%)_rotate(var(--r1))] hover:!z-10"
              style={{ zIndex: n - i, "--x0": `calc(-50% + ${i * 4}%)`, "--r0": `${rest}deg`, "--x1": `calc(-50% + ${spread}%)`, "--r1": `${n > 1 ? (i - (n - 1) / 2) * 6 : 0}deg` }} />
          );
        })}
      </div>
    </div>
  );
};


// follows the light/dark switch so the badge lighting matches the page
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

// a project link: its case study, or its own site for the ones that live elsewhere
const toWork = (p) => (p.link ? { href: p.link, target: "_blank", rel: "noopener noreferrer" } : { href: `#/work/${p.slug}`, onClick: go(`#/work/${p.slug}`) });

// the work as a grid of tiles, after Mother's home page: two wide across the top, three under them.
// Joydrop, Utter, Layer, Even and Bound; Even shows as a still, so the grid stays calm.
const LEAD = ["joydrop", "utter", "layer", "even", "bound"];
const WORK = LEAD.map((slug) => [...featured, ...selected].find((p) => p.slug === slug)).filter(Boolean);
// Selected work, as a row that runs sideways. On a desktop the section holds the screen while you
// scroll, and your scroll slides the row along (with a counter and a short progress line beside
// it); the section is made exactly as tall as the row is long, so the last card lands as it lets go. On
// phones and touch screens it's simply a row you swipe, each card snapping into place.
const SHAPE = { joydrop: 4 / 3, utter: 4 / 3, layer: 1, even: 1, bound: 1 };
const WorkRail = () => {
  const root = useRef(null), stage = useRef(null), view = useRef(null), track = useRef(null), shown = useRef(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const el = root.current, vw = view.current, tr = track.current;
    const pinned = window.matchMedia("(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)");
    let raf = 0, dist = 0, top = 0, alive = true;
    const show = (p) => {
      el.style.setProperty("--p", p.toFixed(4));
      const k = Math.round(p * (WORK.length - 1));
      if (k !== shown.current) { shown.current = k; setNow(k); }
    };
    const frame = () => {
      raf = 0;
      if (!alive || !el.isConnected) return;
      if (pinned.matches && dist > 0) {
        const p = Math.max(0, Math.min(1, (top - el.getBoundingClientRect().top) / dist));
        tr.style.transform = `translate3d(${(-p * dist).toFixed(1)}px, 0, 0)`;
        show(p);
      } else {
        const max = vw.scrollWidth - vw.clientWidth;
        show(max > 0 ? vw.scrollLeft / max : 0);
      }
    };
    const on = () => { if (alive && !raf) raf = requestAnimationFrame(frame); };
    const size = () => {
      const st = stage.current;
      if (!alive || !st || !el.isConnected) return; // the page is going away
      if (pinned.matches) {
        // the held part is only as tall as what's in it, centred on the screen while it holds, so the
        // next section follows right on when it lets go
        const h = st.offsetHeight;
        dist = Math.max(0, tr.scrollWidth - vw.clientWidth);
        top = Math.max(0, (window.innerHeight - h) / 2);
        st.style.top = `${top}px`;
        el.style.height = `${h + dist}px`;
      } else {
        dist = 0; el.style.height = ""; tr.style.transform = ""; st.style.top = "";
      }
      on();
    };
    const ro = new ResizeObserver(size);
    ro.observe(tr);
    window.addEventListener("resize", size);
    window.addEventListener("scroll", on, { passive: true });
    vw.addEventListener("scroll", on, { passive: true });
    pinned.addEventListener("change", size);
    size();
    return () => { alive = false; ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("resize", size); window.removeEventListener("scroll", on); vw.removeEventListener("scroll", on); pinned.removeEventListener("change", size); };
  }, []);
  return (
    <section ref={root} className="m-section mh-rail">
      <div ref={stage} className="mh-rail-stage">
        <Grid className="mh-rail-head">
          <h2 className="m-h" style={at("1 / span 3")}>Selected work</h2>
          <p className="mh-rail-count" style={at("4 / span 3")} aria-hidden>
            <span>{String(now + 1).padStart(2, "0")}</span> / {String(WORK.length).padStart(2, "0")}
            <i className="mh-rail-bar"><b /></i>
          </p>
          <a href="#/work" onClick={go("#/work")} className="mh-all m-link" style={at("10 / span 3")}>All work</a>
        </Grid>
        <div ref={view} className="mh-rail-view">
          <div ref={track} className="mh-rail-track">
            {WORK.map((p) => (
              <a key={p.slug} {...toWork(p)} className="mh-tile mh-rail-card" style={{ "--ar": SHAPE[p.slug] || 1 }}>
                <span className="mh-art">
                  <CardArt p={p} />
                </span>
                <span className="mh-tile-name m-h">{p.name.replace(" Case Study", "")}</span>
                <span className="mh-tile-line m-grey">{p.tagline}</span>
                <Tags tags={p.tags} className="mh-tile-tags" />
              </a>
            ))}
            <a href="#/work" onClick={go("#/work")} className="mh-rail-end">
              <span>See all work</span>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

// Off the clock, after justinschueler.com: clicking my name opens a board on top of the page. My
// photos as polaroid piles that fan out on hover, the book I'm reading, a clock on San Francisco time
// and my links. The book, clock and links can be picked up and moved.
const Draggable = ({ x, y, r, z, front, className = "", children, label }) => {
  const el = useRef(null), at = useRef({ x: 0, y: 0 }), start = useRef(null);
  const down = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.current.setPointerCapture(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY, x: at.current.x, y: at.current.y, moved: false };
    front(el.current);
    el.current.classList.add("is-held");
  };
  const move = (e) => {
    const s = start.current; if (!s) return;
    const dx = e.clientX - s.px, dy = e.clientY - s.py;
    if (Math.abs(dx) + Math.abs(dy) > 3) s.moved = true;
    at.current = { x: s.x + dx, y: s.y + dy };
    el.current.style.translate = `${at.current.x}px ${at.current.y}px`;
  };
  const up = () => { start.current = null; el.current?.classList.remove("is-held"); };
  return (
    <div ref={el} data-board-item aria-label={label} className={`board-item ${className}`} style={{ left: `${x}%`, top: `${y}%`, "--r": `${r}deg`, zIndex: z }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
>
      {children}
    </div>
  );
};

// an abstract clock on San Francisco time, a Bauhaus print in five colours: the face is cut into
// blocks, quarter circles, a half ring, a triangle and a few loose dots, with slim navy hands on top
// and a red seconds hand. No numbers; the blocks are the quarters of the hour.
const B = { navy: "#14193B", blue: "#244B93", gold: "#E8A93F", red: "#D2463A", paper: "#FBF8F2", teal: "#6AA2A6", blush: "#F3D3BD" };
const Clock = () => {
  const [t, setT] = useState(() => new Date());
  useLayoutEffect(() => { const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  const p = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", second: "numeric", hour12: false, timeZone: "America/Los_Angeles" }).formatToParts(t);
  const v = (k) => +p.find((q) => q.type === k).value;
  const h = v("hour") % 12, m = v("minute"), sec = v("second");
  return (
    <svg viewBox="0 0 100 100" className="board-clock-face" aria-label="San Francisco time">
      <defs><clipPath id="clock-round"><circle cx="50" cy="50" r="48" /></clipPath></defs>
      <g clipPath="url(#clock-round)">
        {/* the four quarters */}
        <rect x="0" y="0" width="50" height="50" fill={B.blue} />
        <rect x="50" y="0" width="50" height="50" fill={B.gold} />
        <rect x="0" y="50" width="50" height="50" fill={B.red} />
        <rect x="50" y="50" width="50" height="50" fill={B.navy} />
        <rect x="0" y="0" width="13" height="100" fill={B.navy} />
        {/* paper half disc in the top left, a red quarter circle in the top right */}
        <path d="M50 50H20A30 30 0 0 1 50 20Z" fill={B.paper} />
        <path d="M50 50V18A32 32 0 0 1 82 50Z" fill={B.red} />
        {/* bottom left: a blue half ring around a paper centre */}
        <path d="M50 50H26A24 24 0 0 0 50 74Z" fill={B.blue} />
        <path d="M50 50H34A16 16 0 0 0 50 66Z" fill={B.paper} />
        {/* bottom right: a gold wedge, a paper triangle and a navy one */}
        <path d="M50 50H64L50 80Z" fill={B.gold} />
        <path d="M58 50 72 50 56 78Z" fill={B.paper} />
        <path d="M72 50 86 50 80 66Z" fill={B.navy} />
        <rect x="64" y="50" width="22" height="2.4" fill={B.gold} />
        {/* loose dots */}
        <circle cx="30" cy="34" r="8" fill={B.red} />
        <circle cx="42" cy="26" r="2.4" fill={B.navy} />
        <circle cx="30" cy="78" r="8.5" fill={B.gold} />
        <circle cx="16" cy="66" r="4.6" fill={B.teal} />
        <circle cx="40" cy="88" r="2.2" fill={B.navy} />
        <circle cx="78" cy="78" r="4.6" fill={B.blush} />
      </g>
      {/* slim tapered hands, then a thin red seconds hand */}
      <path d="M48.6 51.5 50 30 51.4 51.5Z" fill={B.navy} transform={`rotate(${h * 30 + m / 2} 50 50)`} />
      <path d="M49 52 50 12 51 52Z" fill={B.navy} transform={`rotate(${m * 6 + sec / 10} 50 50)`} />
      <line x1="50" y1="56" x2="50" y2="10" stroke={B.red} strokeWidth=".9" strokeLinecap="round" transform={`rotate(${sec * 6} 50 50)`} />
      <circle cx="50" cy="50" r="4.4" fill={B.gold} stroke={B.navy} strokeWidth="2.2" />
    </svg>
  );
};

const OffTheClock = ({ open, onClose }) => {
  const panel = useRef(null), top = useRef(40);
  const front = (node) => { node.style.zIndex = ++top.current; };
  useLayoutEffect(() => {
    if (!open) return;
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    document.documentElement.classList.add("board-open");
    // everything is tossed onto the board one after another, out of a soft blur
    const items = panel.current.querySelectorAll("[data-board-item]");
    const tw = G.fromTo(items, { opacity: 0, scale: 0.86, y: 30, filter: "blur(6px)" },
      { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "back.out(1.4)", stagger: { each: 0.05, from: "random" }, clearProps: "filter,transform" });
    return () => { window.removeEventListener("keydown", key); document.documentElement.classList.remove("board-open"); tw.kill(); };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="board-veil" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Off the clock" className="board">
        <div className="board-head"><p>Off the clock</p><p className="board-where">San Francisco, CA</p></div>
        <div className="board-field">
          {/* the photos as they were: polaroid piles that fan out when you point at one */}
          <div className="board-piles">
            {PILES.map((pile) => <Pile key={pile.label} pile={pile} />)}
          </div>
          <Draggable x={78} y={2} r={-6} z={20} front={front} className="board-book" label="Reading: The Midnight Library">
            <img src={bookCover} alt="The Midnight Library by Matt Haig" draggable={false} />
          </Draggable>
          <Draggable x={77} y={45} r={0} z={21} front={front} className="board-clock" label="Clock"><Clock /></Draggable>
          <Draggable x={76} y={80} r={-3} z={23} front={front} className="board-links" label="Links">
            {socials.filter((s) => s.label !== "Email").map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} data-brand={s.label} onPointerDown={(e) => e.stopPropagation()} className="no-red"><SocialIcon kind={s.label} /></a>
            ))}
          </Draggable>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="board-close no-red">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </div>,
    document.body
  );
};

// the comics, products, paintings and more that shaped how I see things. Import each picture at the
// top and add it here, e.g. { src: someImport, title: "Calvin and Hobbes", note: "Comics" }.
// The section stays hidden until there's at least one.
const INFLUENCES = [];


// a link marked with a highlighter stroke; hovering it (or tabbing to it) pops up a little browser window
// showing the site. The preview is a screenshot, so it opens instantly and never trips over a site that
// refuses to be framed.
// the window is centred over the word, then nudged sideways so it never runs off either edge of the screen
const fitPeek = (e) => {
  const a = e.currentTarget, peek = a.querySelector(".hl-peek");
  if (!peek) return;
  const r = a.getBoundingClientRect(), w = peek.offsetWidth, pad = 16;
  const vw = document.documentElement.clientWidth, mid = r.left + r.width / 2;
  const lo = pad + w / 2, hi = vw - pad - w / 2;
  const centre = hi < lo ? vw / 2 : Math.min(Math.max(mid, lo), hi);
  const shift = centre - mid;
  a.style.setProperty("--peek-x", `${Math.round(shift)}px`);
  // and it opens under the word when there isn't room for it above
  a.classList.toggle("peek-below", r.top - peek.offsetHeight - 12 < pad);
};

const PeekLink = ({ href, shot, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="hl-link no-red" onPointerEnter={fitPeek} onFocus={fitPeek}>
    <span className="hl-mark">{children}</span>
    <span className="hl-peek" aria-hidden>
      <span className="hl-peek-bar"><i /><i /><i /><span className="hl-peek-url">{href.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span></span>
      <img src={shot} alt="" loading="lazy" draggable={false} />
      <span className="hl-peek-go">Visit the live site<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg></span>
    </span>
  </a>
);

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

// The opening: an intro that takes over the first screen and holds there while you scroll through
// it. The statement sits centred in the header serif, its lines sliding up as the page arrives.
// Scrolling drives the rest (--p, 0 to 1, over the intro's run): pastel highlighter strokes sweep
// behind "care" and then "intention"; the statement eases back; and the closing line fills in word
// by word. Then the page carries on into About.
const CLOSER = "always starting from the people who'll use them.".split(" ");
const useIntroReady = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dead = false;
    const loaderGone = () => new Promise((r) => { const check = () => (document.querySelector(".pencil-loader") ? requestAnimationFrame(check) : r()); check(); });
    (getSettled() || Promise.resolve()).then(() => document.fonts.ready).then(loaderGone).then(() => !dead && setReady(true));
    return () => { dead = true; };
  }, []);
  return ready;
};
const Intro = ({ top }) => {
  const root = useRef(null);
  const ready = useIntroReady();
  useEffect(() => {
    const el = root.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.style.setProperty("--p", 1); return; }
    let raf = 0;
    const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)));
        el.style.setProperty("--p", p.toFixed(4));
        el.style.setProperty("--hl1", seg(p, 0.06, 0.26).toFixed(3));
        el.style.setProperty("--hl2", seg(p, 0.22, 0.42).toFixed(3));
        el.style.setProperty("--fill", seg(p, 0.4, 0.78).toFixed(3));
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section ref={root} className={`hx${ready ? " is-in" : ""}`} aria-label="Introduction">
      <div className="hx-stage">
        <div className="hx-top">{top}</div>
        <div className="hx-copy">
          <p className="hx-say" aria-label="building products with care and intention, always starting from the people who'll use them.">
            <span className="hx-line" style={{ "--l": 0 }} aria-hidden><span>building products</span></span>
            <span className="hx-line" style={{ "--l": 1 }} aria-hidden><span>with <em className="hx-hl" style={{ "--c": "#f7b9cc", "--h": "var(--hl1, 0)" }}>care</em> and <em className="hx-hl" style={{ "--c": "#cdbdf5", "--h": "var(--hl2, 0)" }}>intention,</em></span></span>
          </p>
          <p className="hx-closer" aria-hidden style={{ "--n": CLOSER.length }}>
            {CLOSER.map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}
          </p>
        </div>
        <div className="hx-foot">
          <div className="mh-now">
            <p className="mh-now-label">Now</p>
            <p className="mh-now-text">Founding product engineer at <PeekLink href="https://app.joydrop.me/joydrop-moments" shot={joyShot}>Joydrop</PeekLink>, building the app across web and iOS.</p>
          </div>
          <p className="hx-cue" aria-hidden>Scroll<i /></p>
          <div className="mh-wop"><WopBadge /></div>
        </div>
      </div>
    </section>
  );
};

export default function About() {
  const root = useRef(null), clock = useRef(null);
  const [board, setBoard] = useState(false);
  useBlurIn(root);
  // closing the board just closes it; the page underneath stays as it was
  const closeBoard = useCallback(() => setBoard(false), []);
  const openBoard = () => { setBoard(true); play("tap", false, 0.35); };
  useClock(clock);
  return (
    <main ref={root} className="case-mother home mh">
      <h1 className="sr-only">Ritika Joshi, product engineer</h1>
      {/* the intro takes the first screen; my name (it opens Off the clock) and my local time ride along the top of it */}
      <Intro top={
        <Grid className="mh-top">
          <button type="button" onClick={openBoard} className="home-top-who no-red" aria-haspopup="dialog" style={at("1 / span 6")}>
            <span className="home-top-name">Ritika Joshi<img src={galMe} alt="" aria-hidden className="home-top-face" /></span>
            <span className="home-top-role">Product Engineer</span>
          </button>
          <p className="home-top-time mh-time" style={at("7 / span 6")}><span ref={clock} /> PT</p>
        </Grid>
      } />

      <Section title="About" col="4 / span 5">
        <div data-blur className="m-body mh-story">
          <p>I grew up surrounded by color and stories: comics, pop culture, plays, the illustrated pages of my textbooks. Somewhere along the way, I started noticing the care that went into all of it, and fell in love with making things myself. I'm happiest when something I build makes someone's day a little easier.</p>
          <p>I love the problem solving behind a good experience: untangling what's confusing until it feels obvious, and having fun along the way. Every detail is a choice, and the care behind it is what people feel, even when they never see it.</p>
          <p>Making things is fundamental to who we are. It's how we make sense of the world, and how we show up for one another.</p>
          <p>Doing it in tech is a responsibility, because what we build reaches people we might never meet. So I strive to be intentional in my approach, and put my care into the experience.</p>
          <p className="m-grey">Before Joydrop I studied Computer Science at the University of Cincinnati, with co-ops at{" "}
            <Logo name="Kroger" src={logoKroger} h={16} href="https://apps.apple.com/us/app/kroger/id403901186" />,{" "}
            <Logo name="P&G" src={logoPg} h={20} href="https://us.pg.com/" />,{" "}
            <Logo name="BECO Ventures" src={logoBeco} h={19} href="https://beco-ventures.com/" /> in Singapore and{" "}
            <Logo name="Toyota" src={logoToyota} h={11} href="https://pressroom.toyota.com/facility/toyota-motor-manufacturing-kentucky/" />. <a href="#/resume" onClick={go("#/resume")} className="m-link">Full resume</a></p>
        </div>
      </Section>

      <WorkRail />

      {INFLUENCES.length > 0 && (
        <Section title="What shaped me">
          <ul className="home-influences">
            {INFLUENCES.map((f, i) => (
              <li key={f.src} data-blur data-delay={(i % 3) * 0.08}>
                <img src={f.src} alt={f.title} loading="lazy" />
                <p className="m-h">{f.title}</p>
                {f.note && <p className="m-grey">{f.note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* writing as posters in deep frames: each cover printed grainy black and white on paper, the
          title set under it like a film poster's credits; pointing at one brings its colour back */}
      <Section title="Writing">
        <ul className="mh-posters">
          {writing.map((w, i) => (
            <li key={w.link} data-blur data-delay={i * 0.08}>
              <a href={w.link} target="_blank" rel="noopener noreferrer" className="mh-poster no-red">
                <span className="mh-poster-frame">
                  <span className="mh-poster-paper">
                    <span className="mh-poster-art"><img src={w.image} alt="" loading="lazy" /></span>
                    <span className="mh-poster-credits">
                      <span className="mh-poster-n">{String(i + 1).padStart(2, "0")}</span>
                      <span className="mh-poster-title">{w.title}</span>
                      <span className="mh-poster-meta">{w.where} · {w.when}</span>
                    </span>
                  </span>
                </span>
                <span className="mh-poster-read m-grey">{w.read}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {/* off the clock: a way into the board, for anyone who scrolls past my name */}
      <Section title="Off the clock" col="4 / span 6">
        <button type="button" data-blur onClick={openBoard} className="home-board-link mh-board no-red">
          <span className="home-board-stack" aria-hidden>
            {[GALLERY[0][1], GALLERY[0][3], GALLERY[1][0]].map((g, i) => <img key={g.src} src={g.src} alt="" style={{ "--i": i }} />)}
          </span>
          <span>Photos, what I'm reading, and the time here. <span className="home-board-open">Open</span></span>
        </button>
      </Section>

      {/* to end on: connect four against Pip */}
      <Section title="A quick game" col="4 / span 9">
        <div data-blur className="mh-game"><Games /></div>
      </Section>

      <PageFoot />
      <OffTheClock open={board} onClose={closeBoard} />
    </main>
  );
}
