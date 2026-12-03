// The site: smooth velocity scroll (Lenis + GSAP), pages that slide in from the right,
// ink headings and Pip's loading screen. Served at /portfolio-v2/; the version before
// it lives on at /portfolio-v2/previous/.
import { useCallback, useEffect, useRef, useState, createContext, useContext, lazy, Suspense } from "react";
import { flushSync } from "react-dom";
import Lenis from "lenis";
import { gsap, ScrollTrigger, SplitText, makeInk } from "./motion";
import { findProject, featured, selected } from "../revamp/data/projects";
import { socials } from "../revamp/data/content";
import { Roll, go, useClock, setSettled, GridLines } from "./shared";
import Work from "./pages/Work";
import About from "./pages/About";
import Resume from "./pages/Resume";
import Contact from "./pages/Contact";
import "../styles/themeToggle.css";
import Case from "./pages/Case";
import CaseDrop from "./pages/CaseDrop";
// the little glass bot along the bottom edge; lazy, so three.js loads after the page
const Bot = lazy(() => import("./bot/Bot"));
import NameLoader from "./NameLoader"; // initials opening into my name as the site loads (SignatureLoader.jsx is the older one)
import { play, setSound, soundOn, onSound } from "./sound";
import Booking from "./Booking";

const parse = () => {
  const [, page = "", slug = ""] = window.location.hash.replace(/^#/, "").split("/");
  // no home page any more: the site opens on the works
  return { page: page || "work", slug };
};
export const LenisCtx = createContext(null);
export const useLenis = () => useContext(LenisCtx);

// ---------------------------------------------------------------- nav
import resumeGlass from "../assets/nav/resume-glass.svg";
import workGlass from "../assets/nav/work-glass.svg";
import aboutGlass from "../assets/nav/about-glass.svg";
import contactGlass from "../assets/nav/contact-glass.svg";
import contactGlassDark from "../assets/nav/contact-glass-dark.svg";
import workGlassDark from "../assets/nav/work-glass-dark.svg";
import mePhoto from "../assets/gallery/me.jpg";
import resumeGlassDark from "../assets/nav/resume-glass-dark.svg";
import settingsGlassDark from "../assets/nav/settings-glass-dark.svg";
const NAV_ICON = { work: workGlass, about: aboutGlass, resume: resumeGlass, contact: contactGlass };
// the dock's own two-tone glass icons: a white-to-deep back shape and a pale tinted front, one hue per page
import workColor from "../assets/nav/work-color.svg";
import aboutColor from "../assets/nav/about-color.svg";
import resumeColor from "../assets/nav/resume-color.svg";
import contactColor from "../assets/nav/contact-color.svg";
const DOCK_ICON = { work: workColor, about: aboutColor, resume: resumeColor, contact: contactColor };
const DOCK_LABEL = { work: "Work", about: "About Me", resume: "Resume", contact: "Contact" };
// each page has its own colour, used for its label and the dot under the current page
const DOCK_TONE = {
  work:    { ink: "#E0603E" },
  about:   { ink: "#7A5CE6" },
  resume:  { ink: "#2E9E62" },
  contact: { ink: "#3D8FDB" },
};

// The nav: a soft grey pill at the bottom with the four pages as dark glass icons and a
// settings button at the end. The page under the pointer gets its name above it; the page you're on
// sits on a soft white circle. Settings opens a
// small card above the pill: Theme (light, follow the system, or dark) and Sound (click sounds on or off).
const SunIcon = () => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" /></svg>);
const ScreenIcon = () => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M12 16v4M8 20h8" /></svg>);
const MoonIcon = () => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>);
const SpeakerIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9.5h3l4-3.5v12l-4-3.5H4z" />
    {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
  </svg>
);
// the pages as dark glass icons: a dark shape behind a frosted light one, with a white shine on top
const GLASS_ICON = (src) => <img src={src} alt="" width="22" height="22" draggable={false} />;
const PAGE_ICON = {
  work: GLASS_ICON(workGlassDark),
  // About is me: my photo in a small circle, first in the nav
  about: <img src={mePhoto} alt="" width="30" height="30" draggable={false} className="nav-me" />,
  resume: GLASS_ICON(resumeGlassDark),
  contact: GLASS_ICON(contactGlassDark),
};

const Settings = ({ open, setOpen, theme, setTheme }) => {
  const [sound, set] = useState(soundOn);
  useEffect(() => onSound(set), []);
  const card = useRef(null);
  // closes on Esc or a click anywhere outside it
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === "Escape" && setOpen(false);
    const down = (e) => { if (!e.target.closest?.(".nav-pop, .nav-settings")) setOpen(false); };
    window.addEventListener("keydown", key); window.addEventListener("pointerdown", down);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", down); };
  }, [open, setOpen]);
  const opt = (on, label, icon, onClick, disabled) => (
    <button type="button" role="radio" aria-checked={on} aria-label={label} title={disabled ? `${label}: coming soon` : label} disabled={disabled}
      onClick={onClick} className={`seg-opt no-red ${on ? "is-on" : ""}`}>{icon}</button>
  );
  return (
    <div ref={card} role="dialog" aria-label="Settings" className={`nav-pop ${open ? "is-open" : ""}`} inert={!open}>
      <div className="nav-pop-row">
        <span>Theme</span>
        <div role="radiogroup" aria-label="Theme" className="seg">
          {opt(theme === "light", "Light", <SunIcon />, () => setTheme("light"))}
          {opt(theme === "system", "System", <ScreenIcon />, () => setTheme("system"))}
          {opt(theme === "dark", "Dark", <MoonIcon />, () => setTheme("dark"))}
        </div>
      </div>
      <div className="nav-pop-row">
        <span>Sound</span>
        <div role="radiogroup" aria-label="Sound" className="seg">
          {opt(sound, "Sound on", <SpeakerIcon />, () => { if (sound) return; setSound(true); play("toggle-on", false, 0.4); })}
          {opt(!sound, "Sound off", <SpeakerIcon off />, () => { if (!sound) return; play("toggle-off", true, 0.4); setSound(false); })}
        </div>
      </div>
    </div>
  );
};

const Dock = ({ route, theme, setTheme }) => {
  const [hover, setHover] = useState(-1);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const items = COLS.flat();
  // slides away while scrolling down, springs back up (with a small overshoot) on the way up
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, d = y - last;
      last = y;
      if (Math.abs(d) < 3) return;
      const hide = d > 0 && y > 80;
      setHidden(hide);
      if (hide) setOpen(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <nav aria-label="Site" className="fixed bottom-8 md:bottom-12 left-1/2 z-[100]"
      style={{ transform: `translate(-50%, ${hidden ? "calc(100% + 7rem)" : "0"})`, transition: hidden ? "transform .35s cubic-bezier(.5,0,.75,0)" : "transform .6s cubic-bezier(.34,1.56,.64,1)" }}>
      <Settings open={open} setOpen={setOpen} theme={theme} setTheme={setTheme} />
      <ul onMouseLeave={() => setHover(-1)} className="nav-pill">
        {items.map(([l, h, page], i) => {
          const on = route.page === page;
          return (
            <li key={l} className="relative" onMouseEnter={() => setHover(i)}>
              {/* label above the hovered button */}
              <span className={`pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-[0.85rem] font-medium text-[var(--bg)] transition-all duration-300 ${hover === i && !open ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-1.5 scale-90"}`}
                style={{ background: "var(--ink)", transitionTimingFunction: "cubic-bezier(.34,1.56,.64,1)" }}>{DOCK_LABEL[page] || l}</span>
              <a href={h} onClick={(e) => { play("tap", false, 0.45); go(h)(e); }} aria-label={l} aria-current={on ? "page" : undefined} className={`nav-btn no-red ${on ? "is-on" : ""}`}>
                {PAGE_ICON[page]}
              </a>
            </li>
          );
        })}
        <li className="nav-sep" aria-hidden />
        <li>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Settings" aria-expanded={open} className={`nav-btn nav-settings no-red ${open ? "is-on" : ""}`}>{GLASS_ICON(settingsGlassDark)}</button>
        </li>
      </ul>
    </nav>
  );
};
const WORK_COUNT = featured.length + selected.length;
// two short columns of links, after titarvl.framer.website
const COLS = [
  [["About", "#/about", "about"], ["Work", "#/work", "work"]],
  [["Resume", "#/resume", "resume"], ["Contact", "#/contact", "contact"]],
];
// Hovering a link pours a pill of ink under it. Moving to the next link, the pill springs across
// while a trailing drop lags behind; a goo filter melts the two together so the ink stretches
// and snaps like a blot instead of a hard box sliding. The link text inverts against the pill.
const Nav = ({ route, theme, setTheme }) => {
  const clock = useRef(null);
  useClock(clock);
  const navEl = useRef(null);
  const pill = useRef(null);
  const drop = useRef(null);
  const shown = useRef(false);
  const bar = useRef(null);
  const nameEl = useRef(null);

  // the name is plain text now (no ink loop)

  // tuck the header away while scrolling down, bring it back on the way up (always shown near the top)
  useEffect(() => {
    let last = window.scrollY, hidden = false;
    const onScroll = () => {
      const y = window.scrollY, d = y - last;
      last = y;
      if (Math.abs(d) < 2) return;
      // case studies keep the "← Work / Bound" bar in place the whole time
      const onCase = /^#\/work\/[^/]+/.test(window.location.hash);
      const hide = !onCase && y > 140 && d > 0;
      if (hide === hidden) return;
      hidden = hide;
      // desktop header always stays; only the phone header tucks away
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const over = (e) => {
    const n = navEl.current.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left - n.left, y = r.top - n.top, w = r.width, h = r.height;
    const dx = x + w / 2 - h / 2;
    // everything is SVG attributes (no transforms), so the shapes sit exactly on the link
    const full = (X, W) => ({ x: X, y, width: W, height: h, rx: h / 2 });
    const dot = (X, W) => ({ x: X + W / 2, y: y + h / 2, width: 0, height: 0, rx: 0 });
    if (!shown.current) {
      shown.current = true;
      gsap.fromTo(pill.current, { attr: dot(x, w) }, { attr: full(x, w), duration: 0.8, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
      gsap.fromTo(drop.current, { attr: dot(dx, h) }, { attr: full(dx, h), duration: 0.8, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
    } else {
      gsap.to(pill.current, { attr: full(x, w), duration: 0.6, ease: "elastic.out(1, 0.6)", overwrite: "auto" });
      gsap.to(drop.current, { attr: full(dx, h), duration: 1, ease: "power3.out", overwrite: "auto" });
    }
  };
  const out = () => {
    shown.current = false;
    const shrink = (el) => {
      const X = +el.getAttribute("x"), Y = +el.getAttribute("y"), W = +el.getAttribute("width"), H = +el.getAttribute("height");
      gsap.to(el, { attr: { x: X + W / 2, y: Y + H / 2, width: 0, height: 0, rx: 0 }, duration: 0.45, ease: "power3.in", overwrite: "auto" });
    };
    shrink(pill.current); shrink(drop.current);
  };

  const item = "relative z-10 mix-blend-difference rounded-full px-2 py-[0.1rem] -mx-2";
  return (
    <>
    {/* desktop: the pages as a quiet list down the left, after rachelchen.tech. The current one
        gets a short line in front, like the case study legend */}
    {/* inside a story case study the section legend takes this spot instead */}
    <Dock route={route} theme={theme} setTheme={setTheme} />
    <header ref={bar} className="hidden md:flex fixed top-0 inset-x-0 z-[100] pointer-events-none [&>*]:pointer-events-auto px-6 py-5 md:py-6 items-start justify-between gap-6 text-[var(--muted)]">
      {/* plain name, or on a case study a way back: ← Work / Bound */}
      {route.page === "work" && route.slug && findProject(route.slug) ? (
        <p key="crumb" className="fade-in -mt-[11px] flex items-center gap-3 text-[0.92rem] whitespace-nowrap">
          {/* the way back: a plain grey pill, like the resume's format button. Its left edge and the
              middle of its line sit exactly where the name sits on the other pages */}
          <a href="#/work" onClick={(e) => { play("tap", false, 0.35); go("#/work")(e); }} className="res-format crumb-back no-red">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
            Work
          </a>
          <span className="text-[var(--fg)]">{findProject(route.slug).name}</span>
        </p>
      ) : (
        <a key="name" href="#/work" onClick={go("#/work")} className="fade-in block text-[clamp(0.85rem,1.15vw,1rem)] font-medium tracking-[-0.01em] hover:text-[var(--ink)] transition-colors whitespace-nowrap">Ritika Joshi</a>
      )}
      <nav ref={navEl} onPointerLeave={out} className="relative flex items-start gap-6 md:gap-0 md:justify-end text-[0.85rem] leading-[1.5]">
        {/* the pill and its drop are SVG shapes with the goo filter applied inside the SVG: Safari
            repaints that correctly (a CSS filter: url() on HTML left streaks behind it) */}
        <svg aria-hidden className="pointer-events-none absolute inset-0 w-full h-full overflow-visible">
          <filter id="nav-goo" x="-50%" y="-100%" width="200%" height="300%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
          </filter>
          <g filter="url(#nav-goo)">
            <rect ref={pill} x="0" y="0" width="0" height="0" fill="#fff" />
            <rect ref={drop} x="0" y="0" width="0" height="0" fill="#fff" />
          </g>
        </svg>
        {COLS.map((col, c) => (
          <div key={c} className="flex flex-col items-start md:hidden">
            {col.map(([l, h, page]) => (
              <a key={l} href={h} onClick={go(h)} onPointerEnter={over} className={`${item} ${route.page === page ? "text-white" : "text-white/65"}`}>
                {l}
              </a>
            ))}
          </div>
        ))}
        {/* the only clock on the site */}
        <div className="hidden md:flex items-start gap-4">
          <p className="text-right text-[0.72rem] leading-[1.4]">
            <span ref={clock} className="tabular-nums" /> PT<br />San Francisco, CA
          </p>
        </div>
      </nav>
    </header>
    </>
  );
};

// ---------------------------------------------------------------- footer
// the footer's social links as their real app icons: each tile is the brand's own colour with its
// mark in white (GitHub black, LinkedIn blue, Medium black)
const GITHUB_MARK = "M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3";
const SocialIcon = ({ kind }) => {
  if (kind === "GitHub") return <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="#fff" aria-hidden><path d={GITHUB_MARK} /></svg>;
  if (kind === "LinkedIn") return (
    <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="#fff" aria-hidden>
      <circle cx="5.2" cy="4.9" r="2.4" />
      <rect x="3.1" y="8.6" width="4.2" height="12.6" rx=".6" />
      <path d="M9.9 9.2c0-.3.3-.6.6-.6h3c.3 0 .6.3.6.6v1.3c.8-1.3 2.2-2.2 4-2.2 3 0 4.4 1.9 4.4 5.4v6.9c0 .3-.3.6-.6.6h-3c-.3 0-.6-.3-.6-.6v-6.3c0-1.6-.6-2.5-1.9-2.5-1.4 0-2.2 1-2.2 2.6v6.2c0 .3-.3.6-.6.6h-3c-.3 0-.6-.3-.6-.6z" />
    </svg>
  );
  // Medium: its mark, a circle and two narrowing ovals
  return (
    <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="#fff" aria-hidden>
      <ellipse cx="6.8" cy="12" rx="6.3" ry="6.4" />
      <ellipse cx="16.7" cy="12" rx="3.15" ry="6" />
      <ellipse cx="22" cy="12" rx="1.15" ry="5.4" />
    </svg>
  );
};

export const Footer = ({ tight }) => (
  // just the links, as a little pile of app icons; no rule, no copyright. Extra room underneath so they sit
  // above Pip's strip along the bottom edge (and the dock on phones) instead of under them
  <footer className={`${tight ? "mt-10 md:mt-12" : "mt-32 md:mt-48"} pb-28 md:pb-20 flex flex-wrap gap-2.5 md:justify-end`}>
    {/* after adasilv2.framer.website's resume pill: the app icons in a small messy pile. Reach for
        it and they spill out into a snug little cluster, each one tilted its own way */}
    <div className="social-pill">
      <div className="social-fan">
        {socials.filter((s) => s.label !== "Email").map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} data-brand={s.label} className="social-tile no-red">
            <SocialIcon kind={s.label} />
          </a>
        ))}
      </div>
    </div>
  </footer>
);


// ---------------------------------------------------------------- app
// warm the About badge (three.js + physics) in the background so opening About doesn't stutter
// a refresh always starts at the top of the page, not wherever the browser last was
if (typeof window !== "undefined") {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
}

export default function NextApp() {
  // the page renders underneath straight away; Pip's loading screen sits on top until it's ready,
  // then flies down to the corner and the 3D Pip takes over
  const loaded = true;
  const [booted, setBooted] = useState(false);
  const boot = useCallback(() => setBooted(true), []);
  // light by default like most of the references; remembers the visitor's pick
  // light, dark, or whatever the device is set to; remembered between visits (index.html applies it
  // before the first frame, so there's no flash)
  const [theme, setThemeRaw] = useState(() => { try { return localStorage.getItem("next-theme") || "light"; } catch { return "light"; } });
  const setTheme = useCallback((t) => {
    if (t === theme) return;
    play("toggle-on", false, 0.4);
    // a soft cross-fade between the two looks, where the browser can do it
    const swap = () => setThemeRaw(t);
    if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => flushSync(swap));
    else swap();
  }, [theme]);
  const [lenis, setLenis] = useState(null);
  // pages on screen: normally one; during a transition the old one plus the one sliding in
  const [pages, setPages] = useState(() => [{ id: 0, route: parse(), entering: false }]);
  const layers = useRef({});
  const busy = useRef(false);
  const queued = useRef(null);
  const nextId = useRef(1);

  useEffect(() => {
    try { localStorage.setItem("next-theme", theme); } catch { /* private mode */ }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (mq.matches ? "dark" : "light") : theme; };
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply); // follows the device if it switches while the page is open
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  // smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync
  useEffect(() => {
    const l = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    l.on("scroll", ScrollTrigger.update);
    const raf = (t) => l.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    setLenis(l);
    window.__lenis = l;
    l.scrollTo(0, { immediate: true, force: true });
    // once more after the first paint, in case the browser restored an old position
    requestAnimationFrame(() => { window.scrollTo(0, 0); l.scrollTo(0, { immediate: true, force: true }); });
    setTimeout(() => { window.scrollTo(0, 0); l.scrollTo(0, { immediate: true, force: true }); }, 120);
    return () => { gsap.ticker.remove(raf); l.destroy(); };
  }, []);

  // Page change, forward or back: the new page slides in from the right over the old one,
  // which drifts left and dims underneath. No title card in between.
  useEffect(() => {
    const onHash = () => {
      document.documentElement.classList.add("navigated");
      if (busy.current) { queued.current = parse(); return; }
      busy.current = true;
      let done;
      setSettled(new Promise((r) => (done = r)));
      lenis?.stop();
      const id = nextId.current++;
      setPages((ps) => [...ps.slice(-1), { id, route: parse(), entering: true }]);
      // run the slide once both layers are in the DOM
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const inEl = layers.current[id];
        const outId = Object.keys(layers.current).map(Number).find((k) => k !== id && layers.current[k]);
        const outEl = layers.current[outId];
        const tl = gsap.timeline({
          onComplete: () => {
            gsap.set(inEl, { clearProps: "transform,visibility,opacity" });
            // the new page drops into normal flow at the top; the old one goes away
            setPages([{ id, route: parse(), entering: false }]);
            requestAnimationFrame(() => {
              window.scrollTo(0, 0);
              lenis?.scrollTo(0, { immediate: true, force: true });
              lenis?.start();
              ScrollTrigger.refresh();
              done();
              busy.current = false;
              if (queued.current) { queued.current = null; onHash(); }
            });
          },
        });
        // a quiet cross-fade, after rachelchen.tech: the old page fades out, the new one fades in
        gsap.set(inEl, { opacity: 0, visibility: "visible" });
        if (outEl) tl.to(outEl, { opacity: 0, duration: 0.25, ease: "power1.out" }, 0);
        tl.to(inEl, { opacity: 1, duration: 0.45, ease: "power1.out" }, 0.15);
      }));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [lenis]);

  const pageFor = ({ page, slug }) => (page === "work" && slug ? (findProject(slug)?.drop ? CaseDrop : Case) : page === "work" ? Work : page === "about" ? About : page === "resume" ? Resume : page === "contact" ? Contact : Work);
  const current = pages[pages.length - 1].route;

  return (
    <LenisCtx.Provider value={lenis}>
      {!booted && <NameLoader onDone={boot} />}
      {booted && <Suspense fallback={null}><Bot /></Suspense>}
      <Booking />
      <Nav route={current} theme={theme} setTheme={setTheme} />
      {loaded && pages.map(({ id, route, entering }) => {
        const Page = pageFor(route);
        return (
          <div
            key={id}
            ref={(el) => { if (el) layers.current[id] = el; else delete layers.current[id]; }}
            // the incoming page is a fixed, clipped layer while it slides; afterwards it's a normal page
            className={entering ? "fixed inset-0 z-[60] overflow-hidden bg-[var(--bg)]" : "relative bg-[var(--bg)]"}
            style={entering ? { visibility: "hidden" } : undefined}
          >
            {/* drafting lines behind every page except works, resume and contact */}
            {!((route.page === "work" && (!route.slug || findProject(route.slug)?.layout === "story")) || ["contact", "resume", "about"].includes(route.page)) && <GridLines />}
            {/* every page sits centered; case studies keep equal room on both sides so their fixed legend never overlaps */}
            <div className={`relative z-10 ${route.page === "work" && route.slug && !findProject(route.slug)?.drop ? "md:px-[11rem]" : ""}`}><Page slug={route.slug} /></div>
          </div>
        );
      })}
    </LenisCtx.Provider>
  );
}
