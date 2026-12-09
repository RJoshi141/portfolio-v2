// A case study told as one continuous scroll, after olhalazarieva.com/stem: no chapter index, no
// boxes, just the story falling into place as you read. Everything arrives from above:
//   pictures drop in like a blind being pulled down (a clip that opens top to bottom while the
//   picture inside settles from slightly bigger), headings fall letter by letter, paragraphs fall line
//   by line out of a mask, phones drop in one after another, and full-width colour bands drift a
//   little slower than the page.
// Small spaced-out labels ("/ S C A N") and captions tie it together; the type is the site's one
// typeface, Inter, for everything from the big words to the labels.
// Used for projects with `drop: true`; the rest keep the classic case study (Case.jsx).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { featured, selected, findProject } from "../../revamp/data/projects";

const all = [...featured, ...selected];
import { Device, Clip, go, getSettled } from "../shared";
import { gsap, ScrollTrigger, SplitText } from "../motion";
import { Footer } from "../NextApp";
import { CardArt } from "./Work";
import { LOGOS, INK, GroupChat } from "./Case";
import { Sprites, AssetShelf } from "../../revamp/pages/CaseStudy";
import { TILES } from "../../revamp/components/CaseExtras";
import { play } from "../sound";
import layerPhoto from "../../assets/case-studies/layer2/layer-card.jpg";

// a photo of the app in use, shown full width near the end
const PHOTO = { layer: layerPhoto };

const EASE = "expo.out";

// ---------------------------------------------------------------- the motion
const useDrop = (root) => {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("is-armed"); // CSS holds everything in its "before" state until it's wired
    let ctx, ro, dead = false;
    // wait until the page has settled and the loading screen has gone, so the first things on
    // screen (the top picture, the name) play where you can see them
    const loaderGone = () => new Promise((r) => { const check = () => (document.querySelector(".pencil-loader") ? requestAnimationFrame(check) : r()); check(); });
    (getSettled() || Promise.resolve()).then(() => document.fonts.ready).then(loaderGone).then(() => {
      if (dead) return;
      ctx = gsap.context(() => {
        const on = (t, start = "top 88%") => ({ trigger: t, start, once: true });

        // pictures: a blind pulled down from the top, the picture settling inside it
        el.querySelectorAll("[data-curtain]").forEach((c) => {
          const media = c.querySelector("[data-curtain-media]");
          const tl = gsap.timeline({ scrollTrigger: on(c, "top 92%"), delay: parseFloat(c.dataset.delay || 0) });
          tl.fromTo(c, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "power3.inOut" });
          if (media) tl.fromTo(media, { yPercent: -18, scale: 1.04 }, { yPercent: 0, scale: 1, duration: 1.7, ease: "power3.out" }, 0.05);
        });

        // every big title comes in like the home page's intro: its words arrive out of a soft blur,
        // faint to full, one after another (jittered a touch so it reads like ink settling), once,
        // as it comes into view
        el.querySelectorAll("[data-letters]").forEach((h) => {
          const words = h.querySelectorAll(".drop-word");
          const delay = parseFloat(h.dataset.delay || 0);
          // a title that's already on screen when the page opens plays straight away
          const st = h.dataset.letters === "play" ? undefined : on(h, "top 90%");
          words.forEach((w, i) => gsap.to(w, { opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "power2.out",
            delay: delay + i * 0.06 + Math.random() * 0.12, scrollTrigger: st }));
        });

        // paragraphs and statements: line by line out of a mask, with a little tilt that rights itself
        el.querySelectorAll("[data-lines]").forEach((p) => {
          SplitText.create(p, {
            type: "lines", mask: "lines", linesClass: "splitline", autoSplit: true,
            onSplit: (self) => (gsap.set(p, { opacity: 1 }), gsap.fromTo(self.lines, { yPercent: -120, rotate: -1.5 }, { yPercent: 0, rotate: 0, duration: 1.2, ease: EASE, stagger: 0.08, delay: parseFloat(p.dataset.delay || 0), scrollTrigger: on(p) })),
          });
        });

        // things (phones, labels, swatches): dropped in from above, each group in its own order
        el.querySelectorAll("[data-fall]").forEach((f) => {
          gsap.fromTo(f, { y: -70, opacity: 0, rotate: parseFloat(f.dataset.tilt || 0) }, { y: 0, opacity: 1, rotate: 0, duration: 1.4, ease: "power3.out", delay: parseFloat(f.dataset.delay || 0), scrollTrigger: on(f) });
        });

        // colour bands drift a little slower than the page
        el.querySelectorAll("[data-drift]").forEach((d) => {
          gsap.fromTo(d, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: d.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        });
      }, el);
      ScrollTrigger.refresh();
      // pictures and videos keep loading after this, and every one that lands pushes the page
      // down; re-measure the triggers whenever the page's height changes so reveals fire on time
      let wait;
      ro = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => ScrollTrigger.refresh(), 120); });
      ro.observe(el);
    });
    return () => { dead = true; ro?.disconnect(); ctx?.revert(); el.classList.remove("is-armed"); };
  }, [root]);
};

// ---------------------------------------------------------------- pieces
const Letters = ({ text, as = "h2", className = "", play }) => {
  const Tag = as;
  return (
  <Tag data-letters={play ? "play" : ""} className={className} aria-label={text}>
    {text.split(" ").map((w, i) => (
      <span key={i} aria-hidden className="drop-word">
        {[...w].map((c, k) => <span key={k} className="drop-mask"><span className="drop-char">{c}</span></span>)}
      </span>
    ))}
  </Tag>
  );
};
// a small spaced label: "OVERVIEW"
const Label = ({ children, className = "" }) => <p className={`drop-label ${className}`}>{children}</p>;
// the spaced-out section mark: "/ S C A N"
// `still` leaves it in place, for the copy beside the phone bands, where only the picture drops in
const Mark = ({ children, className = "", still }) => <p data-fall={still ? undefined : ""} className={`drop-mark ${className}`}>{children}</p>;
// a row of the reading column: the label on the left, the words on the right (stacked on phones)
const Row = ({ label, children }) => (
  <div className="drop-row">
    <Label>{label}</Label>
    <div className="drop-row-body">{children}</div>
  </div>
);

const Curtain = ({ src, className = "", children, delay, style }) => (
  <div data-curtain data-delay={delay} className={`drop-curtain ${className}`} style={style}>
    {src && <img data-curtain-media src={src} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
    {children}
  </div>
);

// a screenshot that already has its phone drawn in (`src`) goes in as it is
const Phone = ({ ph, className = "w-[15rem] md:w-[17rem]", delay, tilt }) => (
  <div data-fall data-delay={delay} data-tilt={tilt} className={className}>
    {ph.src && !ph.poster ? <img src={ph.src} alt="" loading="lazy" className="w-full h-auto drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" /> : <Device kind={ph.kind} frame={ph.frame} mp4={ph.mp4} poster={ph.poster} className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" />}
  </div>
);

// the tools as their logos in a row, each name showing above it on hover or focus (like the dock's labels)
const ToolIcons = ({ tools }) => (
  <ul data-fall className="drop-tools">
    {tools.map((t) => {
      const tile = TILES[t.icon];
      const G = tile?.[0];
      return (
        <li key={t.name} tabIndex={0} aria-label={t.name} className="drop-tool group">
          {t.logo && LOGOS[t.logo] ? (
            <img src={LOGOS[t.logo]} alt="" className={`max-w-full max-h-full object-contain ${INK.includes(t.logo) ? "icon-ink" : ""}`} />
          ) : G ? (
            <span className="w-full h-full rounded-[24%] flex items-center justify-center" style={{ background: tile[1] }}>
              <G className="w-[55%] h-[55%] text-white" strokeWidth={2} />
            </span>
          ) : <span className="text-[0.7rem]">{t.name[0]}</span>}
          <span aria-hidden className="drop-tool-tip">{t.name}</span>
        </li>
      );
    })}
  </ul>
);

const bgOf = (tone) => tone?.match(/url\(([^)]+)\)/)?.[1];

// ---------------------------------------------------------------- more works
// the other case studies, plain (the art in colour on hover), three across on wide screens and one on
// phones, with ‹ › to page through (the arrows match the Work back button)
const MoreWorks = ({ current }) => {
  const idx = all.findIndex((x) => x.slug === current);
  const others = [...all.slice(idx + 1), ...all.slice(0, idx)];
  const [start, setStart] = useState(0);
  const per = typeof window !== "undefined" && window.innerWidth < 768 ? 1 : 3;
  const last = Math.max(0, others.length - per);
  const move = (d) => { setStart((s) => Math.min(last, Math.max(0, s + d))); play("tap", false, 0.35); };
  return (
    <section className="drop-more mt-32 md:mt-48">
      <Letters text="More works" className="drop-title drop-title-sm" />
      <div className="drop-more-view mt-16 md:mt-28">
        <ul className="drop-more-track" style={{ "--start": start, "--per": per }}>
          {others.map((o) => (
            <li key={o.slug} className="drop-more-item">
              <a href={o.link || `#/work/${o.slug}`} onClick={o.link ? undefined : go(`#/work/${o.slug}`)} target={o.link ? "_blank" : undefined} rel={o.link ? "noopener noreferrer" : undefined} className="drop-print group">
                <div data-curtain className="drop-print-art"><CardArt p={o} /></div>
                <p className="drop-print-name"><span>{o.name}</span><span className="text-[var(--muted)]">{o.tags.slice(0, 2).join(", ")}</span></p>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="drop-more-nav mt-12 md:mt-16">
        <button type="button" onClick={() => move(-1)} disabled={start === 0} aria-label="Previous projects" className="res-format drop-more-arrow no-red"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></button>
        <button type="button" onClick={() => move(1)} disabled={start >= last} aria-label="Next projects" className="res-format drop-more-arrow no-red"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg></button>
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- shared sections
// the visual design board: the screens on a paper tile, the palette as strips, and the type rules
// set in the app's own fonts (TYPE below), so each rule is shown rather than described
const TYPE = {
  layer: {
    ink: ["#111111", "#764823"],
    specs: [
      { role: "Labels", el: <p className="drop-type-caps">Skin profile</p>, note: "Spaced capitals" },
      { role: "Headings", el: <p className="drop-type-head">Your <em>shelf</em></p>, note: "A handwritten script for the second word" },
    ],
  },
  cellscope: {
    ink: ["#1D1D1F", "#0071E3", "#FF3B30"],
    specs: [
      { role: "Text", el: <p className="drop-type-sf">Pack A, 84%</p>, note: "SF Pro" },
      { role: "Hex words and serials", el: <p className="drop-type-sfmono">0x2E3C</p>, note: "SF Mono" },
    ],
  },
  bound: {
    ink: ["#221A14", "#2F4A35", "#8A2C22", "#B4572A", "#7A4B2E", "#A9813A"],
    specs: [
      { role: "Headings", el: <p className="drop-type-fell">Reading now</p>, note: "A letterpress serif, small caps" },
      { role: "Pages and dates", el: <p className="drop-type-mono">p. 214 · Oct 6</p>, note: "A typewriter mono" },
    ],
  },
};
const VisualBoard = ({ visual, slug }) => {
  const t = TYPE[slug] || { ink: [], specs: [] };
  const [a, b] = visual.phones;
  return (
    <>
      <div className={`drop-visual ${b ? "has-two" : ""} ${visual.brand.colors.length > 6 ? "is-many" : ""}`} style={{ "--n": visual.brand.colors.length }}>
        <div data-curtain className="drop-visual-phone" style={{ background: visual.brand.colors[0].hex }}>
          {b ? (
            <div className="drop-visual-pair">
              <Phone ph={a} className="drop-visual-back" delay={0.45} tilt={-4} />
              <Phone ph={b} className="drop-visual-front" delay={0.6} tilt={4} />
            </div>
          ) : <Phone ph={a} className="w-[10.5rem] md:w-[11.5rem] shrink-0" delay={0.45} />}
        </div>
        <div className="drop-swatches">
          {visual.brand.colors.map((c, i) => (
            <div key={c.hex} data-curtain data-delay={0.1 + i * 0.06} className="drop-swatch" style={{ background: c.hex }}>
              <span style={{ color: t.ink.includes(c.hex) ? "#f3f1ea" : "#141413" }}>{c.name}<br />{c.hex}</span>
            </div>
          ))}
        </div>
        {t.specs.map((sp, i) => (
          <div key={sp.role} data-curtain data-delay={0.3 + i * 0.08} className={`drop-type drop-type-${i + 1} drop-type-${slug}`}>
            <span className="drop-type-role">{sp.role}</span>
            {sp.el}
            <span className="drop-type-note">{sp.note}</span>
          </div>
        ))}
      </div>
      {visual.phones.map((ph) => <p key={ph.poster} data-lines className="drop-caption mt-6 first-of-type:mt-8 mx-auto max-w-[30rem]">{ph.caption}</p>)}
    </>
  );
};

// a decision as one big sentence, the options as pills (the one not taken struck through), and why
// `center` centres the head, for a decision shown with a single picture
const Decision = ({ s, dark, center, mark = "Design decision", children }) => (
  <section className={`${dark ? "drop-dark" : "drop-light"} ${center ? "drop-center" : ""} mt-32 md:mt-48`}>
    <div className={dark ? "max-w-[48rem] mx-auto px-5 md:px-10" : ""}>
      <Mark className={dark ? "!text-white/55" : ""}>{mark}</Mark>
      <p data-lines className={`drop-statement ${dark ? "" : "drop-statement-ink"} mt-8`}>{s.heading}</p>
      {s.decision && (
        <>
          <div className="drop-pills mt-12 flex flex-wrap gap-3">
            {s.decision.options.map((o, i) => (
              <span key={o.label} data-fall data-delay={i * 0.1} className={`drop-pill ${i === s.decision.chose ? "is-on" : "is-off"}`}>{o.label}</span>
            ))}
          </div>
          <p data-lines className={`mt-10 max-w-[32rem] leading-[1.6] ${dark ? "text-white/70" : "text-[var(--muted)]"}`}>{s.decision.why}</p>
        </>
      )}
      {children}
    </div>
  </section>
);

// three phones, dropping in one after another, staggered like cards on a table
const Trio = ({ items, dark }) => (
  <div className="mt-16 md:mt-24 flex flex-col md:flex-row items-center md:items-start justify-center gap-14 md:gap-10">
    {items.map((c, i) => (
      <figure key={c.poster} className={`w-[15rem] md:w-[16rem] ${i === 1 ? "md:mt-24" : ""}`}>
        <Phone ph={c} className="w-full" delay={i * 0.18} tilt={(i - 1) * 4} />
        {c.title && <p className={`drop-trio-title mt-6 ${dark ? "text-white" : ""}`}>{c.title}</p>}
        <figcaption data-lines data-delay={0.3 + i * 0.18} className={`drop-caption ${c.title ? "mt-2" : "mt-6"} ${dark ? "!text-white/55" : ""}`}>{c.caption}</figcaption>
      </figure>
    ))}
  </div>
);

// a wide picture that drops in, with a caption under it
const Picture = ({ src, caption, small, className = "" }) => (
  <figure className={`mx-auto ${small ? "max-w-[34rem]" : "max-w-[48rem]"} ${className}`}>
    <div data-curtain className="drop-curtain drop-picture"><img data-curtain-media src={src} alt="" loading="lazy" className="block w-full h-auto" /></div>
    {caption && <figcaption data-lines className="drop-caption mt-6">{caption}</figcaption>}
  </figure>
);

// a screen recording (or a still) that drops in, rounded, with a caption
// `bare` drops the panel behind it, for cut-out pictures (phones on a transparent background)
const Screen = ({ m, className = "", delay, bare }) => (
  <figure className={className}>
    <div data-curtain data-delay={delay} className={`drop-curtain drop-picture ${bare ? "is-bare" : ""}`}>
      <div data-curtain-media>{m.mp4 ? <Clip mp4={m.mp4} poster={m.poster} className="block w-full h-auto" /> : <img src={m.src || m.poster} alt="" loading="lazy" className="block w-full h-auto" />}</div>
    </div>
    {m.title && <p className="drop-trio-title mt-5">{m.title}</p>}
    {m.caption && <figcaption data-lines className={`drop-caption ${m.title ? "mt-2" : "mt-5"}`}>{m.caption}</figcaption>}
  </figure>
);

// ‹ › buttons, the same as More works and the Work back button
const Arrows = ({ onPrev, onNext, atStart, atEnd, label }) => (
  <div className="drop-more-nav">
    <button type="button" onClick={onPrev} disabled={atStart} aria-label={`Previous ${label}`} className="res-format drop-more-arrow no-red"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></button>
    <button type="button" onClick={onNext} disabled={atEnd} aria-label={`Next ${label}`} className="res-format drop-more-arrow no-red"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg></button>
  </div>
);

// a carousel of prints: swipe or scroll sideways (it snaps), or use the arrows; the count
// shows where you are
const Prints = ({ items, label = "palette" }) => {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const step = () => { const el = track.current, li = el?.children[0]; return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0) : 0; };
  const [end, setEnd] = useState(false);
  // the last print can't reach the left edge, so being scrolled to the end counts as being on it
  const onScroll = () => {
    const el = track.current, w = step();
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEnd(atEnd);
    if (w) setAt(atEnd ? items.length - 1 : Math.min(items.length - 1, Math.round(el.scrollLeft / w)));
  };
  const move = (d) => { track.current.scrollBy({ left: d * step(), behavior: "smooth" }); play("tap", false, 0.35); };
  return (
    <div className="drop-prints">
      <ul ref={track} onScroll={onScroll} className="drop-prints-track">
        {items.map((m, i) => (
          <li key={m.src} className="drop-prints-item">
            <Screen m={m} delay={Math.min(i, 3) * 0.1} />
          </li>
        ))}
      </ul>
      <div className="drop-prints-bar">
        <span className="drop-prints-count">{String(at + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
        <Arrows label={label} onPrev={() => move(-1)} onNext={() => move(1)} atStart={at === 0} atEnd={end} />
      </div>
    </div>
  );
};

// one MacBook playing a recording, with a switch under it: the recordings take turns (each plays to
// the end, then the next comes on), and picking one plays it from the start
// every recording is stacked in the same spot and they crossfade, so switching tabs never blanks
// the screen; the active tab's pill slides across to it, and the caption fades over
const LaptopReel = ({ items, frame, bare }) => {
  const [on, setOn] = useState(0);
  const vids = useRef([]);
  const tabs = useRef([]);
  const [pill, setPill] = useState(null);
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      v.muted = true;
      if (i === on) { v.currentTime = 0; v.play()?.catch(() => {}); }
    });
    // the one fading out keeps playing until it's gone, then rests
    const t = setTimeout(() => vids.current.forEach((v, i) => i !== on && v?.pause()), 700);
    return () => clearTimeout(t);
  }, [on]);
  // the pill follows the active tab (and re-measures if the row reflows)
  useLayoutEffect(() => {
    const measure = () => { const b = tabs.current[on]; if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth }); };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [on, items.length]);
  const m = items[on];
  const stack = (
    <div className={`drop-reel-stack ${bare ? "" : "h-full"}`}>
      {items.map((it, i) => (
        <video key={it.mp4} ref={(el) => (vids.current[i] = el)} muted playsInline preload="auto" poster={it.poster}
          onEnded={() => i === on && setOn((n) => (n + 1) % items.length)} aria-hidden={i !== on}
          className={`drop-reel-video ${i === on ? "is-on" : ""} ${bare ? "block w-full h-auto" : "w-full h-full object-cover object-top"}`}>
          <source src={it.mp4} type="video/mp4" />
        </video>
      ))}
    </div>
  );
  return (
    <figure className="drop-reel">
      <div data-curtain className="drop-curtain drop-reel-stage">
        <div data-fall data-delay="0.35" className={`relative ${bare ? "w-[92%] md:w-[86%] drop-reel-window" : "w-[92%] md:w-[80%]"}`}>
          {bare ? stack : <Device kind="laptop" frame={frame} className="w-full">{stack}</Device>}
        </div>
      </div>
      {items.length > 1 && <div className="drop-reel-switch" role="tablist" aria-label="Recordings">
        {pill && <span aria-hidden className="drop-reel-pill" style={{ width: pill.w, transform: `translateX(${pill.x - 4}px)` }} />}
        {items.map((it, i) => (
          <button key={it.mp4} ref={(el) => (tabs.current[i] = el)} type="button" role="tab" aria-selected={i === on} onClick={() => { if (i !== on) { setOn(i); play("tap", false, 0.35); } }} className={`drop-reel-tab ${i === on ? "is-on" : ""}`}>
            {it.title}
          </button>
        ))}
      </div>}
      <figcaption key={on} className="drop-caption drop-reel-caption mt-5 mx-auto max-w-[30rem]">{m.caption}</figcaption>
    </figure>
  );
};

// before and after, one over the other: drag (or use the arrow keys) to wipe between them. `framed`
// screenshots already have their phone drawn in; the rest go into a phone frame
const Wipe = ({ c, className = "", stage = "drop-wipe" }) => {
  const box = useRef(null), drag = useRef(false);
  const [x, setX] = useState(50);
  const at = (e) => { const r = box.current.getBoundingClientRect(); setX(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))); };
  const layer = (src) => (
    <div className="absolute inset-0 flex items-center justify-center">
      {c.framed ? <img src={src} alt="" draggable={false} className="h-[84%] w-auto" /> : <Device kind="phone" frame={c.frame} poster={src} className="h-[84%]" />}
    </div>
  );
  return (
    <div data-curtain className={`drop-curtain ${stage} ${className}`}>
      <div ref={box} role="slider" aria-label="Before and after" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x)} tabIndex={0}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); }}
        onPointerMove={(e) => drag.current && at(e)}
        onPointerUp={() => (drag.current = false)} onPointerCancel={() => (drag.current = false)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") setX((v) => Math.max(0, v - 5)); if (e.key === "ArrowRight") setX((v) => Math.min(100, v + 5)); }}
        className="absolute inset-0 select-none touch-pan-y outline-none cursor-ew-resize">
        {layer(c.before)}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${x}%)` }}>{layer(c.after)}</div>
        <span className="drop-wipe-tag left-3 md:left-4">Before</span>
        <span className="drop-wipe-tag is-after right-3 md:right-4">After</span>
        <div className="pointer-events-none absolute inset-y-0 w-px bg-black/20" style={{ left: `${x}%` }}>
          <span className="drop-wipe-handle"><svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 1 1 6l4 5M13 1l4 5-4 5" /></svg></span>
        </div>
      </div>
    </div>
  );
};

// three numbers, big
const Stats = ({ stats }) => (
  <ul className="drop-stats mt-16 md:mt-20">
    {stats.map((st, i) => (
      <li key={st.label} data-fall data-delay={i * 0.12}>
        <p className="drop-stat">{st.value}</p>
        <p className="drop-caption mt-3">{st.label}</p>
      </li>
    ))}
  </ul>
);

// the palette as one row of strips; `light` lists the colours that need dark labels
const Palette = ({ colors, light = [], className = "" }) => {
  const dark = (hex) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 0.299 * r + 0.587 * g + 0.114 * b < 150; };
  return (
    <div className={`drop-palette mt-16 md:mt-20 ${colors.length > 6 ? "is-many" : ""} ${className}`} style={{ "--n": colors.length }}>
      <div className="drop-swatches">
        {colors.map((c, i) => (
          <div key={c.hex} data-curtain data-delay={i * 0.06} className="drop-swatch" style={{ background: c.hex }}>
            <span style={{ color: dark(c.hex) && !light.includes(c.hex) ? "#f3f1ea" : "#141413" }}>{c.name}<br />{c.hex}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// numbered steps in a row, on a dark band or on the page
const Steps = ({ items, dark = true, className = "" }) => (
  <ol className={`drop-steps ${dark ? "" : "is-light"} ${className}`}>
    {items.map((st, i) => (
      <li key={st.label} data-fall data-delay={(i % 4) * 0.1}>
        <span className="drop-num">{String(i + 1).padStart(2, "0")}</span>
        <p className={`mt-4 ${dark ? "text-white" : "text-[var(--drop-ink)]"}`}>{st.label}</p>
        <p className={`mt-2 text-[0.88rem] leading-[1.55] ${dark ? "text-white/60" : "text-[var(--muted)]"}`}>{st.text}</p>
      </li>
    ))}
  </ol>
);

// steps that come with their code: what it does on the left, the code on the right
const CodeSteps = ({ items, dark = true }) => (
  <div className="drop-code-steps">
    {items.map((st, i) => (
      <div key={st.label} className="drop-code-step">
        <div data-fall className="text-left">
          <span className={`drop-num ${dark ? "" : "!text-[var(--muted)]"}`}>{String(i + 1).padStart(2, "0")}</span>
          <p className={`mt-4 ${dark ? "text-white" : "text-[var(--drop-ink)]"}`}>{st.label}</p>
          <p className={`mt-2 text-[0.9rem] leading-[1.6] ${dark ? "text-white/60" : "text-[var(--muted)]"}`}>{st.text}</p>
        </div>
        <pre data-fall data-delay="0.12" className="drop-code"><code>{st.code}</code></pre>
      </div>
    ))}
  </div>
);

// a band: a square of landscape with something on it, the words beside it (they stay still)
const Band = ({ tone, flip, children, mark, title, text, list, className = "" }) => (
  <div className={`drop-band ${flip ? "is-flip" : ""} ${className}`}>
    <Curtain src={bgOf(tone)} style={bgOf(tone) ? undefined : { background: tone }} className="drop-band-art"><div className="drop-band-stage">{children}</div></Curtain>
    <div className="drop-band-copy">
      {mark && <Mark still>{mark}</Mark>}
      {title && <h3 className="drop-h3">{title}</h3>}
      {text && <p>{text}</p>}
      {list && <ul className="drop-band-list">{list.map((l) => <li key={l}>{l}</li>)}</ul>}
    </div>
  </div>
);

// the opening every drop case study shares: the hero, the name, the facts, overview and problem,
// then the solution as one band per flow
const paras = (b) => (b ? (Array.isArray(b) ? b : [b]) : []);
const Opening = ({ p, problem, solution, heroBg, hero }) => (
  <>
    {/* the work first: the app drops onto a wide band of landscape */}
    <section className="px-4 md:px-6">
      <Curtain src={heroBg || (hero ? undefined : bgOf(solution.flows[0].tone))} className="drop-hero relative mx-auto overflow-hidden grid place-items-center">
        {hero || <img data-fall data-delay="0.35" src={p.hero} alt={`${p.name}: the app`} className="absolute inset-0 m-auto w-auto h-auto max-w-[82%] md:max-w-[62%] max-h-[88%] drop-shadow-[0_40px_50px_rgba(40,25,10,0.35)]" />}
      </Curtain>
    </section>

    {/* the name, falling into place, and the facts in a row */}
    <section className="drop-top mt-12 md:mt-16">
      <Letters as="h1" text={p.name} className="drop-title" />
      <p data-lines className="mt-5 md:mt-6 mx-auto max-w-[34rem] text-[1.05rem] md:text-[1.25rem] leading-[1.45] text-[var(--muted)]">{p.tagline.replace(/\.$/, "")}. {p.summary.split(". ")[0].replace(/\.$/, "")}.</p>
      <ul className="drop-meta mt-16 md:mt-20">
        {[["Role", p.role], ["Platform", p.platform], ["Built with", p.stack.slice(0, 3).join(", ")], ["Year", p.year]].filter(([, v]) => v).map(([l, v], i) => (
          <li key={l} data-fall data-delay={i * 0.08}><Label>{l}</Label><p className="drop-value">{v}</p></li>
        ))}
      </ul>
      <div className="mt-12 md:mt-16 flex flex-wrap justify-center gap-x-10 gap-y-4">
        {p.site && <a data-fall href={p.site} target="_blank" rel="noopener noreferrer" className="drop-link">Try it live <span aria-hidden>↗</span></a>}
        {p.github && <a data-fall data-delay="0.08" href={p.github} target="_blank" rel="noopener noreferrer" className="drop-link">View the code <span aria-hidden>↗</span></a>}
      </div>
      {p.team && (
        <p data-fall data-delay="0.16" className="drop-team mt-10">
          With{" "}
          {p.team.map((t, i) => (
            <span key={t.name}>
              <a href={t.linkedin} target="_blank" rel="noopener noreferrer">{t.name}</a>
              {i < p.team.length - 2 ? ", " : i === p.team.length - 2 ? " and " : ""}
            </span>
          ))}
        </p>
      )}
    </section>

    {/* overview and the problem, as two quiet centred blocks */}
    <section className="drop-text mt-28 md:mt-40">
      <Row label="Overview"><p data-lines className="drop-lede">{p.summary}</p></Row>
      {problem && <Row label="The problem"><p data-lines>{problem.body}</p></Row>}
    </section>

    {/* the solution: each flow gets a full-width band of its own landscape, the phone dropping onto it */}
    <section className="mt-28 md:mt-40">
      <div>
        <Mark>Solution</Mark>
        <Letters text={solution.heading} className="drop-head mt-6" />
        {paras(solution.body).map((b) => <p key={b} data-lines className="drop-sub">{b}</p>)}
      </div>
      {solution.flows?.map((f, i) => (
        <Band key={f.label} tone={f.tone} flip={i % 2} className="mt-20 md:mt-32" mark={String(i + 1).padStart(2, "0")} title={f.label} text={f.text}>
          <Phone ph={f} className={f.kind === "landscape" ? "drop-band-landscape" : "drop-band-phone"} delay={0.45} />
        </Band>
      ))}
    </section>
  </>
);

// and the ending: what's next and the tools, then the other projects and the footer
const Closing = ({ p, next, className = "mt-10 md:mt-20" }) => (
  <>
    <section className={`drop-text ${className}`}>
      {next && <Row label="What's next">{next.list.map((l) => <p key={l} data-lines>{l}</p>)}</Row>}
      <Row label="Tools"><ToolIcons tools={p.tools} /></Row>
    </section>
    <MoreWorks current={p.slug} />
    <Footer />
  </>
);

// ---------------------------------------------------------------- Layer
const LayerPage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], onboarding = S("Onboarding")[0], decision = S("Design decision")[0];
  const [goodPhoto, routines] = S("Core flows");
  const visual = S("Visual design")[0], privacy = S("Privacy")[0], next = S("What's next")[0];
  return (
    <>
      <Opening p={p} problem={problem} solution={solution} />

      {/* onboarding: three phones dropping in one after another */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Onboarding</Mark>
        <Letters text={onboarding.heading} className="drop-head mt-6" />
        <Trio items={onboarding.carousel} />
      </section>

      {/* the design decision on a dark band, then how it works, step by step */}
      <Decision s={decision} dark>
        <ol className="drop-steps mt-20 md:mt-24">
          {decision.steps.map((s, i) => (
            <li key={s.label} data-fall data-delay={i * 0.12}>
              <span className="drop-num">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-white">{s.label}</p>
              <p className="mt-2 text-white/60 text-[0.88rem] leading-[1.55]">{s.text}</p>
            </li>
          ))}
        </ol>
      </Decision>

      {/* core flows: the first scan on a beach band, then the routines as a pair */}
      <section className="mt-32 md:mt-48">
        <Band tone={goodPhoto.phones[0].tone} mark="Core flows" title={goodPhoto.heading} text={goodPhoto.phones[0].caption}>
          <Phone ph={goodPhoto.phones[0]} className="drop-band-phone" delay={0.45} />
        </Band>
        <div className="mt-32 md:mt-44">
          <Letters text={routines.heading} className="drop-head" />
          <ul className="drop-list mt-10">
            {routines.list.map((l, i) => <li key={l} data-fall data-delay={i * 0.1}>{l}</li>)}
          </ul>
          <div className="mt-16 md:mt-24 flex flex-col md:flex-row items-center md:items-start justify-center gap-14 md:gap-20">
            {routines.phones.map((ph, i) => (
              <figure key={ph.poster} className={`w-[15rem] md:w-[17rem] ${i ? "md:mt-32" : ""}`}>
                <Phone ph={ph} className="w-full" delay={i * 0.2} tilt={i ? 4 : -4} />
                <figcaption data-lines data-delay={0.3 + i * 0.2} className="drop-caption mt-6">{ph.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* visual design: one board */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={visual.heading} className="drop-head mt-6" />
        <VisualBoard visual={visual} slug={p.slug} />
      </section>

      {/* privacy: one big sentence, then the facts */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Privacy</Mark>
        <p data-lines className="drop-statement drop-statement-ink mt-8 mx-auto max-w-[48rem]">{privacy.heading}</p>
        <ul className="drop-list mt-12">
          {privacy.list.map((l, i) => <li key={l} data-fall data-delay={i * 0.1}>{l}</li>)}
        </ul>
      </section>

      {/* the app in the wild, as a wide band that drops in */}
      {PHOTO[p.slug] && (
        <section className="mt-32 md:mt-44 px-4 md:px-6">
          <Curtain src={PHOTO[p.slug]} className="relative aspect-[16/10] overflow-hidden rounded-[6px]" />
        </section>
      )}

      <Closing p={p} next={next} />
    </>
  );
};

// ---------------------------------------------------------------- Bound
const BoundPage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], research = S("Research")[0], process = S("Process")[0];
  const [spoilers, tear, seal] = S("Design decision");
  const [meetup, small] = S("Core flows");
  const hood = S("Under the hood")[0], visual = S("Visual design")[0], next = S("What's next")[0], reflection = S("Reflection")[0];
  return (
    <>
      <Opening p={p} problem={problem} solution={solution} />

      {/* who it's for: the old group chat, typing itself out on a band of its own */}
      <section className="mt-32 md:mt-48">
        <Band tone={research.chat.tone} flip mark="Who it's for" title={research.heading} text={research.chat.text}>
          <div className="drop-band-chat"><GroupChat chat={research.chat} frame={research.chat.frame} /></div>
        </Band>
      </section>

      {/* process: the paper sketches, dropping in wide */}
      <section className="drop-center mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Process</Mark>
        <Letters text={process.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{process.body}</p>
        <Picture src={process.image.src} caption={process.image.caption} className="mt-16 md:mt-20" />
      </section>

      {/* the spoiler call on a dark band, with the three screens it shaped */}
      <Decision s={spoilers} dark>
        <Trio items={spoilers.carousel} dark />
      </Decision>

      {/* the tear, on paper, with its motion spec */}
      <Decision s={tear} center>
        <Picture src={tear.image.src} caption={tear.image.caption} className="mt-16 md:mt-20" />
      </Decision>

      {/* core flows: the meetup on a library band, then the small things as three phones */}
      <section className="mt-32 md:mt-48">
        <Band tone={meetup.phoneDemo.tone} mark="Core flows" title={meetup.heading} text={meetup.phoneDemo.caption} list={meetup.list}>
          <Phone ph={meetup.phoneDemo} className="drop-band-phone" delay={0.45} />
        </Band>
        <div className="mt-32 md:mt-44">
          <Letters text={small.heading} className="drop-head" />
          <Trio items={small.carousel} />
        </div>
      </section>

      {/* under the hood: the rules that keep a club private, on a dark band */}
      <Decision s={hood} dark mark="Under the hood">
        <ol className="drop-steps is-3 mt-20 md:mt-24">
          {hood.steps.map((s, i) => (
            <li key={s.label} data-fall data-delay={(i % 3) * 0.12}>
              <span className="drop-num">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-white">{s.label}</p>
              <p className="mt-2 text-white/60 text-[0.88rem] leading-[1.55]">{s.text}</p>
            </li>
          ))}
        </ol>
      </Decision>

      {/* visual design: one board */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={visual.heading} className="drop-head mt-6" />
        <VisualBoard visual={visual} slug={p.slug} />
      </section>

      {/* the icon: six directions as pills, the wax seal kept, then the sheet and the home screen */}
      <Decision s={seal}>
        <Picture src={seal.images[0].src} caption={seal.images[0].caption} className="mt-16 md:mt-20" />
        <Picture src={seal.images[1].src} caption={seal.images[1].caption} small className="mt-16 md:mt-24" />
      </Decision>

      {/* what I learned: two short lines, big */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>What I learned</Mark>
        <div className="mt-10 grid gap-14 md:gap-16">
          {reflection.learned.map((l) => (
            <div key={l.title}>
              <p data-lines className="drop-statement drop-statement-ink drop-statement-sm mx-auto max-w-[44rem]">{l.title}</p>
              <p data-lines data-delay="0.15" className="drop-sub !mt-4">{l.text}</p>
            </div>
          ))}
        </div>
      </section>

      <Closing p={p} next={next} className="mt-28 md:mt-40" />
    </>
  );
};


// ---------------------------------------------------------------- Even
const EVEN_INK = ["#C5283D", "#15120F", "#1D4ED8", "#15803D"];
const EvenPage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], exploration = S("Exploration")[0];
  const [sign, rail] = S("Design");
  const [palette, themes] = S("Visual design");
  const engineering = S("Engineering")[0], [ios, both] = S("iOS"), impact = S("Impact")[0], next = S("What's next")[0];
  return (
    <>
      <Opening p={p} problem={problem} solution={solution} heroBg={bgOf(ios.flows[0].tone)}
        hero={<div data-fall data-delay="0.35" className="relative w-[90%] md:w-[72%] drop-shadow-[0_40px_50px_rgba(10,20,30,0.35)]"><Device kind="laptop" {...p.laptopDemo} className="w-full" /></div>} />

      {/* exploration: the sketches, the first one wide, then the rest two by two */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Exploration</Mark>
        <Letters text={exploration.heading} className="drop-head mt-6" />
        {paras(exploration.body).map((b) => <p key={b} data-lines className="drop-sub">{b}</p>)}
        <Prints items={exploration.carousel} label="sketch" />
      </section>

      {/* design: the panel as a station sign, the route and reach screens wide */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Design</Mark>
        <Letters text={sign.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{sign.body}</p>
        <div className="mt-16 md:mt-20 grid gap-16 md:gap-24 max-w-[48rem] mx-auto">
          {sign.media.map((m) => <Screen key={m.src} m={m} />)}
        </div>
      </section>

      {/* every tool on one rail: the two recordings side by side, staggered */}
      <section className="drop-center mt-32 md:mt-48 px-5 md:px-10">
        <Letters text={rail.heading} className="drop-head" />
        <p data-lines className="drop-sub">{rail.body}</p>
        <LaptopReel frame={p.laptopDemo.frame} items={rail.web.map((m, i) => ({ ...m, title: ["The rail", "The tour"][i] }))} />
      </section>

      {/* the engineering call on a dark band: the router moved into the browser */}
      <Decision s={engineering} dark mark="Engineering">
        <p data-lines className="mt-10 max-w-[36rem] text-white/70 leading-[1.6]">{engineering.body}</p>
        <ol className="drop-steps is-3 mt-20 md:mt-24">
          {engineering.steps.map((s, i) => (
            <li key={s.label} data-fall data-delay={i * 0.12}>
              <span className="drop-num">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-white">{s.label}</p>
              <p className="mt-2 text-white/60 text-[0.88rem] leading-[1.55]">{s.text}</p>
            </li>
          ))}
        </ol>
      </Decision>

      {/* visual design: the inks as strips, then the four palettes the city prints in */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={palette.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{palette.body}</p>
        <div className="drop-palette mt-16 md:mt-20 is-many" style={{ "--n": palette.brand.colors.length }}>
          <div className="drop-swatches">
            {palette.brand.colors.map((c, i) => (
              <div key={c.hex} data-curtain data-delay={i * 0.06} className="drop-swatch" style={{ background: c.hex }}>
                <span style={{ color: EVEN_INK.includes(c.hex) ? "#f3f1ea" : "#141413" }}>{c.name}<br />{c.hex}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-32 md:mt-44">
          <Letters text={themes.heading} className="drop-head" />
          {paras(themes.body).map((b) => <p key={b} data-lines className="drop-sub">{b}</p>)}
          <Prints items={themes.carousel} />
        </div>
      </section>

      {/* iPhone: the two flows as bands, then two more screens as a pair */}
      <section className="mt-32 md:mt-48">
        <div>
          <Mark>iPhone</Mark>
          <Letters text={ios.heading} className="drop-head mt-6" />
          <p data-lines className="drop-sub">{ios.body}</p>
        </div>
        {ios.flows.map((f, i) => (
          <Band key={f.label} tone={f.tone} flip={i % 2} className="mt-20 md:mt-32" mark={String(i + 1).padStart(2, "0")} title={f.label} text={f.text}>
            <Phone ph={f} className="drop-band-phone" delay={0.45} />
          </Band>
        ))}
        <div className="mt-24 md:mt-36 flex flex-col md:flex-row items-center md:items-start justify-center gap-14 md:gap-20">
          {ios.phones.map((ph, i) => (
            <figure key={ph.poster} className={`w-[15rem] md:w-[17rem] ${i ? "md:mt-32" : ""}`}>
              <Phone ph={ph} className="w-full" delay={i * 0.2} tilt={i ? 4 : -4} />
              <figcaption data-lines data-delay={0.3 + i * 0.2} className="drop-caption mt-6">{ph.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* building both at once: the desk, mid-build */}
      <section className="drop-center mt-32 md:mt-48 px-5 md:px-10">
        <Letters text={both.heading} className="drop-head" />
        <p data-lines className="drop-sub">{both.body}</p>
        <Picture src={both.image.src} caption={both.image.caption} className="mt-16 md:mt-20" />
      </section>

      {/* impact: three numbers, big */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Impact</Mark>
        <Letters text={impact.heading} className="drop-head mt-6" />
        <ul className="drop-stats mt-16 md:mt-20">
          {impact.stats.map((st, i) => (
            <li key={st.label} data-fall data-delay={i * 0.12}>
              <p className="drop-stat">{st.value}</p>
              <p className="drop-caption mt-3">{st.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <Closing p={p} next={next} className="mt-28 md:mt-40" />
    </>
  );
};

// ---------------------------------------------------------------- Joydrop
const JOY_INK = ["#0D0B09", "#1C1612", "#7B2FFF", "#8A7F74"];
const JoydropPage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], ios = S("Engineering")[0], redesign = S("Visual design")[0];
  const [feed, onboarding] = S("Design decision");
  const [communities, notifs, inapp, search] = S("Core flows");
  const web = S("Web")[0], impact = S("Impact")[0];
  return (
    <>
      <Opening p={p} problem={problem} solution={solution} heroBg={bgOf(solution.phoneDemo.tone)} />
      <section className="mt-20 md:mt-32">
        <Band tone={solution.phoneDemo.tone} mark="The app" title="Start to finish" text={solution.phoneDemo.caption}>
          <Phone ph={solution.phoneDemo} className="drop-band-phone" delay={0.45} />
        </Band>
      </section>

      {/* getting to iOS, on a dark band */}
      <Decision s={ios} dark mark="Getting to iOS">
        <p data-lines className="mt-10 max-w-[36rem] text-white/70 leading-[1.6]">{ios.body}</p>
      </Decision>

      {/* the redesign: the login before and after beside the palette, as one board */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Redesign</Mark>
        <Letters text={redesign.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{redesign.body}</p>
        <div className="drop-joyboard">
          <Wipe c={redesign.compare} stage="drop-wipe drop-joyboard-wipe" />
          <div className="drop-swatches drop-joyboard-sw" style={{ "--n": redesign.brand.colors.length }}>
            {redesign.brand.colors.map((c, i) => (
              <div key={c.hex} data-curtain data-delay={0.1 + i * 0.06} className="drop-swatch" style={{ background: c.hex }}>
                <span style={{ color: JOY_INK.includes(c.hex) ? "#f3f1ea" : "#141413" }}>{c.name}<br />{c.hex}</span>
              </div>
            ))}
          </div>
        </div>
        <p data-lines className="drop-caption mt-8 mx-auto max-w-[30rem]">{redesign.compare.caption}</p>
      </section>

      {/* the feed call on a dark band: the Figma version, then the three screens that replaced it */}
      <Decision s={feed} dark>
        <Picture src={feed.image.src} caption={feed.image.caption} small className="mt-16 md:mt-20 [&_.drop-caption]:!text-white/55" />
        <Trio items={feed.carousel} dark />
      </Decision>

      {/* onboarding: the old slides, then the questionnaire and the tour as bands */}
      <Decision s={onboarding} center>
        <Picture src={onboarding.image.src} caption={onboarding.image.caption} className="mt-16 md:mt-20" />
      </Decision>
      <section className="mt-6 md:mt-10">
        {onboarding.phones.map((ph, i) => (
          <Band key={ph.poster} tone={ph.tone} flip={i % 2} className="mt-20 md:mt-28" mark={String(i + 1).padStart(2, "0")} title={["The questionnaire", "The tour"][i]} text={ph.caption.replace(/^The (questionnaire|tour): (.)/, (_, __, c) => c.toUpperCase())}>
            <Phone ph={ph} className="drop-band-phone" delay={0.45} />
          </Band>
        ))}
      </section>

      {/* communities: what it does, then the before and after flows wide */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Communities</Mark>
        <Letters text={communities.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{communities.body}</p>
        <ul className="drop-list mt-10">
          {communities.list.map((l, i) => <li key={l} data-fall data-delay={i * 0.1}>{l}</li>)}
        </ul>
        <div className="mt-16 md:mt-20 grid gap-16 md:gap-24 max-w-[48rem] mx-auto">
          {communities.media.map((m, i) => <Screen key={m.src} m={m} bare={i === 1} />)}
        </div>
      </section>

      {/* notifications: the two pushes as a staggered pair */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Notifications</Mark>
        <Letters text={notifs.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{notifs.body}</p>
        <div className="mt-16 md:mt-24 flex flex-col md:flex-row items-center md:items-start justify-center gap-14 md:gap-20">
          {notifs.phones.map((ph, i) => (
            <figure key={ph.poster} className={`w-[15rem] md:w-[17rem] ${i ? "md:mt-32" : ""}`}>
              <Phone ph={ph} className="w-full" delay={i * 0.2} tilt={i ? 4 : -4} />
              <figcaption data-lines data-delay={0.3 + i * 0.2} className="drop-caption mt-6">{ph.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* in-app notifications and search: two before and afters side by side */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <div className="drop-pair">
          {[inapp, search].map((s) => (
            <div key={s.heading} className="text-left">
              <Wipe c={s.compare} />
              <h3 className="drop-h3">{s.heading}</h3>
              <p className="drop-pair-text">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* the web: the recordings in a MacBook, then the screens as a carousel */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>On the web</Mark>
        <Letters text={web.heading} className="drop-head mt-6" />
        {paras(web.body).map((b) => <p key={b} data-lines className="drop-sub">{b}</p>)}
        <ul className="drop-list mt-10">
          {web.list.map((l, i) => <li key={l} data-fall data-delay={i * 0.1}>{l}</li>)}
        </ul>
        <LaptopReel bare items={web.web.map((m, i) => ({ ...m, title: ["The feed", "Communities"][i] }))} />
        <Prints items={web.webStrip.map((w) => ({ src: w.src, title: w.label }))} label="screen" />
      </section>

      {/* impact: three numbers, big */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Impact</Mark>
        <Letters text={impact.heading} className="drop-head mt-6" />
        <ul className="drop-stats mt-16 md:mt-20">
          {impact.stats.map((st, i) => (
            <li key={st.label} data-fall data-delay={i * 0.12}>
              <p className="drop-stat">{st.value}</p>
              <p className="drop-caption mt-3">{st.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <Closing p={p} className="mt-28 md:mt-40" />
    </>
  );
};

// ---------------------------------------------------------------- Utter
// the Watch Ultra frame has a solid screen, so the recording sits on top of it (same numbers as Case.jsx)
const Watch = ({ w, className = "", delay }) => (
  <div data-fall data-delay={delay} className={className}>
    <div className="relative w-full aspect-[1347/2148] drop-shadow-[0_30px_40px_rgba(0,0,0,0.3)]">
      <img src={w.frame} alt="" className="absolute inset-0 w-full h-full" />
      <div className="absolute overflow-hidden bg-black rounded-[14%/11.5%]" style={{ left: "9.6%", top: "21.6%", width: "75.2%", height: "56.7%" }}>
        <Clip mp4={w.mp4} webm={w.webm} className="w-full h-full object-cover" />
      </div>
    </div>
  </div>
);

const UtterPage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], exploration = S("Exploration")[0];
  const decisions = S("Design decisions")[0], visual = S("Visual design")[0], final = S("Final")[0], impact = S("Impact")[0];
  const { watch, phone } = solution.duo;
  return (
    <>
      <Opening p={p} problem={problem} solution={solution} heroBg={p.heroImage} hero={<span />} />

      {/* the watch and the phone, each on its own photo */}
      <section>
        <Band tone={watch.tone} className="mt-20 md:mt-32" mark="01" title="On the watch" text={watch.caption}>
          <Watch w={watch} className="drop-band-watch" delay={0.45} />
        </Band>
        <Band tone={phone.tone} flip className="mt-20 md:mt-32" mark="02" title="On the iPhone" text={phone.caption}>
          <Phone ph={phone} className="drop-band-phone" delay={0.45} />
        </Band>
      </section>

      {/* how a memo travels, on a dark band */}
      <section className="drop-dark mt-32 md:mt-48">
        <div className="max-w-[48rem] mx-auto px-5 md:px-10">
          <Mark className="!text-white/55">How it travels</Mark>
          <p data-lines className="drop-statement mt-8">Wrist to inbox</p>
          <ol className="drop-steps is-5 mt-20 md:mt-24">
            {solution.steps.map((st, i) => (
              <li key={st.label} data-fall data-delay={i * 0.1}>
                <span className="drop-num">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-4 text-white">{st.label}</p>
                <p className="mt-2 text-white/60 text-[0.88rem] leading-[1.55]">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* exploration: the two moodboards, sketches then the device */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Exploration</Mark>
        <Letters text={exploration.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{exploration.body}</p>
        <div className="mt-16 md:mt-20 grid gap-16 md:gap-24 max-w-[48rem] mx-auto">
          {/* the sketches full width; the device board smaller, centred under it */}
          {exploration.board.clusters.map((c, i) => <Screen key={c.src} m={{ src: c.src, title: c.label }} bare className={i ? "mx-auto w-full md:w-[64%]" : ""} />)}
        </div>
      </section>

      {/* the three calls on a dark band: the options, the sketch it came from, and why */}
      <section className="drop-dark mt-32 md:mt-48">
        <div className="max-w-[48rem] mx-auto px-5 md:px-10">
          <Mark className="!text-white/55">Design decisions</Mark>
          <p data-lines className="drop-statement mt-8">{decisions.heading}</p>
          {decisions.decisions.map((d, k) => (
            <div key={d.sketch.label} className="mt-24 md:mt-32">
              <span data-fall className="drop-num">{String(k + 1).padStart(2, "0")}</span>
              <div className="mt-6 flex flex-wrap gap-3">
                {d.options.map((o, i) => (
                  <span key={o} data-fall data-delay={i * 0.1} className={`drop-pill ${i === d.chose ? "is-on" : "is-off"}`}>{o}</span>
                ))}
              </div>
              <div data-curtain data-delay="0.2" className="drop-curtain drop-sketch mt-12"><img data-curtain-media src={d.sketch.src} alt={d.sketch.label} loading="lazy" className="block w-full h-auto" /></div>
              <p data-lines className="mt-8 max-w-[32rem] text-white/70 leading-[1.6]">{d.why}</p>
            </div>
          ))}
        </div>
      </section>

      {/* visual design: the three iPhone screens, staggered */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={visual.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{visual.body}</p>
        <div className="mt-16 md:mt-24 flex flex-col md:flex-row items-center md:items-start justify-center gap-14 md:gap-10">
          {visual.carousel.map((c, i) => (
            <figure key={c.src} className={`w-[15rem] md:w-[16rem] ${i === 1 ? "md:mt-24" : ""}`}>
              <div data-fall data-delay={i * 0.18} data-tilt={(i - 1) * 4}><img src={c.src} alt="" loading="lazy" className="w-full h-auto drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" /></div>
              <figcaption data-lines data-delay={0.3 + i * 0.18} className="drop-caption mt-6">{c.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* the final app: the watch states, then the watch turning on its band */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Final app</Mark>
        <Letters text={final.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{final.body}</p>
        <div className="mt-16 md:mt-20 grid gap-16 md:gap-20 max-w-[48rem] mx-auto">
          {final.images.map((m, i) => <Screen key={m.src} m={m} bare className={`mx-auto ${["w-full md:w-[82%]", "w-[70%] md:w-[52%]"][i]}`} />)}
        </div>
        <Screen m={{ mp4: final.video.src, caption: final.video.caption }} bare className="mt-20 md:mt-28 mx-auto w-[86%] md:w-[46%]" />
      </section>

      {/* impact: three numbers, big */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Impact</Mark>
        <Letters text={impact.heading} className="drop-head mt-6" />
        <ul className="drop-stats mt-16 md:mt-20">
          {impact.stats.map((st, i) => (
            <li key={st.label} data-fall data-delay={i * 0.12}>
              <p className="drop-stat">{st.value}</p>
              <p className="drop-caption mt-3">{st.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <Closing p={p} className="mt-28 md:mt-40" />
    </>
  );
};

// ---------------------------------------------------------------- CellScope
const CellScopePage = ({ p, S }) => {
  const solution = S("Solution")[0], problem = S("Problem")[0], [wire, model] = S("Engineering");
  const memory = S("Design decision")[0], api = S("API")[0], visual = S("Visual design")[0], impact = S("Impact")[0], next = S("What's next")[0];
  return (
    <>
      <Opening p={p} problem={problem} solution={solution}
        hero={<video data-curtain-media autoPlay muted loop playsInline poster={p.heroVideo.poster} className="absolute inset-0 w-full h-full object-cover"><source src={p.heroVideo.mp4} type="video/mp4" /></video>} />
      <section className="mt-16 md:mt-20 px-5 md:px-10">
        {solution.clips.map((m) => <Screen key={m.mp4} m={m} className="max-w-[48rem] mx-auto" />)}
      </section>

      {/* reading the wire: the decoder and its code, then the register inspector, on a dark band */}
      <Decision s={wire} dark mark="Engineering">
        <p data-lines className="mt-10 max-w-[36rem] text-white/70 leading-[1.6]">{wire.body}</p>
        <CodeSteps items={wire.steps} />
        {wire.clips.map((m) => <Screen key={m.mp4} m={m} className="mt-16 md:mt-20 [&_.drop-caption]:!text-white/55" />)}
      </Decision>

      {/* the physics model, four steps on the page */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Letters text={model.heading} className="drop-head" />
        <p data-lines className="drop-sub">{model.body}</p>
        <Steps items={model.steps} dark={false} className="mt-16 md:mt-20 max-w-[48rem] mx-auto" />
      </section>

      {/* the design call, with the polling code */}
      <Decision s={memory}>
        <CodeSteps items={memory.steps} dark={false} />
      </Decision>

      {/* two ways in */}
      <section className="drop-text mt-28 md:mt-40">
        <Row label="API">
          <p data-lines className="drop-lede font-medium">{api.heading}</p>
          <p data-lines>{api.body}</p>
        </Row>
      </section>

      {/* visual design: the phone layouts beside the palette and the two typefaces, as one board */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={visual.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{visual.body}</p>
        <VisualBoard visual={{ ...visual, phones: visual.images }} slug={p.slug} />
      </section>

      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Impact</Mark>
        <Letters text={impact.heading} className="drop-head mt-6" />
        <Stats stats={impact.stats} />
      </section>

      <Closing p={p} next={next} className="mt-28 md:mt-40" />
    </>
  );
};

// ---------------------------------------------------------------- Lumon
const LumonPage = ({ p, S }) => {
  const solution = S("Solution")[0], research = S("Research")[0], hall = S("Down the hall")[0], engineering = S("Engineering")[0], visual = S("Visual design")[0], next = S("What's next")[0];
  return (
    <>
      {/* the retro terminal on a pale desk, booting: the Lumon globe draws itself on its screen */}
      <Opening p={p} problem={null} solution={solution}
        hero={<div data-curtain-media className="lumon-desk absolute inset-0 grid place-items-center"><img src={p.terminal} alt="The Lumon terminal booting up, the globe drawing itself on its screen" className="w-[78%] md:w-[62%] h-auto drop-shadow-[0_30px_40px_rgba(20,30,40,0.22)]" /></div>} />
      {/* refining, a finished file and the Music Dance Experience, one recording at a time */}
      <section className="px-5 md:px-10">
        <LaptopReel bare items={solution.clips} />
      </section>

      {/* inspiration: two stills from the show, side by side */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Inspiration</Mark>
        <Letters text={research.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{research.body}</p>
        <div className="mt-16 md:mt-20 grid md:grid-cols-2 gap-12 md:gap-6 max-w-[48rem] mx-auto">
          {research.clips.map((m, i) => <Screen key={m.mp4} m={m} bare delay={i * 0.12} className={i ? "md:mt-16" : ""} />)}
        </div>
      </section>

      {/* the rest of the site: the security office, the Overtime Contingency and the Waffle Party */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Down the hall</Mark>
        <Letters text={hall.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{hall.body}</p>
        <div className="mt-16 md:mt-20"><LaptopReel bare items={hall.clips} /></div>
      </section>

      <Decision s={engineering} dark mark="Engineering">
        <p data-lines className="mt-10 max-w-[36rem] text-white/70 leading-[1.6]">{engineering.body}</p>
        <Steps items={engineering.steps} className="mt-20 md:mt-24" />
      </Decision>

      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Visual design</Mark>
        <Letters text={visual.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{visual.body}</p>
        <Palette colors={visual.brand.colors} />
      </section>

      <Closing p={p} next={next} className="mt-28 md:mt-40" />
    </>
  );
};

// ---------------------------------------------------------------- Zoomies
const ZoomiesPage = ({ p, S }) => {
  const solution = S("Solution")[0], why = S("Why I made it")[0], sprites = S("Process")[0];
  const [sky, things, colours] = S("Visual design"), decision = S("Design decision")[0];
  const d = p.landscapeDemo;
  return (
    <>
      <Opening p={p} problem={null} solution={solution}
        hero={<div className="absolute inset-0 grid place-items-center" style={{ background: p.grain }}><div data-fall data-delay="0.35" className="w-[82%] md:w-[64%]"><Device kind="landscape" frame={d.frame} mp4={d.mp4} poster={d.poster} className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" /></div></div>} />

      {/* why: a short note */}
      <section className="drop-text mt-20 md:mt-28">
        <Row label="Why I made it">
          <p data-lines className="drop-lede font-medium">{why.heading}</p>
          <p data-lines>{why.body}</p>
        </Row>
      </section>

      {/* sprites: drawing them in Pixilart, then every strip playing */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>Sprites</Mark>
        <Letters text={sprites.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{sprites.body}</p>
        <LaptopReel frame={sprites.mac.frame} items={[{ ...sprites.mac, title: "Pixilart" }]} />
        <div data-fall className="drop-sprites max-w-[48rem] mx-auto text-left"><Sprites still sheets={sprites.sprites} /></div>
      </section>

      {/* the world: the clouds, the things on the road, and the colours, one after another */}
      <section className="mt-32 md:mt-48 px-5 md:px-10">
        <Mark>World</Mark>
        <Letters text={sky.heading} className="drop-head mt-6" />
        <p data-lines className="drop-sub">{sky.body}</p>
        <div data-curtain className="drop-curtain drop-shelf mt-14 md:mt-16"><AssetShelf still items={sky.assets} className="" /></div>
        <div className="mt-28 md:mt-40">
          <Letters text={things.heading} className="drop-head" />
          <p data-lines className="drop-sub">{things.body}</p>
          <div data-curtain className="drop-curtain drop-shelf mt-14 md:mt-16"><AssetShelf still items={things.assets} className="" /></div>
        </div>
        <div className="mt-28 md:mt-40">
          <Letters text={colours.heading} className="drop-head" />
          <p data-lines className="drop-sub">{colours.body}</p>
          <Palette colors={colours.brand.colors} light={["#87CFFA", "#FFD600"]} />
        </div>
      </section>

      {/* the physics call, with the code that makes it */}
      <Decision s={decision} dark>
        <CodeSteps items={decision.steps} />
      </Decision>

      <Closing p={p} className="mt-28 md:mt-40" />
    </>
  );
};

// the pieces the About page reuses
export { useDrop, Letters, Mark, Label, Curtain };

// ---------------------------------------------------------------- the page
// the apps' own typefaces, shown in the visual design board: fetched only when that case study opens,
// so the rest of the site loads just Inter and Instrument Serif
const APP_FONTS = {
  layer: "family=Jost:wght@400&family=Pinyon+Script",
  bound: "family=IM+Fell+English+SC&family=DM+Mono:wght@400",
};
const useAppFonts = (slug) => {
  useEffect(() => {
    const q = APP_FONTS[slug];
    if (!q || document.querySelector(`link[data-app-fonts="${slug}"]`)) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?${q}&display=swap`; l.dataset.appFonts = slug;
    document.head.appendChild(l);
  }, [slug]);
};

const PAGES ={ layer: LayerPage, bound: BoundPage, even: EvenPage, joydrop: JoydropPage, utter: UtterPage, cellscope: CellScopePage, lumon: LumonPage, zoomies: ZoomiesPage };

export default function CaseDrop({ slug }) {
  const root = useRef(null);
  useDrop(root);
  useAppFonts(slug);
  const p = findProject(slug);
  const Page = PAGES[slug];
  if (!p || !Page) return null;
  const S = (eyebrow) => p.sections.filter((s) => s.eyebrow === eyebrow);
  return (
    <main ref={root} className="case-drop pt-24 md:pt-28" style={{ "--accent": p.accent }}>
      <Page p={p} S={S} />
    </main>
  );
}
