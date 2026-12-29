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
import { Tags } from "../Tags";
import { Footer } from "../NextApp";
import duoCardMp4 from "../../assets/case-studies/duo/duo-card.mp4";
import duoCardPoster from "../../assets/case-studies/duo/duo-card-poster.jpg";
import bHome from "../../assets/case-studies/bound/bound-cover.jpg";
import jCard from "../../assets/case-studies/joydrop/joydrop-card-send.jpg";
import evCard from "../../assets/case-studies/even/even-card.jpg";
import lCard from "../../assets/case-studies/layer2/layer-card.jpg";
import landscapeFrame from "../../assets/case-studies/iphone-landscape-frame.png";
import zMenu from "../../assets/case-studies/zoomies/menu-poster.jpg";
import zStart from "../../assets/case-studies/zoomies/start-poster.jpg";
import zRun from "../../assets/case-studies/zoomies/sprite-run.png";
import uRecord from "../../assets/case-studies/utter/v2/onboarding-1.webp";
import uInbox from "../../assets/case-studies/utter/v2/inbox.webp";
import iphone from "../../assets/case-studies/iphone-frame.png";
import bShelves from "../../assets/case-studies/bound/shelves.jpg";
import bWire from "../../assets/case-studies/bound/wireframes.jpg";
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
  if (p.slug === "bound") return <img src={bHome} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[45%_45%]" />;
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
  if (p.slug === "even") return <img src={evCard} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[50%_45%]" />;
  // Joydrop: the app in hand, sending a joydrop
  if (p.slug === "joydrop") return <img src={jCard} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[50%_40%]" />;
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

// List view: an index of the work, like the contents page of a book. A quiet header row names the
// columns; each project is one compact row: number, name (in the header serif) with its kind, the
// one-liner, its tags, the year and an arrow. Pointing at a row opens a small cover inside the row,
// just before the name, and dims the other rows, so nothing floats over the text. Phones show the
// cover in every row.
const short = (p) => p.name.replace(/\s+Case Study$/i, "");
const Cover = ({ q }) => (
  <Grain tone={coverTone(q)} className="relative overflow-hidden w-full h-full">
    <div className="absolute inset-0" style={q.slug === "utter" ? { transform: "scale(1.18)" } : undefined}><CardArt p={q} /></div>
  </Grain>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const NameList = ({ items = ordered }) => {
  const [on, setOn] = useState(null);
  return (
    <div className="wx" data-active={on || undefined} onPointerLeave={() => setOn(null)}>
      <div className="wx-head" aria-hidden>
        <span>No.</span><span>Project</span><span className="wx-c-line">About</span><span className="wx-c-tags">Built with</span><span className="wx-c-year">Year</span><span />
      </div>
      {items.map((q, k) => (
        <a key={q.slug} {...open(q)} data-item data-slug={q.slug} className={`wx-row${q.slug === on ? " is-on" : ""}`}
          onPointerEnter={() => setOn(q.slug)} onFocus={() => setOn(q.slug)} onBlur={() => setOn(null)}>
          <span className="wx-num">{String(k + 1).padStart(2, "0")}</span>
          <span className="wx-title">
            <span className="wx-thumb" aria-hidden><Cover q={q} /></span>
            <span className="wx-name-wrap">
              <span className="wx-name">{short(q)}</span>
              <span className="wx-kind">{kindOf(q)}</span>
            </span>
          </span>
          <span className="wx-line">{q.tagline}</span>
          <Tags tags={q.tags} className="wx-tags" />
          <span className="wx-year">{q.year || "—"}</span>
          <span className={`wx-go${q.link ? " is-out" : ""}`}>{q.link ? <OutArrow /> : <Arrow />}</span>
        </a>
      ))}
    </div>
  );
};

// Image view, after roydenso.com/index: an index of the work in three columns (two on tablets, one on
// phones), packed like a masonry wall with tight 12px gaps. Each picture keeps the shape that suits
// it (tall for phone work, wide for screens), and a short caption sits under it: the name in ink with
// its kind in grey, the one-liner, then the tags. Work that opens another site wears a small arrow.
// the shape of each picture, width / height
const RATIO = { joydrop: 4 / 5, utter: 1, layer: 4 / 5, even: 4 / 5, bound: 4 / 3, cellscope: 16 / 10, "iphone-duo": 16 / 10, zoomies: 16 / 10, lumon: 4 / 3 };
const ratio = (q) => RATIO[q.slug] || 4 / 3;
// what each project is: the full write-ups are case studies, the smaller builds experiments
const EXPERIMENTS = ["iphone-duo", "zoomies", "lumon"];
const kindOf = (q) => (EXPERIMENTS.includes(q.slug) ? "Experiment" : "Case study");
const FILTERS = [["all", "All"], ["case", "Case studies"], ["exp", "Experiments"]];
const pass = (f) => (q) => f === "all" || (f === "exp") === EXPERIMENTS.includes(q.slug);
const useCols = () => {
  const count = () => (typeof window === "undefined" ? 3 : window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1);
  const [n, setN] = useState(count);
  useEffect(() => {
    const f = () => setN(count());
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return n;
};
const OutArrow = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M9 7h8v8" /></svg>
);
const IndexCard = ({ q }) => (
  <a {...open(q)} data-slug={q.slug} className="ix-card">
    <span className="ix-media" style={{ aspectRatio: ratio(q) }}>
      <Grain tone={coverTone(q)} className="ix-fill overflow-hidden">
        <span className="ix-zoom absolute inset-0" style={{ "--s": q.slug === "utter" ? 1.18 : 1 }}><CardArt p={q} /></span>
      </Grain>
      {q.link && <span className="ix-out" aria-label="Opens another site"><OutArrow /></span>}
    </span>
    <span className="ix-cap">
      <span className="ix-title"><span className="ix-name work-ul">{q.name.replace(/\s+Case Study$/i, "")}</span> <span className="ix-kind">{kindOf(q)}</span></span>
      <span className="ix-line">{q.tagline}</span>
      <Tags tags={q.tags} className="ix-tags" />
    </span>
  </a>
);
const ImageGrid = ({ items }) => {
  const n = useCols();
  // dealt into columns one at a time, each to whichever column is shortest so far (by picture
  // height plus a caption), so the columns end close together and the order still reads across
  const cols = Array.from({ length: n }, () => ({ h: 0, list: [] }));
  items.forEach((q) => {
    const c = cols.reduce((a, b) => (b.h < a.h ? b : a));
    c.list.push(q);
    c.h += 1 / ratio(q) + 0.28;
  });
  return (
    <div className="ix-grid" style={{ "--cols": n }}>
      {cols.map((c, k) => <div key={k} className="ix-col">{c.list.map((q) => <IndexCard key={q.slug} q={q} />)}</div>)}
    </div>
  );
};

// the filter, floating at the top of the work as you scroll: a white pill with a dark marker that
// slides to the one chosen
const Filter = ({ value, onChange }) => {
  const ref = useRef(null);
  const [mark, setMark] = useState(null);
  useLayoutEffect(() => {
    const b = ref.current?.querySelector(`[data-f="${value}"]`);
    if (b) setMark({ x: b.offsetLeft, w: b.offsetWidth });
  }, [value]);
  return (
    <div className="ix-filter-wrap">
      <div ref={ref} className="ix-filter" role="group" aria-label="Show">
        {mark && <span className="ix-mark" style={{ transform: `translateX(${mark.x}px)`, width: mark.w }} aria-hidden />}
        {FILTERS.map(([v, label]) => (
          <button key={v} type="button" data-f={v} aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>
        ))}
      </div>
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
  const [filter, setFilter] = useState("all");
  const items = ordered.filter(pass(filter));
  usePageMotion(root);

  // switching views: the new layout's items rise in one after another. On arrival they wait
  // for the slide and the inked title, so the heading is the first thing you see.
  // (tracked by "has the intro actually played", so React's double-run of effects in dev
  // can't skip the wait)
  // the cards are simply there with the page (no staggered rise)

  return (
    <main ref={root} className="pt-[28px] md:pt-[33px]">
      {/* full width, like Mother's index: the page runs edge to edge with a small gutter */}
      <div className="px-5">
        {/* the title on the left (styled like the Resume page's) with the Image / List switch under it */}
        <header className="relative z-10 flex flex-wrap items-start justify-between gap-x-6 gap-y-4 pb-8 md:pb-10 md:pl-[13px]">
          <div>
            <h1 className="res-title">Works</h1>
            <div className="work-view mt-3" role="group" aria-label="View">
              {[["grid", "Image view", GridIcon], ["list", "List view", ListIcon]].map(([v, label, Icon]) => (
                <button key={v} type="button" aria-pressed={view === v} aria-label={label} title={label} onClick={() => setView(v)}>{Icon()}</button>
              ))}
            </div>
          </div>
        </header>
        <Filter value={filter} onChange={setFilter} />
        {view === "list" ? <NameList items={items} /> : <ImageGrid items={items} />}
      </div>
      {/* the footer runs the full width, on the same gutter as the grid */}
      <div className="work-foot"><Footer /></div>
    </main>
  );
}
