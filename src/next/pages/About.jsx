// Home (the About route, which the site opens on), laid out like the case studies after
// motherdesign.com: a 12-column grid, two type sizes. My name and local time across the top, the
// statement at 60px, then sections that each open on a hairline with the name in columns 1 to 3:
// About, Selected work as a grid of tiles, Writing as rows, Off the clock, and a game to end on.
import { Children, cloneElement, isValidElement, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { featured, selected } from "../../revamp/data/projects";
import { CardArt } from "./Work";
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
// splits its text into words (inside links too), so each can come in on its own
const Words = ({ children }) => {
  let k = 0;
  const split = (node) => {
    if (typeof node === "string") return node.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : <span key={k++} className="bw">{w}</span>));
    if (isValidElement(node)) return cloneElement(node, { key: node.key ?? k++ }, ...[].concat(Children.toArray(node.props.children).flatMap(split)));
    return node;
  };
  return Children.toArray(children).flatMap(split);
};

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
const COLS = [["1 / span 6", "4 / 3"], ["7 / span 6", "4 / 3"], ["1 / span 4", "1 / 1"], ["5 / span 4", "1 / 1"], ["9 / span 4", "1 / 1"]];
const WorkGrid = () => (
  <Grid className="m-gap-sm mh-work">
    {WORK.map((p, i) => (
      <a key={p.slug} {...toWork(p)} data-blur data-delay={(i % 3) * 0.08} className="mh-tile" style={at(COLS[i][0])}>
        <span className="mh-art" style={{ aspectRatio: COLS[i][1] }}>
          {p.slug === "even" ? <img src={p.frame} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /> : <CardArt p={p} />}
        </span>
        <span className="mh-tile-name m-h">{p.name.replace(" Case Study", "")}</span>
        <span className="mh-tile-line m-grey">{p.tagline}</span>
      </a>
    ))}
  </Grid>
);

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

// little pictures set into the statement, at the size of the type:
// after "products", one ink mark per project, each handing a piece of itself on to the next, then
// doing its own little thing while it stays.
// Joydrop's umbrella turned up catching drops, Utter's orb with sound rings, Layer's dropper dripping,
// Even's hills with a dot on the route, Bound's book spines shifting along the shelf, Lumon's terminal typing, and
// Zoomies' dog running. Ink colour, so black on the light theme and light on the dark one.
const drop = (x, d) => <path key={x} d={`M${x} 2 C${x + 4} 8 ${x + 4} 12 ${x} 12 C${x - 4} 12 ${x - 4} 8 ${x} 2 Z`} style={{ animationDelay: `${d}s` }} />;
const MARKS = [
  ["Joydrop", <>
    <path transform="translate(0 100) scale(1 -1)" d="M8 54 A42 42 0 0 1 92 54 Q85 47 78 54 Q71 47 64 54 Q58 48 53 53 L53 80 Q53 90 44 90 Q36 90 36 82 L41 82 Q41 85 44 85 Q48 85 48 80 L48 53 Q43 48 36 54 Q29 47 22 54 Q15 47 8 54 Z" />
    <g className="say-bits bit-catch">{[[22, 0], [78, .3], [34, .55], [66, .8]].map(([x, d]) => drop(x, d))}</g>
  </>],
  ["Utter", <>
    <circle cx="50" cy="50" r="32" />
    <g className="say-bits bit-ring">{[0, .45, .9].map((d) => <circle key={d} cx="50" cy="50" r="32" style={{ animationDelay: `${d}s` }} />)}</g>
  </>],
  ["Layer", <>
    {/* a serum dropper, a drop swelling at its tip and falling */}
    <rect x="40" y="4" width="20" height="26" rx="10" />
    <rect x="35" y="27" width="30" height="8" rx="4" />
    <path d="M43 35 L57 35 L53.5 70 Q50 75 46.5 70 Z" />
    <g className="say-bits bit-drip"><path d="M50 73 C54 79 54 83 50 83 C46 83 46 79 50 73 Z" /></g>
  </>],
  ["Even", <>
    <path d="M4 82 Q14 70 24 56 Q34 40 40 40 Q46 40 54 52 Q60 30 70 30 Q80 30 88 56 Q93 70 96 82 Z" />
    <g className="say-bits bit-route"><circle r="4.5" /></g>
  </>],
  ["Bound", <>
    {/* three book spines on the ground line; while they stay they lean and shift along the shelf */}
    <g className="book book-a"><rect x="16" y="16" width="20" height="66" rx="3" /><rect x="16" y="26" width="20" height="3" className="book-band" /><rect x="16" y="68" width="20" height="3" className="book-band" /></g>
    <g className="book book-b"><rect x="40" y="26" width="17" height="56" rx="3" /><rect x="40" y="36" width="17" height="3" className="book-band" /></g>
    <g className="book book-c"><rect x="61" y="8" width="22" height="74" rx="3" /><rect x="61" y="20" width="22" height="3" className="book-band" /><rect x="61" y="64" width="22" height="3" className="book-band" /><rect x="61" y="70" width="22" height="3" className="book-band" /></g>
  </>],
  ["Lumon", <>
    <path d="M12 18 Q12 10 20 10 L80 10 Q88 10 88 18 L88 62 Q88 70 80 70 L57 70 L60 82 L72 82 Q76 82 76 86 L76 90 L24 90 L24 86 Q24 82 28 82 L40 82 L43 70 L20 70 Q12 70 12 62 Z" />
    <g className="say-bits bit-cursor"><rect x="22" y="22" width="12" height="4" rx="1" className="bit-line" /><rect x="22" y="32" width="26" height="4" rx="1" className="bit-line" style={{ animationDelay: ".25s" }} /><rect x="22" y="42" width="8" height="12" rx="1" className="bit-blink" /></g>
  </>],
  ["Zoomies", <g className="dog" transform="translate(22 14) scale(.78)">
    <g className="dog-body">
      <path className="dog-tail" d="M24 46 Q12 40 12 26" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <rect className="dog-leg dog-leg-a" x="25" y="54" width="8" height="24" rx="4" />
      <rect className="dog-leg dog-leg-b" x="36" y="54" width="8" height="24" rx="4" />
      <rect className="dog-leg dog-leg-b" x="60" y="54" width="8" height="24" rx="4" />
      <rect className="dog-leg dog-leg-a" x="70" y="54" width="8" height="24" rx="4" />
      <rect x="20" y="38" width="60" height="24" rx="12" />
      <circle cx="78" cy="34" r="14" />
      <rect x="84" y="34" width="15" height="10" rx="5" />
      <path className="dog-ear" d="M68 26 Q66 12 74 14 Q80 18 76 30 Z" />
    </g>
    <g className="say-bits bit-zoom">{[[-20, 34], [-26, 46], [-20, 58]].map(([x, y], k) => <rect key={y} x={x} y={y} width="12" height="4" rx="2" style={{ animationDelay: `${k * .12}s` }} />)}</g>
  </g>],
];
// how each mark becomes the next, planned so one ends where the next begins (all on a 100 x 100 box,
// the ground line at 82)
const GROUND = 82;
const TRANS = [
  { kind: "point", a: [50, 52], b: [50, 50], r: 9, s0: 0.22, start: 0.3 },  // Joydrop: the umbrella folds into the last drop it caught, which swells into Utter's orb
  { kind: "point", a: [50, 50], b: [50, 78], r: 6, s0: 0.1, reveal: true }, // Utter: the orb shrinks to a drop, slides to where the dropper's tip will be, and the dropper grows up out of it
  { kind: "drip", from: [50, 78] },  // Layer: the dropper lifts away, its drop falls to the ground and splats, Even's hills rise there
  { kind: "ground" },                // Even: the hills sink into the ground, three books rise out of it
  { kind: "push" },                  // Bound: the books slide on to the side, pushing Lumon's terminal in after them
  { kind: "zoom", at: [50, 40] },    // Lumon: the screen falls away as the dog runs out of it, toward you
  { kind: "dash" },                  // Zoomies: the dog dashes off, the umbrella springs up from below to catch the next drop
];
const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const scaleAt = (x, y, s) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;
const MorphMark = () => {
  const groups = useRef([]), outers = useRef([]), piece = useRef(null), clipC = useRef(null), clipR = useRef(null);
  const [name, setName] = useState(MARKS[0][0]);
  useEffect(() => {
    const g = groups.current, o = outers.current, pc = piece.current, cc = clipC.current, cr = clipR.current;
    // each mark is an inner group (moved and scaled) inside an outer one that stays put and holds
    // the clip, so the clip stays fixed to the box while the drawing moves through it
    const show = (k, on) => { o[k].style.display = on ? "" : "none"; };
    const outer = (el) => o[g.indexOf(el)];
    const tf = (el, v) => (v ? el.setAttribute("transform", v) : el.removeAttribute("transform"));
    const op = (el, v) => { el.style.opacity = v; };
    const clip = (el, which) => (which ? outer(el).setAttribute("clip-path", `url(#say-clip-${which})`) : outer(el).removeAttribute("clip-path"));
    const box = (h) => { cr.setAttribute("height", h + 30); }; // the clip runs from y -30 down to h
    const dot = (x, y, r, sx = 1, sy = 1) => { pc.setAttribute("transform", `translate(${x} ${y}) scale(${sx} ${sy})`); pc.setAttribute("r", Math.max(0, r).toFixed(2)); };
    g.forEach((_, k) => show(k, k === 0));
    g[0].classList.add("is-live");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // one frame of the change from A to B, p from 0 to 1
    const frame = (t, A, B, p) => {
      if (t.kind === "point") {
        const [ax, ay] = t.a, [bx, by] = t.b;
        const pa = seg(p, 0, 0.42);
        tf(A, scaleAt(ax, ay, 1 - easeIn(pa))); op(A, 1 - seg(p, 0.28, 0.42));
        const grow = easeOut(seg(p, 0.12, 0.38)), mv = seg(p, 0.38, 0.62), m = easeInOut(mv), str = Math.sin(Math.PI * mv);
        const pb = seg(p, t.start ?? 0.5, 1);
        dot(ax + (bx - ax) * m, ay + (by - ay) * m, t.r * grow * (1 - seg(p, 0.58, 0.72)), 1 - str * 0.25, 1 + str * 0.5);
        tf(B, scaleAt(bx, by, t.s0 + (1 - t.s0) * backOut(pb))); op(B, pb > 0 ? 1 : 0);
        if (t.reveal) { cc.setAttribute("cx", bx); cc.setAttribute("cy", by); cc.setAttribute("r", (t.r + 140 * easeOut(pb)).toFixed(2)); clip(B, pb < 1 ? "c" : null); }
      } else if (t.kind === "drip") {
        const [fx, fy] = t.from;
        const up = seg(p, 0, 0.4);
        tf(A, `translate(0 ${-70 * easeIn(up)})`); op(A, 1 - seg(p, 0.2, 0.4));
        const fall = seg(p, 0.08, 0.42), splat = seg(p, 0.42, 0.52), gone = seg(p, 0.52, 0.64);
        const y = fy + (GROUND - 3 - fy) * easeIn(fall);
        dot(fx, y, 4.5 * (1 - gone), 1 + splat * 1.6 - fall * 0.15 * (1 - splat), 1 + fall * 0.35 * (1 - splat) - splat * 0.7);
        const pb = seg(p, 0.44, 1);
        box(GROUND); clip(B, "r");
        tf(B, `translate(0 ${70 * (1 - backOut(pb))})`); op(B, pb > 0 ? 1 : 0);
      } else if (t.kind === "ground") {
        box(GROUND); clip(A, "r"); clip(B, "r");
        tf(A, `translate(0 ${75 * easeIn(seg(p, 0, 0.4))})`);
        const pb = seg(p, 0.22, 1);
        tf(B, `translate(0 ${80 * (1 - backOut(pb))})`); op(B, pb > 0 ? 1 : 0);
      } else if (t.kind === "push") {
        box(100); clip(A, "r"); clip(B, "r"); fade(A, true); fade(B, true);
        const e = easeInOut(seg(p, 0, 0.75)), pb = seg(p, 0.08, 1);
        tf(A, `translate(${-110 * e} 0)`);
        tf(B, `translate(${110 * (1 - backOut(pb))} 0)`); op(B, 1);
      } else if (t.kind === "zoom") {
        const [zx, zy] = t.at, pa = seg(p, 0.1, 0.55), pb = seg(p, 0.15, 1);
        tf(A, scaleAt(zx, zy, 1 - 0.45 * easeIn(pa))); op(A, 1 - pa);
        tf(B, scaleAt(zx, zy, 0.12 + 0.88 * backOut(pb))); op(B, pb > 0 ? 1 : 0);
      } else if (t.kind === "dash") {
        // the dog fades away as it runs off
        box(100); clip(A, "r"); clip(B, "r");
        const run = seg(p, 0, 0.45);
        tf(A, `translate(${55 * easeIn(run)} 0)`); op(A, 1 - easeOut(run));
        const pb = seg(p, 0.35, 1);
        tf(B, `translate(0 ${80 * (1 - backOut(pb))})`); op(B, pb > 0 ? 1 : 0);
      }
    };
    // soft edges for the sideways moves, so a mark fades out at the side instead of being cut off
    const fade = (el, on) => (on ? outer(el).setAttribute("mask", "url(#say-fade)") : outer(el).removeAttribute("mask"));
    const settle = (el) => { tf(el, null); op(el, ""); clip(el, null); fade(el, false); };

    let i = 0, raf = 0, t0 = 0;
    const HOLD = 1700, T = 1100;
    const step = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      if (t > HOLD) {
        const p = Math.min(1, (t - HOLD) / T), j = (i + 1) % MARKS.length;
        if (g[i].classList.contains("is-live")) { g[i].classList.remove("is-live"); op(g[j], 0); show(j, true); g[j].classList.add("is-live"); setName(MARKS[j][0]); }
        frame(TRANS[i], g[i], g[j], p);
        if (p === 1) { show(i, false); settle(g[i]); settle(g[j]); dot(0, 0, 0); i = j; t0 = now; }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <a href="#/work" onClick={go("#/work")} className="say-mark no-red" aria-label="See the work" title={name}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs>
          <clipPath id="say-clip-c"><circle ref={clipC} r="140" cx="50" cy="50" /></clipPath>
          <clipPath id="say-clip-r"><rect ref={clipR} x="-6" y="-30" width="112" height="100" /></clipPath>
          <linearGradient id="say-fade-g" x1="0" x2="100" y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" /><stop offset=".16" stopColor="#fff" /><stop offset=".7" stopColor="#fff" /><stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id="say-fade" maskUnits="userSpaceOnUse" x="-10" y="-40" width="120" height="180"><rect x="-10" y="-40" width="120" height="180" fill="url(#say-fade-g)" /></mask>
        </defs>
        {MARKS.map(([n, art], k) => (
          <g key={n} ref={(el) => { outers.current[k] = el; }}><g ref={(el) => { groups.current[k] = el; }} className="say-shape">{art}</g></g>
        ))}
        <circle ref={piece} r="0" />
      </svg>
    </a>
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
      {/* across the top: who on the left (my name opens Off the clock), my local time on the right */}
      <Grid className="mh-top">
        <button type="button" data-blur onClick={openBoard} className="home-top-who no-red" aria-haspopup="dialog" style={at("1 / span 6")}>
          <span className="home-top-name">Ritika Joshi<img src={galMe} alt="" aria-hidden className="home-top-face" /></span>
          <span className="home-top-role">Product Engineer</span>
        </button>
        <p data-blur className="home-top-time mh-time" style={at("7 / span 6")}><span ref={clock} /> PT</p>
      </Grid>

      {/* the statement across the top; under it one row: the "Now" note on the left, the badge on the right */}
      <Grid className="mh-lead">
        <p data-words className="mh-say" style={at("1 / span 11")}><Words>I build products <span className="say-pic"><MorphMark /></span> with <em className="say-em">care</em> and <em className="say-em">intention,</em> always starting from the people who'll use them.</Words></p>
      </Grid>
      <Grid className="mh-foot">
        <div className="mh-now" style={at("1 / span 4")}>
          <p data-blur className="mh-now-label">Now</p>
          <p data-words className="mh-now-text"><Words>Founding product engineer at <PeekLink href="https://app.joydrop.me/joydrop-moments" shot={joyShot}>Joydrop</PeekLink>, building the app across web and iOS.</Words></p>
        </div>
        <div data-blur className="mh-wop" style={at("12 / span 1")}><WopBadge /></div>
      </Grid>

      <Section title="About" col="4 / span 5">
        <div data-blur className="m-body mh-story">
          <p>Color and stories found me early: comics, pop culture, plays, even the lessons in a textbook. Somewhere in all that wonder, I started noticing the care behind them and fell for the process of creating. It's most rewarding when it makes someone's life a little easier.</p>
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

      <section className="m-section">
        <Grid>
          <h2 className="m-h" style={at("1 / span 3")}>Selected work</h2>
          <a href="#/work" onClick={go("#/work")} className="mh-all m-link" style={at("10 / span 3")}>All work</a>
        </Grid>
        <WorkGrid />
      </section>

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
