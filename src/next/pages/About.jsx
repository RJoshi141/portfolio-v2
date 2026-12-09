// Home (the About route, which the site opens on), after justinschueler.com: one narrow column, small
// confident type, very little of it. A short statement with the important words linked, my story
// folded away behind "More about me", four pieces of work as soft cards, a little writing, then
// photos in loose columns that drift at different speeds as you scroll, and a game to end on.
// Each section is headed in the same type as the text. One typeface, Inter, throughout.
import { Children, cloneElement, isValidElement, lazy, Suspense, useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { featured, selected } from "../../revamp/data/projects";
import { CardArt } from "./Work";
import { Footer, SocialIcon } from "../NextApp";
import { writing, socials } from "../../revamp/data/content";
import bookCover from "../../assets/gallery/book-midnight-library.jpg";
import { gsap as G, ScrollTrigger } from "../motion";
import { Roll, go, useClock, getSettled } from "../shared";
// the game loads on its own, once you reach it
const ConnectFour = lazy(() => import("../ConnectFour"));
import { play } from "../sound";

// one game to end on: connect four against Pip
const Games = () => (
  <>
    <h2 className="home-h">A quick game</h2>
    <Suspense fallback={<div className="game-box h-[30rem]" />}><ConnectFour /></Suspense>
  </>
);
import { gsap } from "../motion";


// gallery: one row of photos, all the same width (each keeps its own shape)
import galMe from "../../assets/gallery/me.jpg";
import joyShot from "../../assets/case-studies/joydrop/web-shot-feed.jpg";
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
// Writing: a loose gallery of cards, like a portfolio grid. Each column a different image height
// so it reads as a staggered wall; title underneath with the source and date in grey.
const SHAPES = ["aspect-[16/10]", "aspect-[4/5]", "aspect-square"];
const WritingList = () => (
  <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-10 items-start">
    {writing.map((w, i) => (
      <li key={w.link}>
        <a href={w.link} target="_blank" rel="noopener noreferrer" className="group block">
          <div className="overflow-hidden border border-[var(--line)]">
            <img src={w.image} alt="" loading="lazy" className={`w-full ${SHAPES[i % SHAPES.length]} object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]`} />
          </div>
          <h3 className="mt-3 text-[0.82rem] md:text-[0.86rem] font-medium leading-[1.55]">{w.title}</h3>
          <p className="text-[0.82rem] md:text-[0.86rem] leading-[1.55] text-[var(--muted)]">{w.where} · {w.when}</p>
        </a>
      </li>
    ))}
  </ul>
);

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

// the work as a carousel of soft cards: swipe or scroll sideways (each card snaps into place), or use
// the arrows; the next card peeks in from the right. Joydrop, Utter, Layer and Even lead, then the rest
// Bound closes the row. Even shows as a still, so the row stays calm.
const LEAD = ["joydrop", "utter", "layer", "even", "bound"];
const WORK = LEAD.map((slug) => [...featured, ...selected].find((p) => p.slug === slug)).filter(Boolean);
const WorkCards = () => {
  const track = useRef(null);
  const [at, setAt] = useState(0), [end, setEnd] = useState(false);
  const step = () => { const el = track.current, li = el?.children[0]; return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0) : 0; };
  const onScroll = () => {
    const el = track.current, w = step(); if (!w) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEnd(atEnd); setAt(atEnd ? WORK.length - 1 : Math.round(el.scrollLeft / w));
  };
  const move = (d) => { track.current.scrollBy({ left: d * step(), behavior: "smooth" }); play("tap", false, 0.35); };
  const arrow = (d, path, label, disabled) => (
    <button type="button" onClick={() => move(d)} disabled={disabled} aria-label={label} className="res-format home-arrow no-red">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={path} /></svg>
    </button>
  );
  return (
    <div className="home-carousel">
      <ul ref={track} onScroll={onScroll} className="home-track">
        {WORK.map((p, i) => (
          <li key={p.slug} data-blur data-delay={Math.min(i, 2) * 0.08}>
            <a {...toWork(p)} className="home-card group">
              <div className="home-card-art">{p.slug === "even" ? <img src={p.frame} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /> : <CardArt p={p} />}</div>
              <p className="home-card-name">{p.name.replace(" Case Study", "")}</p>
              <p className="home-card-line">{p.tagline}</p>
            </a>
          </li>
        ))}
      </ul>
      <div className="home-carousel-bar">
        <span className="home-count">{String(at + 1).padStart(2, "0")} / {String(WORK.length).padStart(2, "0")}</span>
        <div className="flex gap-2">
          {arrow(-1, "M15 6l-6 6 6 6", "Previous project", at === 0)}
          {arrow(1, "M9 6l6 6-6 6", "Next project", end)}
        </div>
      </div>
    </div>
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

const link = (href, text) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>;

// a link marked with a highlighter stroke; hovering it (or tabbing to it) pops up a little browser window
// showing the site. The preview is a screenshot, so it opens instantly and never trips over a site that
// refuses to be framed.
const PeekLink = ({ href, shot, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="hl-link no-red">
    <span className="hl-mark">{children}</span>
    <span className="hl-peek" aria-hidden>
      <span className="hl-peek-bar"><i /><i /><i /><span className="hl-peek-url">{href.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span></span>
      <img src={shot} alt="" loading="lazy" draggable={false} />
      <span className="hl-peek-go">Visit the live site<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg></span>
    </span>
  </a>
);

export default function About() {
  const root = useRef(null), clock = useRef(null);
  const [board, setBoard] = useState(false);
  useBlurIn(root);
  // closing the board just closes it; the page underneath stays as it was
  const closeBoard = useCallback(() => setBoard(false), []);
  const openBoard = () => { setBoard(true); play("tap", false, 0.35); };
  useClock(clock);
  const [more, setMore] = useState(false);
  return (
    <main ref={root} className="case-drop home px-5 md:px-10 pt-14 md:pt-20">
      <h1 className="sr-only">Ritika Joshi, product engineer</h1>
      <div className="home-col">
        {/* the page's own header, inside the column like Justin's: who on the left, my local time
            on the right (the site header steps aside on this page) */}
        <header data-blur className="home-top">
          {/* my name opens Off the clock; pointing at it brings out a little photo of me */}
          <button type="button" onClick={openBoard} className="home-top-who no-red" aria-haspopup="dialog">
            <span className="home-top-name">Ritika Joshi<img src={galMe} alt="" aria-hidden className="home-top-face" /></span>
            <span className="home-top-role">Product Engineer</span>
          </button>
          <p className="home-top-time"><span className="home-dot" aria-hidden /><span ref={clock} /> PT</p>
        </header>

        {/* the statement: who, in three lines, with the places linked */}
        <section className="home-lead">
          <p data-words><Words>I build products with care and intention, always starting from the people who'll use them.</Words></p>
          <p data-words><Words>I'm the founding product engineer at <PeekLink href="https://app.joydrop.me/joydrop-moments" shot={joyShot}>Joydrop</PeekLink>, building the app across web and iOS.</Words></p>
          <button type="button" data-blur data-delay="0.4" onClick={() => setMore((v) => !v)} aria-expanded={more} className="home-more no-red">
            {more ? "Less" : "More about me"}
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
          </button>
          <div className={`home-story ${more ? "is-open" : ""}`} inert={!more}>
            <div>
              <p>Color and stories found me early: comics, pop culture, plays, even the lessons in a textbook. Somewhere in all that wonder, I started noticing the care behind them and fell for the process of creating. It's most rewarding when it makes someone's life a little easier.</p>
              <p>I love the problem solving behind a good experience: untangling what's confusing until it feels obvious, and having fun along the way. Every detail is a choice, and the care behind it is what people feel, even when they never see it.</p>
              <p>Making things is fundamental to who we are. It's how we make sense of the world, and how we show up for one another.</p>
              <p>Doing it in tech is a responsibility, because what we build reaches people we might never meet. So I strive to be intentional in my approach, and put my care into the experience.</p>
              <p className="home-story-now">Before Joydrop I studied Computer Science at the University of Cincinnati, with co-ops at{" "}
                <Logo name="Kroger" src={logoKroger} h={16} href="https://apps.apple.com/us/app/kroger/id403901186" />,{" "}
                <Logo name="P&G" src={logoPg} h={20} href="https://us.pg.com/" />,{" "}
                <Logo name="BECO Ventures" src={logoBeco} h={19} href="https://beco-ventures.com/" /> in Singapore and{" "}
                <Logo name="Toyota" src={logoToyota} h={11} href="https://pressroom.toyota.com/facility/toyota-motor-manufacturing-kentucky/" />. <a href="#/resume" onClick={go("#/resume")}>Full resume</a></p>
            </div>
          </div>
        </section>

        <section className="home-block">
          <h2 data-blur className="home-h">Selected work</h2>
          <WorkCards />
          <a data-blur href="#/work" onClick={go("#/work")} className="home-all"><Roll>All work</Roll></a>
        </section>

        {INFLUENCES.length > 0 && (
          <section className="home-block">
            <h2 data-blur className="home-h">What shaped me</h2>
            <ul className="home-influences">
              {INFLUENCES.map((f, i) => (
                <li key={f.src} data-blur data-delay={(i % 3) * 0.08}>
                  <img src={f.src} alt={f.title} loading="lazy" />
                  <p className="home-card-name">{f.title}</p>
                  {f.note && <p className="home-card-line">{f.note}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="home-block">
          <h2 data-blur className="home-h">Writing</h2>
          <ul className="home-writing">
            {writing.map((w) => (
              <li key={w.link} data-blur>
                {/* each piece with its cover, so the section reads like the work cards above */}
                <a href={w.link} target="_blank" rel="noopener noreferrer" className="home-article">
                  <span className="home-article-art"><img src={w.image} alt="" loading="lazy" /></span>
                  <span className="min-w-0">
                    <span className="home-article-title">{w.title}</span>
                    <span className="home-article-meta">{w.where} · {w.when} · {w.read}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* off the clock: a way into the board, for anyone who scrolls past my name */}
      <section className="home-block home-col">
        <h2 data-blur className="home-h">Off the clock</h2>
        <button type="button" data-blur onClick={openBoard} className="home-board-link no-red">
          <span className="home-board-stack" aria-hidden>
            {[GALLERY[0][1], GALLERY[0][3], GALLERY[1][0]].map((g, i) => <img key={g.src} src={g.src} alt="" style={{ "--i": i }} />)}
          </span>
          <span>Photos, what I'm reading, and the time here. <span className="home-board-open">Open</span></span>
        </button>
      </section>

      {/* to end on: connect four against Pip */}
      <section className="home-block home-col">
        <Games />
      </section>
      <div className="home-col"><Footer /></div>
      <OffTheClock open={board} onClose={closeBoard} />
    </main>
  );
}
