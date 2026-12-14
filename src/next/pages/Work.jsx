// Work (after titarvl.framer.website/works): "works" with a bracketed count and a grid / list
// switch drawn as icons.
//   Grid: cards on an inverted panel (black in light mode, white in dark), art kept small
//         except the wide screen projects that need the room.
//   List: one tall row per project. Left half is a spec sheet (name + discipline, platform,
//         year, [ view project ]); right half is a strip of its screens running off the edge.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { featured, selected } from "../../revamp/data/projects";
import { CardVisual, Clip, Device, Grain, Roll, go, getSettled, usePageMotion } from "../shared";
import { gsap } from "../motion";
import { Footer } from "../NextApp";
import duoCardMp4 from "../../assets/case-studies/duo/duo-card.mp4";
import duoCardPoster from "../../assets/case-studies/duo/duo-card-poster.jpg";
import bHome from "../../assets/case-studies/bound/bound-card.jpg";
import jCard from "../../assets/case-studies/joydrop/joydrop-card.jpg";
import lCard from "../../assets/case-studies/layer2/layer-card.jpg";
import landscapeFrame from "../../assets/case-studies/iphone-landscape-frame.png";
import zMenu from "../../assets/case-studies/zoomies/menu-poster.jpg";
import zStart from "../../assets/case-studies/zoomies/start-poster.jpg";
import zRun from "../../assets/case-studies/zoomies/sprite-run.png";
import uRecord from "../../assets/case-studies/utter/iphone-record.png";
import uInbox from "../../assets/case-studies/utter/iphone-inbox.png";
import iphone from "../../assets/case-studies/iphone-frame.png";
import bShelves from "../../assets/case-studies/bound/shelves.jpg";
import bWire from "../../assets/case-studies/bound/wireframes.jpg";
import wopBadge from "../../assets/wop-badge.svg";
import bLedger from "../../assets/case-studies/bound/club-ledger.jpg";

// hand-picked strips where the automatic pick isn't the best look
const PICKS = {
  "iphone-duo": [{ type: "card", wide: true }], // one big look at the fold, nothing else
  bound: [
    { type: "card" },
    { type: "phone", frame: iphone, poster: bShelves },
    { type: "img", src: bWire, wide: true }, // the lo-fi core flow
    { type: "phone", frame: iphone, poster: bLedger },
  ],
  zoomies: [
    { type: "card" },
    { type: "sprite", src: zRun, frames: 8 }, // the running dog, animated off its sprite sheet
    { type: "landscape", poster: zMenu, wide: true },
    { type: "landscape", poster: zStart },
  ],
};
// keep the automatic pick but swap one slot
const SWAP = {
  utter: { 2: { type: "imgs", srcs: [uRecord, uInbox], wide: true } },
};

const all = [...featured, ...selected];
const idx = (i) => String(i + 1).padStart(3, "0");
const open = (p) => (p.link ? { href: p.link, target: "_blank", rel: "noopener noreferrer" } : { href: `#/work/${p.slug}`, onClick: go(`#/work/${p.slug}`) });
const kind = (p) => p.tags.slice(0, 2).join(", ").toLowerCase();
// these already read small on the card (a laptop, a sideways phone, a monitor), so they keep full size
const FULL = ["cellscope", "zoomies", "lumon"];
const isImg = (s) => typeof s === "string" && !/\.(mp4|webm|mov)(\?|$)/i.test(s);

// up to four pictures for a project's list strip: the card art, then screens from its sections,
// with the hero (usually landscape) dropped into the wide third slot
const shots = (p) => {
  if (PICKS[p.slug]) return PICKS[p.slug];
  const list = autoShots(p);
  Object.entries(SWAP[p.slug] || {}).forEach(([k, t]) => (list[k] = t));
  return list;
};
const autoShots = (p) => {
  const out = [];
  const seen = new Set();
  const add = (t) => { const k = t.src || t.poster || t.type; if (!k || seen.has(k)) return; seen.add(k); out.push(t); };
  (p.sections || []).forEach((s) => {
    [...(s.phonesBefore || []), ...(s.phones || [])].forEach((ph) => ph.poster && add({ type: "phone", kind: ph.kind, frame: ph.frame, poster: ph.poster }));
    if (s.phoneDemo?.poster) add({ type: "phone", kind: s.phoneDemo.kind, frame: s.phoneDemo.frame, poster: s.phoneDemo.poster });
    if (isImg(s.phoneImage)) add({ type: "img", src: s.phoneImage });
    (s.pair || []).forEach((x) => isImg(x.phoneImage) && add({ type: "img", src: x.phoneImage }));
    if (isImg(s.image?.src || s.image)) add({ type: "img", src: s.image?.src || s.image });
    (s.images || []).forEach((x) => isImg(x?.src || x) && add({ type: "img", src: x?.src || x }));
    (s.media || []).forEach((m) => (Array.isArray(m.src) ? m.src : [m.src]).forEach((x) => isImg(x?.src || x) && add({ type: "img", src: x?.src || x })));
    (s.clips || []).forEach((c) => c.poster && add({ type: "img", src: c.poster }));
  });
  const hero = p.heroImage || p.heroVideo?.poster;
  const rest = out.slice(0, 3);
  const list = [{ type: "card" }, ...rest.slice(0, 1)];
  list.push(hero ? { type: "img", src: hero, wide: true } : rest[1] ? { ...rest[1], wide: true } : { type: "card", wide: true });
  list.push(...rest.slice(hero ? 1 : 2, hero ? 3 : 3));
  return list.slice(0, 4);
};

const Tile = ({ p, t }) => (
  <div className={`relative shrink-0 h-full overflow-hidden bg-[var(--fg)] flex items-center justify-center ${t.wide ? "aspect-[16/10]" : "aspect-[4/5]"}`}>
    {t.type === "card" && <div className="absolute inset-[10%] flex items-center justify-center [&_img]:object-contain [&_video]:object-contain"><CardVisual p={p} /></div>}
    {t.type === "phone" && <Device kind={t.kind || "phone"} frame={t.frame} poster={t.poster} className="h-[82%]" />}
    {t.type === "img" && <img src={t.src} alt="" loading="lazy" className="absolute inset-[8%] w-[84%] h-[84%] object-contain" />}
    {t.type === "imgs" && <div className="absolute inset-[8%] flex items-center justify-center gap-[6%]">{t.srcs.map((src) => <img key={src} src={src} alt="" loading="lazy" className="h-full w-auto object-contain" />)}</div>}
    {t.type === "landscape" && <div className="absolute inset-[12%] flex items-center justify-center"><Device kind="landscape" frame={landscapeFrame} poster={t.poster} className="w-full" /></div>}
    {t.type === "sprite" && <div className="sprite-run w-[55%] aspect-square" style={{ backgroundImage: `url(${t.src})`, "--frames": t.frames }} />}
  </div>
);

// the cards show the work itself on a bright grainy colour (after rachelchen.tech), not black panels
const CARD_TONE = {
  cellscope: "radial-gradient(120% 100% at 20% 0%, #F5F9FF 0%, #D6E6FA 50%, #A9C8F0 100%)",
  lumon: "radial-gradient(120% 100% at 30% 0%, #1E4A66 0%, #0D2A42 55%, #061827 100%)",
  even: "radial-gradient(120% 100% at 20% 0%, #EEF3FF 0%, #C9D8FF 45%, #8FADF7 100%)",
  utter: "radial-gradient(120% 100% at 20% 0%, #FBF4E4 0%, #F1DDB0 45%, #E2BF79 100%)",
};
// each card plays the app itself: one real interaction from the case study, in its device
// each card takes the shape that suits its work: tall for phones, wide for screens and the game
const SHAPE = {
  joydrop: "aspect-[4/5]", layer: "aspect-[4/5]", bound: "aspect-[4/5]", even: "aspect-[4/5]",
  utter: "aspect-[3/2]", cellscope: "aspect-[16/10]", zoomies: "aspect-[16/9]", lumon: "aspect-[16/10]",
};
// which cards go in the left column, picked so both columns end at about the same height
const LEFT = ["joydrop", "even", "bound", "cellscope"];
// card order on the page: Even before Bound
const ORDER = ["joydrop", "utter", "layer", "even", "bound"];
const ordered = [...all].sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99));
// card backdrops picked by hand: Even in the app's own blue, Bound on the research chat's photo
const CARD_BG = {
};
const FULLBLEED = ["even", "utter", "iphone-duo", "zoomies", "bound", "joydrop", "layer", "lumon"]; // no colour panel, the content fills the card
const FLOW = { layer: 1, bound: 1 }; // which of the Solution flows to show
// the panel behind a project's cover (none when the art fills it); the case page uses it too
export const coverTone = (p) => FULLBLEED.includes(p.slug) ? undefined : (CARD_BG[p.slug] || appClip(p)?.tone) || p.grain || CARD_TONE[p.slug] || "neutral";
const appClip = (p) => {
  const sol = p.sections?.[0] || {};
  if (p.slug in FLOW && sol.flows?.[FLOW[p.slug]]) { const f = sol.flows[FLOW[p.slug]]; return { kind: f.kind || "phone", frame: f.frame, mp4: f.mp4, poster: f.poster, tone: f.tone }; }
  if (sol.phoneDemo?.mp4) return { kind: "phone", ...sol.phoneDemo };
  return null;
};
export const CardArt = ({ p }) => {
  // full-bleed: the recording or photo is the whole card
  if (p.slug === "utter" && p.heroImage) return <img src={p.heroImage} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />;

  // Bound: the ink start screen (blackletter over the oil painting), in its frame
  // Bound: the wax seal icon on a real home screen, filling the card
  // Layer: the routine review on a phone, lying on cork and linen
  if (p.slug === "layer") return <img src={lCard} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[50%_62%]" />;
  if (p.slug === "bound") return <img src={bHome} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[52%_50%]" />;
  // Lumon: the retro terminal booting on a pale desk, the globe drawing itself on its screen
  if (p.slug === "lumon" && p.terminal) return (
    <div className="lumon-desk absolute inset-0 grid place-items-center">
      <img src={p.terminal} alt="" loading="lazy" className="w-[74%] h-auto drop-shadow-[0_18px_24px_rgba(20,30,40,0.2)]" />
    </div>
  );
  // Zoomies: the pixel dog's run cycle, on the game's own flat sky
  if (p.slug === "zoomies") return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: "#87CFFA" }}>
      <div className="sprite-run h-[78%] aspect-square" style={{ backgroundImage: `url(${zRun})`, "--frames": 8 }} />
    </div>
  );
  // CellScope: just the dashboard screen, no laptop around it
  if (p.slug === "cellscope" && p.cardDemo?.mp4) return (
    <div className="absolute inset-0 flex items-center justify-center">
      <Clip mp4={p.cardDemo.mp4} poster={p.cardDemo.poster} className="w-[84%] h-auto shadow-[0_12px_30px_-12px_rgba(30,60,110,0.35)]" />
    </div>
  );
  // Even: the reach dial turning on the web app, cropped tall so the ring fills the card
  if (p.slug === "even" && p.cardDemo?.mp4) return <Clip mp4={p.cardDemo.mp4} poster={p.cardDemo.poster} className="absolute inset-0 w-full h-full object-cover" />;
  // Joydrop: the app in hand, sending a joydrop
  if (p.slug === "joydrop") return <img src={jCard} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[78%_50%]" />;
  if (p.slug === "iphone-duo") return <Clip mp4={duoCardMp4} poster={duoCardPoster} className="absolute inset-0 w-full h-full object-cover scale-[1.06]" />;
  const c = appClip(p);
  if (c) { const { tone, ...d } = c; return <div className="absolute inset-0 flex items-center justify-center"><Device {...d} className="h-[78%]" /></div>; }
  return <div className="absolute inset-[14%] flex items-center justify-center [&_img]:object-contain [&_video]:object-contain"><CardVisual p={p} /></div>;
};
const GridCard = ({ p, i }) => (
  <a {...open(p)} data-item data-slug={p.slug} className="group block">
    <Grain tone={FULLBLEED.includes(p.slug) ? undefined : (CARD_BG[p.slug] || appClip(p)?.tone) || p.grain || CARD_TONE[p.slug] || "neutral"} className={`relative overflow-hidden rounded-[10px] transition-opacity duration-300 group-hover:opacity-70 ${SHAPE[p.slug] || "aspect-square"}`}>
      {/* Utter sits a little closer on this page so the watch and phone fill the card */}
      <div className={`absolute inset-0 ${p.slug === "utter" ? "scale-[1.18]" : ""}`}>
        <CardArt p={p} />
      </div>
    </Grain>
    <div className="mt-4 flex items-baseline gap-2 text-[0.95rem]">
      <p className="group-hover:text-[var(--ink)] group-hover:font-medium transition-colors">{p.name}</p>
      <span className="text-[var(--line)]">/</span>
      <p className="text-[var(--muted)] truncate">{kind(p)}</p>
    </div>
  </a>
);

const ListRow = ({ p }) => (
  <a {...open(p)} data-item data-slug={p.slug} className="group grid md:grid-cols-[0.75fr_1.25fr] gap-6 md:gap-4 py-5 md:py-6 border-b border-[var(--fg)]">
    <div className="mono uppercase text-xs md:text-sm leading-[1.5] flex flex-col justify-between gap-10 min-h-[8rem]">
      <div className="flex justify-between gap-6">
        <p>{p.name}<br /><span className="text-[var(--muted)]">{p.tags.join(" & ")}</span></p>
        <p className="text-right">{p.platform || "—"}</p>
      </div>
      <div className="flex justify-between gap-6">
        <p>{p.year || "—"}</p>
        <p className="whitespace-nowrap">[ <Roll>{p.link ? "Visit site" : "View project"}</Roll> ]</p>
      </div>
    </div>
    <div className="flex gap-2 h-[11rem] md:h-[17rem] overflow-hidden">
      {shots(p).map((t, k) => <Tile key={k} p={p} t={t} />)}
    </div>
  </a>
);

// The hover note (shared by both views): point at a project and it stays strong while the rest
// fade, and a bordered, frosted note follows the cursor with the project's summary.
const useHoverNote = () => {
  const [on, setOn] = useState(null);
  const note = useRef(null);
  const at = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0, live: false });

  // the note eases after the pointer instead of sticking to it, and flips left near the right edge
  const tick = () => {
    const a = at.current;
    a.x += (a.tx - a.x) * 0.2;
    a.y += (a.ty - a.y) * 0.2;
    if (note.current) note.current.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
    a.raf = Math.abs(a.tx - a.x) + Math.abs(a.ty - a.y) > 0.3 ? requestAnimationFrame(tick) : 0;
  };
  const place = (x, y, snap) => {
    const a = at.current;
    const w = note.current?.offsetWidth || 0;
    const h = note.current?.offsetHeight || 0;
    a.tx = x + 24 + w > window.innerWidth - 12 ? x - w - 24 : x + 24;
    a.ty = Math.min(y + 20, window.innerHeight - h - 12);
    if (snap || !a.live) { a.x = a.tx; a.y = a.ty; a.live = true; }
    if (!a.raf) a.raf = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(at.current.raf), []);
  const leave = () => { setOn(null); at.current.live = false; };

  // spread onto each project link
  const bind = (q) => ({
    onPointerEnter: (e) => { setOn(q.slug); if (e.pointerType === "mouse") place(e.clientX, e.clientY); },
    onPointerMove: (e) => e.pointerType === "mouse" && place(e.clientX, e.clientY),
    onFocus: (e) => { const r = e.currentTarget.getBoundingClientRect(); setOn(q.slug); place(r.left + r.width * 0.5, r.top + r.height * 0.3, true); },
    onBlur: leave,
  });
  const p = all.find((q) => q.slug === on);
  const Note = (
    <div ref={note} aria-hidden className={`work-note${p ? " is-on" : ""}`}>
      {p && <p>{p.summary || p.tagline}</p>}
    </div>
  );
  return { on, bind, leave, Note };
};

// List view (after motherdesign.com/work): the names set huge, one per line, each over a rule as
// long as the word.
const short = (p) => p.name.replace(/\s+Case Study$/i, "");
const NameList = () => {
  const { on, bind, leave, Note } = useHoverNote();
  return (
    <div className="work-list" data-active={on || undefined} onPointerLeave={leave}>
      {ordered.map((q) => (
        <a key={q.slug} {...open(q)} {...bind(q)} data-item data-slug={q.slug}
          className={`work-name${q.slug === on ? " is-on" : ""}`} aria-label={`${q.name}: ${q.tagline}`}>
          <span className="work-word">{short(q)}</span>
          {/* on touch screens there's no hover, so the one-liner sits under the name instead */}
          <span className="work-tag">{q.tagline}</span>
        </a>
      ))}
      {Note}
    </div>
  );
};

// Image view, exactly after motherdesign.com/work (measured at 1440): one landscape shape for every
// card (335 x 258, about 1.3 : 1), two sizes, a quarter or a half of the 12-column grid, 20px apart,
// in Mother's row patterns: small small big, big big, four small, big small small, and so on.
// The name in 16px semibold, the one-liner in 16px grey, 12px under the picture.
// the image view's own order and sizes (picked by hand): Joydrop big with Utter and Layer small beside
// it, Even and Lumon side by side, then four small. Anything new goes small, at the end.
const GRID = [["joydrop", 6], ["utter", 3], ["layer", 3], ["even", 6], ["lumon", 6], ["bound", 3], ["cellscope", 3], ["iphone-duo", 3], ["zoomies", 3]];
const gridOrder = [...GRID.map(([slug]) => ordered.find((q) => q.slug === slug)).filter(Boolean), ...ordered.filter((q) => !GRID.some(([slug]) => slug === q.slug))];
const span = (q) => GRID.find(([slug]) => slug === q.slug)?.[1] || 3;
const ImageGrid = () => {
  return (
    <div className="work-grid">
      {gridOrder.map((q) => (
        <a key={q.slug} {...open(q)} data-item data-slug={q.slug}
          className={`work-tile ${span(q) === 6 ? "is-big" : "is-small"}`} style={{ "--c": `span ${span(q)}` }}>
          <Grain tone={coverTone(q)}
            className="work-tile-art relative overflow-hidden">
            {/* darkens on hover (the veil is the ::after on the tile) */}
            <div className="work-tile-zoom absolute inset-0" style={{ "--s": q.slug === "utter" ? 1.18 : 1 }}>
              <CardArt p={q} />
            </div>
          </Grain>
          {/* the name draws an underline in from the left on hover, and lets it go to the right */}
          <p className="work-tile-name"><span className="work-ul">{q.name}</span></p>
          <p className="work-tile-tag">{q.tagline}</p>
        </a>
      ))}
    </div>
  );
};

// small square-glyph toggles instead of words
const GridIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden><rect x="1" y="1" width="7" height="7" /><rect x="10" y="1" width="7" height="7" /><rect x="1" y="10" width="7" height="7" /><rect x="10" y="10" width="7" height="7" /></svg>
);
const ListIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden><rect x="1" y="2" width="16" height="3" /><rect x="1" y="7.5" width="16" height="3" /><rect x="1" y="13" width="16" height="3" /></svg>
);

export default function Work() {
  const root = useRef(null);
  const [view, setViewState] = useState(() => { try { return sessionStorage.getItem("work-view") || "grid"; } catch { return "grid"; } });
  const setView = (v) => { setViewState(v); try { sessionStorage.setItem("work-view", v); } catch { /* private mode */ } };
  usePageMotion(root);

  // switching views: the new layout's items rise in one after another. On arrival they wait
  // for the slide and the inked title, so the heading is the first thing you see.
  // (tracked by "has the intro actually played", so React's double-run of effects in dev
  // can't skip the wait)
  // the cards are simply there with the page (no staggered rise)

  return (
    <main ref={root} className="pt-[7.5rem] md:pt-[10rem]">
      {/* full width, like Mother's index: the page runs edge to edge with a small gutter */}
      <div className="px-4 md:px-5">
        {/* the title on the left (styled like the Resume page's) with the Image / List switch under
            it, and the Wall of Portfolios badge pinned on the right like a sticker on a board.
            Raised above the work so its tooltip isn't hidden under it. */}
        <header className="relative z-10 flex flex-wrap items-start justify-between gap-x-6 gap-y-4 pb-10 md:pb-14">
          <div>
            <h1 className="res-title">Works</h1>
            <div className="work-view mt-3" role="group" aria-label="View">
              <span>View:</span>
              {[["grid", "Image"], ["list", "List"]].map(([v, label], k) => (
                <span key={v}>
                  {k > 0 && <span aria-hidden> / </span>}
                  <button type="button" aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>
                </span>
              ))}
            </div>
          </div>
          <a href="https://www.wallofportfolios.in/portfolios/ritika-joshi/" target="_blank" rel="noopener noreferrer"
            className="wop-badge" aria-label="Featured on Wall of Portfolios, 2026">
            <img src={wopBadge} alt="Featured on Wall of Portfolios, 2026 badge" width="52" height="96" draggable={false} />
            {/* a label above it on hover, in the dock's tooltip style */}
            <span aria-hidden className="wop-tip">Featured on Wall of Portfolios</span>
          </a>
        </header>
        {view === "list" ? <NameList /> : <ImageGrid />}
      </div>
      {/* the footer runs the full width, on the same gutter as the grid */}
      <div className="px-4 md:px-5 work-foot"><Footer /></div>
    </main>
  );
}
