// Case study after motherdesign.com/work/m-and-s-packaging, measured at 1440px wide:
//   - a 12-column grid with 20px gaps and a 20px gutter; every picture and paragraph snaps to it
//   - only two type sizes: 60px (the name, the grey lead under it, big statements) and 16px
//     (everything else: semibold headings, body in black, captions and labels in grey)
//   - the cover fills the first screen, edge to edge; then the name and the lead under it
//   - each section opens on a full-width hairline: heading in column 1, words in columns 4 to 8
//   - pictures at different spans (full bleed, 12, 10, 9, 7, 6, 4 columns), often off-centre,
//     with grey captions under or beside them
//   - the end: "Next project" on a black band, its cover running the full width
// Used for projects with `mother: true` (Utter first); the rest keep CaseDrop or Case.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { featured, selected, findProject } from "../../revamp/data/projects";
import { Clip, Device, DragStrip, Grain, go, usePageMotion } from "../shared";
import { Footer } from "../NextApp";
import { CardArt, coverTone } from "./Work";
import { GroupChat } from "./Case";
import { UtSketches } from "./UtterSketches";
// Utter: the shipped app (the redesign branch): real screen recordings, screenshots and the icon
import utPhoneOnboardMp4 from "../../assets/case-studies/utter/v2/phone-onboarding.mp4";
import utPhoneOnboardWebm from "../../assets/case-studies/utter/v2/phone-onboarding.webm";
import utPhoneOnboardPoster from "../../assets/case-studies/utter/v2/phone-onboarding.jpg";
import utPhoneTalkMp4 from "../../assets/case-studies/utter/v2/phone-transcribe.mp4";
import utPhoneTalkWebm from "../../assets/case-studies/utter/v2/phone-transcribe.webm";
import utPhoneTalkPoster from "../../assets/case-studies/utter/v2/phone-transcribe.jpg";
import utWatchIntroMp4 from "../../assets/case-studies/utter/v2/watch-intro.mp4";
import utWatchIntroWebm from "../../assets/case-studies/utter/v2/watch-intro.webm";
import utWatchOrbMp4 from "../../assets/case-studies/utter/v2/watch-orb-idle.mp4";
import utWatchOrbWebm from "../../assets/case-studies/utter/v2/watch-orb-idle.webm";
import utInbox from "../../assets/case-studies/utter/v2/inbox.webp";
import utInboxTodo from "../../assets/case-studies/utter/v2/inbox-todo.webp";
import utInboxReminder from "../../assets/case-studies/utter/v2/inbox-reminder.webp";
import utInboxIdea from "../../assets/case-studies/utter/v2/inbox-idea.webp";
import utInboxNote from "../../assets/case-studies/utter/v2/inbox-note.webp";
import utReview from "../../assets/case-studies/utter/v2/review.webp";
import utEdit from "../../assets/case-studies/utter/v2/edit.webp";
import utDelete from "../../assets/case-studies/utter/v2/delete.webp";
import utInsightsCharts from "../../assets/case-studies/utter/v2/insights-charts.webp";
import utSettings from "../../assets/case-studies/utter/v2/settings.webp";
import utPills from "../../assets/case-studies/utter/v2/filter-pills-outlined-vs-selected.webp";
import utPickers from "../../assets/case-studies/utter/v2/pickers-days-times-alerts.webp";
import utOrbVoice from "../../assets/case-studies/utter/v2/orb-voice.webp";
import utWatchKeep from "../../assets/case-studies/utter/v2/watch-2-review-keep-it.webp";
import utWatchToday from "../../assets/case-studies/utter/v2/watch-3-today-list.webp";
import utWatchEdit from "../../assets/case-studies/utter/v2/watch-4-thought-edit.webp";
import utWatchFile from "../../assets/case-studies/utter/v2/watch-4b-thought-file-under.webp";
import utWatchPie from "../../assets/case-studies/utter/v2/watch-6-your-week-pie.webp";
import utIcon from "../../assets/case-studies/utter/v2/app-icon.webp";
import utIconDark from "../../assets/case-studies/utter/v2/app-icon-dark.webp";
import utIconTinted from "../../assets/case-studies/utter/v2/app-icon-tinted.webp";
import utWatchCapture from "../../assets/case-studies/utter/v2/watch-1-capture-hold-to-talk.webp";
import utWatchListening from "../../assets/case-studies/utter/v2/watch-listening.webp";
import utWatchSent from "../../assets/case-studies/utter/v2/watch-sent.webp";
// the user flows, one screen each (cut from the flow strips; the iPhone capture from your recording)
import utCap1 from "../../assets/case-studies/utter/v2/flow/cap-1.webp";
import utCap2 from "../../assets/case-studies/utter/v2/flow/cap-2.webp";
import utCap3 from "../../assets/case-studies/utter/v2/flow/cap-3.webp";
import utCap4 from "../../assets/case-studies/utter/v2/flow/cap-4.webp";
import utWf6b from "../../assets/case-studies/utter/v2/flow/6-watch-capture-and-send-2.webp";
import utWf6c from "../../assets/case-studies/utter/v2/flow/6-watch-capture-and-send-3.webp";
import utFl3a from "../../assets/case-studies/utter/v2/flow/3-edit-and-refile-1.webp";
import utFl3b from "../../assets/case-studies/utter/v2/flow/3-edit-and-refile-2.webp";
import utFl3c from "../../assets/case-studies/utter/v2/flow/3-edit-and-refile-3.webp";
import utFl4a from "../../assets/case-studies/utter/v2/flow/4-reminder-to-calendar-1.webp";
import utFl4b from "../../assets/case-studies/utter/v2/flow/4-reminder-to-calendar-2.webp";
import utFl5a from "../../assets/case-studies/utter/v2/flow/5-delete-with-confirm-1.webp";
import utFl5b from "../../assets/case-studies/utter/v2/flow/5-delete-with-confirm-2.webp";
import utFl7a from "../../assets/case-studies/utter/v2/flow/7-watch-browse-and-edit-1.webp";
import utFl7b from "../../assets/case-studies/utter/v2/flow/7-watch-browse-and-edit-2.webp";
import utFl7c from "../../assets/case-studies/utter/v2/flow/7-watch-browse-and-edit-3.webp";
import utFl7d from "../../assets/case-studies/utter/v2/flow/7-watch-browse-and-edit-4.webp";
import utFl7e from "../../assets/case-studies/utter/v2/flow/7-watch-browse-and-edit-5.webp";
import utIphone from "../../assets/case-studies/iphone-frame.png";
import utOrbMp4 from "../../assets/case-studies/utter/v2/orb-loop.mp4";
import utOrbWebm from "../../assets/case-studies/utter/v2/orb-loop.webm";
import utBrandWrist from "../../assets/case-studies/utter/v2/brand-wrist.webp"; // the icon as a full watch face, on a wrist
import utWatchFace from "../../assets/case-studies/utter/watch-ultra-face.webp"; // the Ultra face, no band
// Joydrop: soft violet backdrops (made from the brand colours), the phone in a hand, the app icon
import jdHandSearch from "../../assets/case-studies/joydrop/joydrop-iphone-search-hand.jpg";
import jdBlurViolet from "../../assets/case-studies/joydrop/blur-violet.jpg";
import jdBlurLilac from "../../assets/case-studies/joydrop/blur-lilac.jpg";
import jdBlurNight from "../../assets/case-studies/joydrop/blur-night.jpg";
import jdBlurCream from "../../assets/case-studies/joydrop/blur-cream.jpg";
import jdPhones from "../../assets/case-studies/joydrop/joydrop-iphones-three.webp";
import jdIcon from "../../assets/joydrop.svg";
import jdHands from "../../assets/case-studies/joydrop/bg-hands.jpg";
import jdLaugh from "../../assets/case-studies/joydrop/bg-laugh.jpg";
import jdDance from "../../assets/case-studies/joydrop/bg-dance.jpg";
import jdHighlight from "../../assets/case-studies/joydrop/home-after-highlight.jpg";
import jdHand from "../../assets/case-studies/joydrop/joydrop-card.jpg";
// an iridescent violet blur, behind the big notification
import jdHolo from "../../assets/case-studies/joydrop/purple-holo.jpg";
// device photos with the Joydrop screen already rendered into them (baked at full size from the stock photos,
// so "open image in new tab" shows Joydrop, not the photo's original screen):
//   a hand holding an iPhone up with the lock-screen notifications; a hand on a sofa with the in-app
//   notifications; a MacBook on a chair and an older MacBook on a desk, each with a frame of its recording
//   (the recording itself plays on top, mapped onto the same display)
import jdHandCamera from "../../assets/case-studies/joydrop/joydrop-iphone-lockscreen-hand.jpg";
import jdHandSofa from "../../assets/case-studies/joydrop/joydrop-iphone-inapp-notifications-hand.jpg";
import jdLaptopChair from "../../assets/case-studies/joydrop/joydrop-macbook-web-app.jpg";
import jdLaptopDesk from "../../assets/case-studies/joydrop/joydrop-macbook-web-communities.jpg";
// a full-screen recording of a community and the marketplace, for the desk laptop
import jdWebCommunitiesMp4 from "../../assets/case-studies/joydrop/web-communities.mp4";
import jdWebCommunitiesPoster from "../../assets/case-studies/joydrop/web-communities.jpg";
// a full-screen recording of the web app on a MacBook (2940x1912, the display's own shape), for the laptop
import jdWebLaptopMp4 from "../../assets/case-studies/joydrop/web-laptop.mp4";
import jdWebLaptopPoster from "../../assets/case-studies/joydrop/web-laptop.jpg";
// full browser views pulled from the two web recordings (the older web-shot crops cut off at the bottom)
// Layer: the phone on a cork coaster, the three phones, and the four blurred photos behind its screens
import lyStartHands from "../../assets/case-studies/layer2/layer-iphone-start-hands.jpg";
import lyTourStand from "../../assets/case-studies/layer2/layer-iphone-tour-stand.jpg";
import lyQuestionsStand from "../../assets/case-studies/layer2/layer-iphone-questions-stand.jpg";
import lyShelfHand from "../../assets/case-studies/layer2/layer-iphone-shelf-hand.jpg";
import lyCard from "../../assets/case-studies/layer2/layer-card.jpg";
import lyPhones from "../../assets/case-studies/layer2/layer-iphones-three.webp";
import lyHills from "../../assets/case-studies/layer-bg/bg-hills.jpg";
import lyWater from "../../assets/case-studies/layer-bg/bg-water.jpg";
import lyTrees from "../../assets/case-studies/layer-bg/bg-trees.jpg";
import lyBeach from "../../assets/case-studies/layer-bg/bg-beach.jpg";
// Bound: the five blurred reading photos its screens sit on, the two floating phones, the icon pieces
import bdLibrary from "../../assets/case-studies/bound/bg-library.jpg";
import bdReading from "../../assets/case-studies/bound/bg-reading.jpg";
import bdReaders from "../../assets/case-studies/bound/bg-readers.jpg";
import bdNotes from "../../assets/case-studies/bound/bg-notes.jpg";
import bdWindow from "../../assets/case-studies/bound/bg-window.jpg";
// Even: a steep San Francisco block, for the cover
import evStreet from "../../assets/case-studies/even/bg-street.jpg";
// blurred San Francisco, graded to match the two palettes on the phones: a warm citrus hill and the bay at night
// the mid-build screenshot (web app, simulator, prettymaps) rendered onto a MacBook on a desk
import evBuildLaptop from "../../assets/case-studies/even/even-macbook-web-and-ios.jpg";
// a MacBook on a mustard armchair (Pexels) with the rail recording's first frame rendered in; it plays on top
import evCouchLaptop from "../../assets/case-studies/even/even-macbook-web-tools.jpg";
// a MacBook on a sofa arm (Pexels) with the tour recording's first frame rendered in; it plays on top
import evSofaLaptop from "../../assets/case-studies/even/even-macbook-web-tour.jpg";
import evThemesLaptop from "../../assets/case-studies/even/even-macbook-web-themes.jpg";
import evBgCitrus from "../../assets/case-studies/even/bg-citrus.jpg";
import evBgMidnight from "../../assets/case-studies/even/bg-midnight.jpg";
// CellScope: the phone frame for its two mobile screens
import csIphone from "../../assets/case-studies/iphone-17-frame.png";
import csSofaLaptop from "../../assets/case-studies/cellscope/cellscope-macbook-dashboard.jpg";
import jdWebOnboarding from "../../assets/case-studies/joydrop/web-full-onboarding.jpg";
import jdWebFeed from "../../assets/case-studies/joydrop/web-full-feed.jpg";
import jdWebSend from "../../assets/case-studies/joydrop/web-full-send.jpg";
import jdWebNotifications from "../../assets/case-studies/joydrop/web-full-notifications.jpg";
import jdWebCommunities from "../../assets/case-studies/joydrop/web-full-communities.jpg";
import jdWebMarketplace from "../../assets/case-studies/joydrop/web-full-marketplace.jpg";

const all = [...featured, ...selected];

// ---------------------------------------------------------------- the building blocks
// a grid row; each child says where it sits with col="start / span n" (on phones everything stacks)
const Grid = ({ className = "", children }) => <div className={`m-grid ${className}`}>{children}</div>;
const at = (col) => (col ? { "--c": col } : undefined);

// a section: the hairline, the heading in column 1, the words in columns 4 to 8
const Section = ({ title, sub, body, children }) => (
  <section className="m-section">
    <Grid>
      <h2 className="m-h" style={at("1 / span 3")}>{title}</h2>
      <div className="m-body" style={at("4 / span 5")}>
        {sub && <p className="m-grey">{sub}</p>}
        {(Array.isArray(body) ? body : body ? [body] : []).map((t) => <p key={t}>{t}</p>)}
      </div>
    </Grid>
    {children}
  </section>
);

// one picture, video or device, with an optional grey caption under it
const Fig = ({ col, caption, capCol, className = "", children }) => (
  <figure data-fade className={`m-fig ${className}`} style={at(col)}>
    {children}
    {caption && <figcaption className="m-cap" style={capCol ? { maxWidth: capCol } : undefined}>{caption}</figcaption>}
  </figure>
);

// a panel with something centred on it (a device, a transparent png); square unless told otherwise
const Panel = ({ bg, ratio = "1 / 1", children, className = "" }) => (
  <div className={`m-panel ${className}`} style={{ background: bg, aspectRatio: ratio }}>{children}</div>
);

// the Apple Watch frame with the recording inside (same screen box as the drop case study)
const Watch = ({ w, className = "" }) => (
  <div className={className}>
    <div className="relative w-full aspect-[1347/2148] drop-shadow-[0_30px_40px_rgba(0,0,0,0.3)]">
      <img src={w.frame} alt="" className="absolute inset-0 w-full h-full" />
      <div className="absolute overflow-hidden bg-black rounded-[14%/11.5%]" style={{ left: "9.6%", top: "21.6%", width: "75.2%", height: "56.7%" }}>
        <Clip mp4={w.mp4} webm={w.webm} className="w-full h-full object-cover" />
      </div>
    </div>
  </div>
);

// the opening: cover, name, lead, then the facts on the left and the brief on the right
// (aside: a picture beside the name and lead, columns 8 to 12, like Purple Garden's 4:5 video)
const Opening = ({ p, cover, lead, facts, intro, aside }) => (
  <>
    <div className="m-cover">{cover}</div>
    <Grid className={`m-head ${aside ? "has-aside" : ""}`}>
      <h1 className="m-xl" style={at("1 / span 6")}>{p.name}</h1>
      <p className="m-xl m-grey" style={at("1 / span 6")}>{lead}</p>
      {aside && <div data-fade className="m-head-aside" style={at("8 / span 5")}>{aside}</div>}
    </Grid>
    <section className="m-section m-intro">
      <Grid>
        <dl className="m-facts" style={at("1 / span 2")}>
          {facts.map(([k, v]) => (
            <div key={k}><dt className="m-h">{k}</dt><dd className="m-grey">{v}</dd></div>
          ))}
        </dl>
        <div className="m-body" style={at("4 / span 5")}>{intro.map((t) => <p key={t}>{t}</p>)}</div>
      </Grid>
    </section>
  </>
);

// a big 60px statement across ten columns (Mother's pull quotes)
const Statement = ({ text, by, role }) => (
  <section className="m-statement">
    <Grid>
      <blockquote data-fade className="m-xl" style={at("1 / span 10")}>{text}</blockquote>
      {by && <p className="m-by" style={at("1 / span 6")}>{by}{role && <><br /><span className="m-grey">{role}</span></>}</p>}
    </Grid>
  </section>
);

// next project: a black band, the label in column 1, the name and one-liner in column 4, the cover under
const Next = ({ current }) => {
  const idx = all.findIndex((x) => x.slug === current);
  const next = [...all.slice(idx + 1), ...all.slice(0, idx)].find((o) => !o.link);
  if (!next) return null;
  return (
    <a href={`#/work/${next.slug}`} onClick={go(`#/work/${next.slug}`)} className="m-next">
      <Grid>
        <p style={at("1 / span 3")}>Next Project</p>
        <p style={at("4 / span 3")}>{next.name}<br /><span className="m-next-tag">{next.tagline}</span></p>
      </Grid>
      <Grain tone={coverTone(next)} className="m-next-art">
        <div className={`absolute inset-0 ${next.slug === "utter" ? "scale-[1.18]" : ""}`}><CardArt p={next} /></div>
      </Grain>
    </a>
  );
};

// ---------------------------------------------------------------- Utter
// where the three watches sit in each decision sketch (measured off the 2400px drawings, in %):
// the middle of each watch body, and the stretch a veil covers
const SPOT = [{ mid: 12.4, from: 0, to: 31.5 }, { mid: 49.3, from: 31.5, to: 68.3 }, { mid: 86.3, from: 68.3, to: 100 }];
// which option each drawn watch shows, left to right (the sketches don't always follow the list)
const order = (d) => d.drawn || d.options.map((_, i) => i);
// the three calls as one looping carousel (after Mother's "1 /3  Previous  Next" strips): one call at a
// time, the number, choice and why on the left, its drawing on the right. It moves on by itself every
// few seconds, wrapping from the last back to the first by sliding on to a copy of the first, and holds
// still while you point at it, while it's off screen, or if you prefer less motion.
const DecisionSlide = ({ d, k }) => (
  <div className="m-slide">
    <div className="m-slide-text">
      <p className="m-xl m-index">{String(k + 1).padStart(2, "0")}</p>
      {d.era && <p className="m-grey m-era">{d.era}</p>}
      <p className="m-h">{d.options[d.chose]}</p>
      <p className="m-grey m-why">{d.why}</p>
    </div>
    <figure className="m-fig m-trio">
      <div className="m-trio-art">
        {/* the cropped copy: the drawing's own white labels are invisible on the light page, so ours replace them */}
        <img src={d.sketch.bare || d.sketch.src} alt={d.sketch.label} loading="lazy" draggable={false} className="m-img" />
        {/* a veil over each dropped watch, in the order the sketch draws them */}
        {order(d).map((o, pos) => o !== d.chose && <span key={o} aria-hidden className="m-veil" style={{ left: `${SPOT[pos].from}%`, width: `${SPOT[pos].to - SPOT[pos].from}%` }} />)}
      </div>
      {/* each option named right under its own watch */}
      <ol className="m-trio-labels">
        {order(d).map((o, pos) => (
          <li key={o} className={o === d.chose ? "is-kept" : ""} style={{ left: `${SPOT[pos].mid}%` }}>
            {o === d.chose ? <><span className="m-kept-tag">Kept</span> {d.options[o]}</> : <span className="m-strike">{d.options[o]}</span>}
          </li>
        ))}
      </ol>
    </figure>
  </div>
);

const DecisionCarousel = ({ items, every = 5000, Slide = DecisionSlide }) => {
  const n = items.length;
  const [at_, setAt] = useState(0); // 0..n, where n is the copy of the first slide
  const [snap, setSnap] = useState(false); // true for the one frame we jump without animating
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef(null);
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  const next = () => { setSnap(false); setAt((i) => Math.min(i + 1, n)); };
  const prev = () => {
    if (at_ === 0) { setSnap(true); setAt(n); requestAnimationFrame(() => requestAnimationFrame(() => { setSnap(false); setAt(n - 1); })); }
    else { setSnap(false); setAt((i) => i - 1); }
  };
  // reached the copy of the first: jump back to the real first without animating
  const settle = () => { if (at_ === n) { setSnap(true); setAt(0); } };
  useEffect(() => {
    if (held || !seen || still) return;
    const t = setTimeout(next, every);
    return () => clearTimeout(t);
  }, [at_, held, seen, still]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = at_ % n;
  return (
    <div ref={root} className="m-carousel m-gap m-top" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} role="region" aria-roledescription="carousel" aria-label="Design decisions">
      <div className="m-car-view">
        <div className={`m-car-track ${snap ? "is-snap" : ""}`} style={{ transform: `translateX(${-at_ * 100}%)` }} onTransitionEnd={settle}>
          {[...items, items[0]].map((d, k) => (
            <div key={k} className="m-car-cell" aria-hidden={k % n !== shown || (k === n && at_ !== n)}>
              {Slide({ d, k: k % n }) /* both slides are plain, hook-free renders */}
            </div>
          ))}
        </div>
      </div>
      <div className="m-car-bar">
        <p className="m-car-count"><span>{shown + 1}</span> <span className="m-grey">/{n}</span></p>
        {/* a thin line that fills while the slide waits to move on */}
        <span aria-hidden className={`m-car-progress ${held || !seen || still ? "is-held" : ""}`} key={`${at_}-${held}-${seen}`} style={{ "--every": `${every}ms` }} />
        <div className="m-car-nav">
          <button type="button" onClick={prev} className="m-grey">Previous</button>
          <button type="button" onClick={next} className="m-grey">Next</button>
        </div>
      </div>
    </div>
  );
};

// the shipped app's own colours: the four kinds (card gradient, dark stop to light), and the misty
// slate backdrop the iPhone sits on (Theme.swift on the redesign branch)
const UT_KINDS = [
  { k: "todo", hex: "#7FBA9C", from: "#4E9C8F", to: "#B8D8A8", src: utInboxTodo, said: "buy oat milk and coffee beans" },
  { k: "reminder", hex: "#EDA97F", from: "#E58A6B", to: "#F6D29B", src: utInboxReminder, said: "call mom about the weekend at 6pm" },
  { k: "idea", hex: "#AE98EA", from: "#8A6FE0", to: "#D6C6F5", src: utInboxIdea, said: "a widget on the home screen" },
  { k: "note", hex: "#8DB2D6", from: "#5C86B8", to: "#CFE6F2", src: utInboxNote, said: "that song from the café" },
];
// idea lilac into note sky: two kind colours, soft, for the recording that ends up filed as an idea
const FIELD_LILAC = "radial-gradient(70% 60% at 15% 10%, #E4D8FA 0%, transparent 70%), linear-gradient(160deg, #CDBDF3 0%, #C9DDF0 100%)";
const MIST = "radial-gradient(90% 60% at 50% 0%, rgba(255,255,255,.38), transparent 70%), linear-gradient(180deg, #A7B2C3 0%, #71819A 55%, #4A586F 100%)";
// the onboarding's two colour fields: todo green into reminder coral, idea violet into coral
const FIELD_GREEN = "radial-gradient(80% 70% at 15% 20%, #B8D8A8 0%, transparent 60%), radial-gradient(90% 80% at 90% 90%, #E58A6B 0%, transparent 65%), linear-gradient(160deg, #4E9C8F, #F6D29B)";
const FIELD_VIOLET = "radial-gradient(80% 70% at 85% 15%, #D6C6F5 0%, transparent 60%), radial-gradient(90% 80% at 10% 95%, #E58A6B 0%, transparent 65%), linear-gradient(200deg, #8A6FE0, #F6D29B)";

// an iPhone: the screen (a recording or a screenshot) inside the iPhone frame the case studies share
const Phone = ({ src, mp4, webm, poster, alt = "", className = "", children }) => (
  <Device kind="phone" frame={utIphone} className={`ut-phone ${className}`}>
    {children || (mp4 ? <div role="img" aria-label={alt} className="w-full h-full"><Clip mp4={mp4} webm={webm} poster={poster} className="w-full h-full object-cover" /></div>
      : <img src={src} alt={alt} loading="lazy" draggable={false} className="w-full h-full object-cover object-top" />)}
  </Device>
);

// a watch screen inside the Ultra face (no band): a still or a loop
const WatchFace = ({ src, mp4, webm, alt = "", className = "", children }) => (
  <div className={`ut-watch ${className}`}>
    <img src={utWatchFace} alt="" className="ut-watch-frame" />
    <div className="ut-watch-screen" role={mp4 ? "img" : undefined} aria-label={mp4 ? alt : undefined}>
      {children || (mp4 ? <Clip mp4={mp4} webm={webm} /> : <img src={src} alt={alt} loading="lazy" draggable={false} />)}
    </div>
  </div>
);

// the inbox's own filter pills, working: tap one and the phone shows the inbox filtered to it.
// It steps through the kinds on its own until you pick one, and holds still if you prefer less motion.
const KindFilter = () => {
  const pills = [{ k: "all", src: utInbox }, ...UT_KINDS];
  const [on, setOn] = useState(0);
  const [mine, setMine] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (mine || !seen || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setOn((i) => (i + 1) % pills.length), 2400);
    return () => clearInterval(t);
  }, [mine, seen, pills.length]);
  return (
    <div ref={ref} className="ut-filter">
      <div className="ut-pills" role="group" aria-label="Filter the inbox by kind">
        {pills.map((p, i) => (
          <button key={p.k} type="button" aria-pressed={on === i} className={`ut-pill ${on === i ? "is-on" : ""}`}
            onClick={() => { setMine(true); setOn(i); }}>
            {p.from && <i style={{ background: `radial-gradient(circle at 35% 30%, ${p.to}, ${p.from})` }} />}{p.k}
          </button>
        ))}
      </div>
      <Phone className="ut-stack">
        {pills.map((p, i) => <img key={p.k} src={p.src} alt={i === on ? `The inbox, showing ${p.k === "all" ? "every thought" : `only ${p.k}s`}` : ""} loading="lazy" className={i === on ? "is-on" : ""} />)}
      </Phone>
    </div>
  );
};

// ---- the design calls, redrawn in the shipped design: three watches each, in the app's own black,
// type and orb. The kept one is a real screen from the app; the two dropped ones are drawn in the same
// style, so the choice is between finished-looking options, then fade back.
const ORB = "radial-gradient(circle at 30% 25%, #CFE6F2 0%, transparent 45%), radial-gradient(circle at 75% 30%, #E58A6B 0%, transparent 50%), radial-gradient(circle at 40% 85%, #8A6FE0 0%, transparent 55%), radial-gradient(circle at 20% 70%, #4E9C8F 0%, transparent 50%), #9CC6EA";
const Mk = ({ top, children, foot }) => (
  <div className="ut-mock">
    {top && <p className="ut-mock-top">{top}</p>}
    <div className="ut-mock-mid">{children}</div>
    {foot && <p className="ut-mock-foot">{foot}</p>}
  </div>
);
const Rows = ({ n = 3 }) => Array.from({ length: n }, (_, i) => <span key={i} className="ut-mock-row"><i style={{ width: `${70 - i * 12}%` }} /><i style={{ width: "34%" }} /></span>);
const UT_CALLS = [
  {
    q: "Starting a thought", options: ["Tap anywhere", "Hold a button", "Hold the orb"], chose: 2,
    art: [
      <Mk key="a" top="utter."><p className="ut-mock-big">tap<br />anywhere</p></Mk>,
      <Mk key="b" top="utter." foot="release to stop"><span className="ut-mock-pill">hold to record</span></Mk>,
      utWatchCapture,
    ],
    why: "Press to talk, let go to finish: the most natural gesture on a watch. The orb is big enough to find without looking.",
  },
  {
    q: "Showing it's listening", options: ["Timer ring", "Pulsing dot", "Bars in the orb"], chose: 2,
    art: [
      <Mk key="a" foot="listening"><span className="ut-mock-ring">0:03</span></Mk>,
      <Mk key="b"><span className="ut-mock-rec"><i />recording 0:03</span></Mk>,
      utWatchListening,
    ],
    why: "The mic inside the orb turns into voice bars that follow your pitch, so you can see it hears you. The screen stays true black around it.",
  },
  {
    q: "Before it sends", options: ["Send straight away", "Swipe to decide", "Keep it?"], chose: 2,
    art: [
      <Mk key="a" foot="sent to iPhone"><span className="ut-mock-check">✓</span></Mk>,
      <Mk key="b" foot="← toss · keep →"><span className="ut-mock-card">remind me to call the dentist…</span></Mk>,
      utWatchKeep,
    ],
    why: "One glance to play back a bad take before it goes: toss it, or send it to the phone.",
  },
  {
    q: "After it's sent", options: ["Just a buzz", "A toast", "Sent, and what's next"], chose: 2,
    art: [
      <Mk key="a" top="utter." foot="hold to talk"><span className="ut-mock-orb is-small" style={{ background: ORB }} /><span className="ut-mock-buzz">≋</span></Mk>,
      <Mk key="b" top={<span className="ut-mock-toast">✓ sent to iPhone</span>}><span className="ut-mock-orb is-dim" style={{ background: ORB }} /></Mk>,
      utWatchSent,
    ],
    why: "“sent. your phone will sort it” says it worked and where to look, then the watch goes back to listening.",
  },
  {
    q: "Browsing on the wrist", options: ["A black list", "Category tabs", "Kind-coloured cards"], chose: 2,
    art: [
      <Mk key="a" top="inbox"><Rows /></Mk>,
      <Mk key="b"><span className="ut-mock-tabs"><b>todo</b><span>reminder</span><span>idea</span></span><Rows n={2} /></Mk>,
      utWatchToday,
    ],
    why: "The same misty slate and the same card colours as the iPhone: a coral card is a reminder on both, no reading needed.",
  },
  {
    q: "Fixing a thought", options: ["Say it again", "A menu", "The iPhone's edit sheet"], chose: 2,
    art: [
      <Mk key="a" foot="say it again"><span className="ut-mock-orb" style={{ background: ORB }} /></Mk>,
      <Mk key="b" top="options"><span className="ut-mock-menu"><span>change kind ›</span><span>set a time ›</span><span className="is-red">delete</span></span></Mk>,
      utWatchFile,
    ],
    why: "The text in a white card, then the same file-under pills as the phone. One way to edit, wherever you are.",
  },
  {
    q: "Your week", options: ["Just a number", "An activity ring", "A small pie"], chose: 2,
    art: [
      <Mk key="a" top="your week."><p className="ut-mock-num">12<small>thoughts</small></p></Mk>,
      <Mk key="b" top="your week."><span className="ut-mock-donut" /></Mk>,
      utWatchPie,
    ],
    why: "A ring hid which kind was which. A pie with a legend reads at a glance, and it's the same chart as the iPhone's.",
  },
];
const UtCallSlide = ({ d, k }) => (
  <div className="m-slide">
    <div className="m-slide-text">
      <p className="m-xl m-index">{String(k + 1).padStart(2, "0")}</p>
      <p className="m-grey m-era">{d.q}</p>
      <p className="m-h">{d.options[d.chose]}</p>
      <p className="m-grey m-why">{d.why}</p>
    </div>
    <figure className="m-fig m-trio ut-trio">
      {d.art.map((a, i) => (
        <div key={i} className={`ut-trio-cell ${i === d.chose ? "is-kept" : ""}`}>
          {typeof a === "string" ? <WatchFace src={a} alt={d.options[i]} /> : <WatchFace alt="">{a}</WatchFace>}
          <p className="ut-trio-label">{i === d.chose ? <><span className="m-kept-tag">Kept</span> {d.options[i]}</> : <span className="m-strike">{d.options[i]}</span>}</p>
        </div>
      ))}
    </figure>
  </div>
);

// the user flows as flows: each screen in its device, the gesture that moves you on written over the
// arrow between them. Pick a flow on the left; its steps come in one after another.
const UT_FLOWS = [
  { t: "Capture on the iPhone", d: "Hold the orb, talk, let go, save.", kind: "phone",
    steps: [[utCap1, "Inbox"], [utCap2, "Listening"], [utCap3, "got it."], [utCap4, "Filed as an idea"]], acts: ["hold the orb", "let go", "save"] },
  { t: "Capture on the watch", d: "Hold, talk, keep it, sent.", kind: "watch",
    steps: [[utWf6b, "Hold to talk"], [utWatchListening, "Listening"], [utWf6c, "keep it?"], [utWatchSent, "sent."]], acts: ["hold", "let go", "send"] },
  { t: "Edit and re-file", d: "Open a thought, change it, back to the list.", kind: "phone",
    steps: [[utFl3a, "A todo"], [utFl3b, "edit."], [utFl3c, "Back in the inbox"]], acts: ["tap it", "save"] },
  { t: "Reminder to Calendar", d: "From a reminder card into Calendar.", kind: "phone",
    steps: [[utFl4a, "A reminder"], [utFl4b, "add to calendar."]], acts: ["tap the calendar button"] },
  { t: "Delete, safely", d: "Swipe, then confirm.", kind: "phone",
    steps: [[utFl5a, "Swipe a card"], [utFl5b, "delete this thought?"]], acts: ["swipe left"] },
  { t: "Browse on the watch", d: "Recent, edit, file under, your week.", kind: "watch",
    steps: [[utFl7a, "recent."], [utFl7b, "edit."], [utFl7c, "file under"], [utFl7d, "your week."], [utFl7e, "The pie"]], acts: ["tap a card", "scroll", "swipe across", "scroll"] },
];
const UtFlows = () => {
  const [on, setOn] = useState(0);
  const f = UT_FLOWS[on];
  return (
    <Grid className="m-gap m-top">
      <ol className="ut-flows" style={at("1 / span 3")}>
        {UT_FLOWS.map((x, i) => (
          <li key={x.t}>
            <button type="button" aria-pressed={on === i} className={on === i ? "is-on" : ""} onClick={() => setOn(i)}>
              <span className="m-num">{String(i + 1).padStart(2, "0")}</span>
              <span><span className="m-h">{x.t}</span><span className="m-grey">{x.d}</span></span>
            </button>
          </li>
        ))}
      </ol>
      <Fig col="4 / span 9">
        <div className={`ut-flow is-${f.kind} n-${f.steps.length}`} key={on} role="list" aria-label={`User flow: ${f.t}`}>
          {f.steps.map(([src, label], i) => (
            <Fragment key={label}>
              {i > 0 && <span className="ut-flow-act" style={{ "--i": i * 2 - 1 }} aria-hidden><em>{f.acts[i - 1]}</em><i /></span>}
              <div className="ut-flow-step" role="listitem" style={{ "--i": i * 2 }}>
                {f.kind === "phone" ? <Phone src={src} alt={label} /> : <WatchFace src={src} alt={label} />}
                <p><span className="m-num">{String(i + 1).padStart(2, "0")}</span> {label}</p>
              </div>
            </Fragment>
          ))}
        </div>
      </Fig>
    </Grid>
  );
};

// the wordmark, set live: "utter" and a full stop that is a tiny swirling orb
const Wordmark = () => (
  <p className="ut-word" aria-label="utter.">utter<span className="ut-dot" aria-hidden /></p>
);

const UtterPage = ({ p }) => {
  const S = (e) => p.sections.find((s) => s.eyebrow === e);
  const solution = S("Solution"), problem = S("Problem"), exploration = S("Exploration");
  const decisions = S("Design decisions"), impact = S("Impact");
  const { watch, phone } = solution.duo;
  const [sketches] = exploration.board.clusters;
  return (
    <div className="ut">
      <Opening
        p={p}
        cover={
          // the wrist photo, with the shipped app recording a thought on the watch screen
          <video autoPlay muted loop playsInline poster={p.heroVideo.poster} className="m-cover-img" style={{ objectPosition: "50% 50%" }}
            ref={(v) => v && (v.muted = true)} aria-label="Utter on an Apple Watch, on a wrist: hold to talk, the orb listens, the thought is sent">
            <source src={p.heroVideo.webm} type="video/webm" />
            <source src={p.heroVideo.mp4} type="video/mp4" />
          </video>
        }
        lead={`${p.tagline}.`}
        facts={[
          ["What I did", p.role.replace(/^Solo:\s*/i, "").replace(/^./, (c) => c.toUpperCase())],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ...(p.github ? [["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>]] : []),
        ]}
        intro={[p.summary, problem.body, "So the whole app is one gesture: hold, say it, let go. It works out whether you said a todo, a reminder, an idea or a note, and gives each kind its own colour so you can tell them apart at a glance."]}
      />

      {/* how the idea came to be, in three beats down the left; the onboarding (a real recording) plays beside them */}
      <Grid className="m-gap m-welcome">
        <ol className="m-welcome-lines ut-origin" style={at("1 / span 7")}>
          {[
            ["It started with a lost thought.", "Ideas kept turning up on walks, in the car, mid-workout, and were gone by the time a notes app opened. The one thing always within reach was the watch."],
            ["Paper first, then the wrist.", "I drew every watch state three ways before any code, then built it in SwiftUI: the watch only listens, and the iPhone does the transcribing and sorting."],
            ["Then I made it calm.", "The first build gave every kind its own paper look, and it was loud. The redesign kept one orb, four colours and very little else."],
          ].map(([h, t], i) => (
            <li key={h} data-fade style={{ "--i": i }}>
              <span className="m-num">{String(i + 1).padStart(2, "0")}</span>
              <span><span className="m-xl">{h}</span><span className="m-grey ut-origin-p">{t}</span></span>
            </li>
          ))}
        </ol>
        <Fig col="8 / span 5" caption="The onboarding, all three screens: say it, hold to talk, sorted for you.">
          <Panel bg={FIELD_GREEN} ratio="4 / 5" className="grain ut-grain">
            <Phone mp4={utPhoneOnboardMp4} webm={utPhoneOnboardWebm} poster={utPhoneOnboardPoster} alt="Utter's onboarding on an iPhone" className="h-[84%]" />
          </Panel>
        </Fig>
      </Grid>

      <Section title={solution.heading} body="Two apps, one job each. The watch only listens; the phone does the reading and the sorting. Both recordings below are one take: a thought said into the watch, then the same thought arriving on the phone.">
        {/* the pair in one frame: the watch that sends beside the phone that receives */}
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={`${watch.caption} ${phone.caption}`} capCol="34rem">
            <div className="ut-duo-plain">
              <div className="ut-duo">
                <WatchFace mp4={watch.mp4} webm={watch.webm} alt="Utter on the watch: hold to talk, let go, keep it, sent" />
                <Phone mp4={phone.mp4} webm={phone.webm} poster={phone.poster} alt="A thought from the watch arriving on the iPhone, transcribed" />
              </div>
            </div>
          </Fig>
        </Grid>
      </Section>

      <Section title="Wrist to inbox" body="How a memo gets from the watch to the iPhone, in five steps.">
        <Grid className="m-gap-sm">
          <ol className="m-steps" style={at("4 / span 9")}>
            {solution.steps.map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      <Section title={exploration.heading} body={exploration.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption="Sketches: the phone screen and the watch states, drawn and labelled before any code." capCol="28rem">
            <img src={sketches.src} alt="Sketches of Utter's iPhone and watch screens" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      <Section title="Ideas, drawn" body="Before the screens, the ideas behind them: drawn out in one line weight, with a note on what each part does and why it is there.">
        <div className="m-gap m-top ut-strip">
          <UtSketches />
        </div>
      </Section>

      <Section title={decisions.heading} body="Seven calls, each one made between three options. The one I kept is the real screen from the app; the two I dropped are drawn in the same style and struck through.">
        <DecisionCarousel items={UT_CALLS} Slide={UtCallSlide} every={6000} />
      </Section>

      <Statement text={`${problem.heading}. By the time you unlock your phone, the thought is gone.`} />

      <Section title="One colour per kind" body={[
        "Four kinds, four colours: todo green, reminder coral, idea violet, note blue. They come back everywhere: the cards, the pills, the charts, the app icon and the orb itself.",
        "Once a card is filled with its kind's colour, a tag and an icon have nothing left to say, so they went. The cards sit on a misty, grainy slate with white type, and white is kept for what you can tap.",
      ]}>
        <Grid className="m-gap m-top">
          {/* the palette as tall strips (each a card's own gradient), a thought in each like the inbox */}
          <Fig col="1 / span 7" caption="The four kind colours, each the gradient its cards are filled with.">
            <div className="ut-strips">
              {UT_KINDS.map((c) => (
                <div key={c.k} className="grain ut-grain" style={{ background: `linear-gradient(170deg, ${c.from}, ${c.to})` }}>
                  <p className="ut-strip-said">{c.said}</p>
                  <p className="ut-strip-name">{c.k}<br />{c.hex}</p>
                </div>
              ))}
            </div>
          </Fig>
          <Fig col="8 / span 5" caption="Tap a pill: the inbox's own filters. Outlined until chosen, then solid.">
            <Panel bg="#efeee9" ratio="5 / 7" className="grain ut-grain"><KindFilter /></Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 3")}>The same pill everywhere a choice is made: filters, kinds, days, times and alerts.</p>
          <Fig col="4 / span 9">
            <img src={utPills} alt="The filter pills: all selected in solid white, todo, reminder and idea outlined" loading="lazy" className="m-img ut-round" />
          </Fig>
        </Grid>
      </Section>

      <Section title="Say it, see it" body={[
        "Hold the orb anywhere in the app. The mic gives way to voice bars that follow your pitch, your words appear above it as you speak, and the orb drifts toward the colour of the kind it hears.",
        "Let go and one sheet opens. Fix a word, change the kind, give a reminder a day, a time and an alert. Editing an old thought opens the same sheet, so it always works the same way.",
      ]}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 5" caption="Recorded on the iPhone: “sounds like an idea”, then filed as one.">
            <Panel bg={FIELD_LILAC} ratio="4 / 5" className="grain ut-grain">
              <Phone mp4={utPhoneTalkMp4} webm={utPhoneTalkWebm} poster={utPhoneTalkPoster} alt="Recording an idea on the iPhone: live words, the orb turning violet, the review sheet" className="h-[86%]" />
            </Panel>
          </Fig>
          <Fig col="6 / span 7" caption="got it. for a new thought, edit. for an old one: the same sheet. The kind is guessed (✦ guessed) and stays one tap from changing.">
            <Panel bg="#efeee9" ratio="7 / 5" className="grain ut-grain ut-pair">
              <Phone src={utReview} alt="The got it sheet: the words, file under reminder, a date, a time and an alert" className="h-[80%]" />
              <Phone src={utEdit} alt="The edit sheet for an existing todo" className="h-[80%]" />
            </Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="2 / span 4" caption="While you talk, the mic becomes live voice bars.">
            <Panel bg="#fff" ratio="1 / 1" className="grain ut-grain"><img src={utOrbVoice} alt="The orb with white voice bars in its middle" loading="lazy" className="w-[78%] h-auto" /></Panel>
          </Fig>
          <Fig col="7 / span 5" caption="When: day tiles, times and alerts, in the same pills.">
            <img src={utPickers} alt="The when picker: file under, day tiles, times and alerts" loading="lazy" className="m-img ut-round" />
          </Fig>
        </Grid>
      </Section>

      <Section title="User flows" body="Six paths through the app, step by step, with the gesture that moves you on. Pick one.">
        <UtFlows />
      </Section>

      <Section title="The rest of the app" body="Insights for the week (what you talk about, and when you think out loud), and settings in grouped white cards with no dividers. Deleting always asks first, with one solid red button.">
        <Grid className="m-gap m-top">
          {[
            [utInsightsCharts, "Insights: the last seven days, a pie of the kinds, the hours you talk.", "Insights charts"],
            [utSettings, "Settings: is the watch paired, export, replay the intro.", "Settings"],
            [utDelete, "Delete asks first.", "The delete confirmation"],
          ].map(([src, cap, alt], i) => (
            <Fig key={alt} col={`${1 + i * 4} / span 4`} caption={cap}>
              <Panel bg="#efeee9" ratio="4 / 5" className="grain ut-grain"><Phone src={src} alt={alt} className="h-[84%]" /></Panel>
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title="On the watch" body={[
        "The capture screen stays true black, so the orb is the only thing on it (and it's kinder to the battery). Hold, talk, keep it.",
        "Swipe across and the watch takes on the iPhone's look: the same misty slate, the same kind-coloured cards, the same edit screen and the same pie.",
      ]}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption="Capture: the intro, hold to talk, keep it?">
            <div className="ut-band grain ut-grain" style={{ background: "#efeee9" }}>
              <WatchFace mp4={utWatchIntroMp4} webm={utWatchIntroWebm} alt="The watch intro: thought pills drifting over a green and coral field" />
              <WatchFace mp4={utWatchOrbMp4} webm={utWatchOrbWebm} alt="The watch home screen: the orb, hold to talk" />
              <WatchFace src={utWatchKeep} alt="Keep it? Play back, toss or send" />
            </div>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="1 / span 12" caption="Browsing: recent thoughts, editing one, filing it, your week.">
            <div className="ut-band ut-black">
              <WatchFace src={utWatchToday} alt="Recent thoughts on the watch, a coral reminder card" />
              <WatchFace src={utWatchEdit} alt="The watch edit screen" />
              <WatchFace src={utWatchFile} alt="File under: todo, reminder, idea, note" />
              <WatchFace src={utWatchPie} alt="Your week: streak, peak hour and a pie of the kinds" />
            </div>
          </Fig>
        </Grid>
      </Section>

      <Section title="The orb is the brand" body="One shape does three jobs: the button you hold, the mark in the wordmark, and the colours of the app icon. The icon is a lowercase u over the four kind colours, in light, dark and tinted.">
        <Grid className="m-gap m-top">
          <Fig col="1 / span 8" caption="The app icon, light, dark and tinted.">
            <Panel bg={MIST} ratio="2 / 1" className="grain ut-grain ut-icons">
              {[[utIcon, "light"], [utIconDark, "dark"], [utIconTinted, "tinted"]].map(([src, n]) => <img key={n} src={src} alt={`The Utter app icon, ${n}`} loading="lazy" />)}
            </Panel>
          </Fig>
          <Fig col="9 / span 4" caption="The orb at rest: it never quite sits still.">
            <Panel bg="#efeee9" ratio="1 / 1" className="grain ut-grain"><div className="ut-orb"><Clip mp4={utOrbMp4} webm={utOrbWebm} /></div></Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 3")}>The icon worn: the u and its four colours fill the whole watch face.</p>
          <Fig col="5 / span 7">
            <img src={utBrandWrist} alt="An Apple Watch Ultra on a wrist, its face filled with the Utter icon: a white u over the kind colours" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="1 / span 12" caption="The wordmark: SF Pro, lowercase, and a full stop that is a tiny orb.">
            <Panel bg={MIST} ratio="12 / 4" className="grain ut-grain"><Wordmark /></Panel>
          </Fig>
        </Grid>
      </Section>

      <Section title={impact.heading}>
        <Grid className="m-gap-sm">
          {impact.stats.map((st, i) => (
            <div key={st.label} data-fade className="m-stat" style={at(`${1 + i * 4} / span 4`)}>
              <p className="m-xl">{st.value}</p>
              <p className="m-grey">{st.label}</p>
            </div>
          ))}
        </Grid>
      </Section>

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </div>
  );
};

// ---------------------------------------------------------------- Joydrop
// after motherdesign.com/work/PurpleGarden: the phone in a hand, notifications on frosted glass over
// soft blurred colour, the brand laid out as a moodboard, the palette as tall strips
const bgImg = (src) => `center / cover no-repeat url(${src})`;
const JD = { dark: "#0D0B09", ink: "#1C1612", volt: "#7B2FFF", white: "#F5F0E8", grain: "#C9B99A", ash: "#8A7F74" };
// the app's own type: Fraunces for the voice, Space Mono for the labels
const useJoydropFonts = () => {
  useEffect(() => {
    if (document.querySelector("link[data-app-fonts=joydrop]")) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.appFonts = "joydrop";
    l.href = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Space+Mono&display=swap";
    document.head.appendChild(l);
  }, []);
};

// one iOS notification on frosted glass
const Notif = ({ title, text, when = "now", style }) => (
  <div className="jd-notif" style={style}>
    <img src={jdIcon} alt="" className="jd-notif-icon" />
    <div className="jd-notif-text">
      <p><b>{title}</b><span>{when}</span></p>
      <p>{text}</p>
    </div>
  </div>
);
// real trigger titles from the app; the names are made up
const NOTIFS = [
  { title: "New Joydrop Received!", text: "Dina sent you a joydrop. Take a look!", when: "now" },
  { title: "New post in community", text: "Lalitha posted in Book Club.", when: "2m ago" },
  { title: "New Connection Request!", text: "Rachandeep wants to connect with you.", when: "9m ago" },
  { title: "Community Invitation", text: "Dina invited you to join Morning Runners.", when: "1h ago" },
  { title: "New Reply to Your Comment", text: "Lalitha replied: “this made my whole week”", when: "3h ago" },
];

// the triggers stacking in one by one when the panel scrolls into view
const NotifStack = () => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setInView(true), io.disconnect()), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`jd-notif-stack ${inView ? "is-in" : ""}`}>
      {NOTIFS.map((n, i) => <Notif key={n.title} {...n} style={{ "--i": i }} />)}
    </div>
  );
};

// the brand as a moodboard on warm black: type, the logo with its notes, the palette, photos, a screen
const Moodboard = () => (
  <div className="jd-board">
    <div className="jd-b jd-b-type" style={{ left: "1.5%", top: "4%", width: "19%", height: "40%" }}>
      <span className="jd-mono">Fraunces / 9–144</span>
      <span className="jd-aa">Aa</span>
      <span className="jd-mono">Space Mono / labels</span>
    </div>
    <div className="jd-b jd-b-logo" style={{ left: "22.5%", top: "8%", width: "31%", height: "36%" }}>
      <img src={jdIcon} alt="" />
      <span className="jd-word">joydrop</span>
      <span className="jd-mono jd-note" style={{ left: "6%", top: "8%" }}>Warm</span>
      <span className="jd-mono jd-note" style={{ right: "6%", top: "8%" }}>Handmade</span>
      <span className="jd-mono jd-note" style={{ left: "6%", bottom: "8%" }}>Seen</span>
      <span className="jd-mono jd-note" style={{ right: "6%", bottom: "8%" }}>One accent</span>
    </div>
    <img className="jd-b" src={jdHands} alt="" style={{ left: "56%", top: "4%", width: "22%", height: "52%" }} />
    <img className="jd-b" src={jdLaugh} alt="" style={{ left: "80%", top: "12%", width: "18.5%", height: "30%" }} />
    <img className="jd-b jd-b-phone" src={jdHighlight} alt="" style={{ left: "4%", top: "49%", width: "13%" }} />
    <div className="jd-b jd-b-palette" style={{ left: "22.5%", top: "48%", width: "31%", height: "36%" }}>
      <div className="jd-strips">{Object.values(JD).map((c) => <span key={c} style={{ background: c }} />)}</div>
      <div className="jd-strips jd-strips-2">{["#E9DFFA", "#CDB8F4", "#F0B7E8", "#3D5BFF", "#2A1A66"].map((c) => <span key={c} style={{ background: c }} />)}</div>
    </div>
    <img className="jd-b" src={jdDance} alt="" style={{ left: "56%", top: "60%", width: "18%", height: "26%" }} />
    <div className="jd-b jd-b-seen" style={{ left: "76%", top: "46%", width: "22.5%", height: "36%" }}>
      <span>Seen starts here.</span>
      <span className="jd-mono">Spread joy</span>
    </div>
    <span className="jd-board-word" aria-hidden>joydrop</span>
  </div>
);

// the palette as Mother sets it: tall strips, the darkest widest, the tints in a row beneath
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
};
const JD_TINTS = [["Lilac", "#E9DFFA"], ["Haze", "#CDB8F4"], ["Blush", "#F0B7E8"], ["Night", "#2A1A66"]];
// low: [name, background, label] for the row underneath (tints by default; Layer passes its photos)
const Palette = ({ colors, low, className = "", ink = JD.ink, paper = JD.white }) => (
  <div className={`jd-palette ${className}`}>
    <div className="jd-palette-top">
      {colors.map((c, i) => (
        <div key={c.hex} style={{ background: c.hex, flex: i === 0 ? 4 : 1, color: light(c.hex) ? ink : paper }}>
          <span className="jd-mono">{c.name}<br />{c.hex}</span>
        </div>
      ))}
    </div>
    <div className="jd-palette-low">
      {(low || JD_TINTS.map(([n, h]) => [n, h, `${n} ${h}`])).map(([n, bg, label]) => (
        <div key={n} style={{ background: bg, color: bg.startsWith("#") && light(bg) ? ink : paper }}><span className="jd-mono">{label}</span></div>
      ))}
    </div>
  </div>
);

const WEB_SCREENS = [
  { src: jdWebOnboarding, label: "Onboarding" },
  { src: jdWebFeed, label: "Feed" },
  { src: jdWebSend, label: "Send a joydrop" },
  { src: jdWebNotifications, label: "Notifications" },
  { src: jdWebCommunities, label: "Communities" },
  { src: jdWebMarketplace, label: "Marketplace" },
];

// a browser window: three dots and the address, then the screen at its own shape
const Browser = ({ className = "", children }) => (
  <div className={`jd-browser ${className}`}>
    <div className="jd-browser-bar"><i /><i /><i /><span>app.joydrop.me</span></div>
    {children}
  </div>
);

// the hand photo as an iPhone frame: a screen (still or loop) is warped onto the photo's display with a
// perspective transform from its four corners (fractions of the 1600x2000 photo: TL, TR, BR, BL)
// each photo: the picture, its height over width, and where its display sits (fractions: TL, TR, BR, BL;
// fitted to the display's edges, then pushed out a hair so nothing of the old screen shows)
const HANDS = {
  camera: { src: jdHandCamera, ratio: 2000 / 1600, quad: [[0.3244, 0.2035], [0.6485, 0.2035], [0.6367, 0.7605], [0.3200, 0.7605]] },
  // a still: the search screen and the tapping finger are baked into the photo
  // a still: Layer's shelf screen baked into the photo, the notch and fingers kept from it
  // a still: the questions screen baked into the phone on the cloth, its photo running up under the status bar
  lyStand: { src: lyQuestionsStand, ratio: 1, quad: [[0.4847, 0.1835], [0.7823, 0.1847], [0.7798, 0.8201], [0.4856, 0.8235]] },
  // a still: the tour's last card baked into the phone in front of the cork
  // the start screen plays on the phone between two hands; the photo has its poster baked in, so the edges match
  lyStart: { src: lyStartHands, ratio: 2000 / 1600, radius: "40px", quad: [[0.5605, 0.3743], [0.7898, 0.3743], [0.784, 0.7613], [0.5594, 0.7622]] },
  lyTour: { src: lyTourStand, ratio: 1, quad: [[0.1716, 0.3133], [0.4325, 0.3126], [0.4325, 0.8756], [0.1729, 0.8804]] },
  lyHand: { src: lyShelfHand, ratio: 2000 / 1600, quad: [[0.4944, 0.2999], [0.7622, 0.3739], [0.5032, 0.7615], [0.2366, 0.6874]] },
  hold: { src: jdHandSearch, ratio: 1800 / 1422, quad: [[0.6364, 0.1539], [0.929, 0.1956], [0.7391, 0.7511], [0.4367, 0.6967]] },
  sofa: { src: jdHandSofa, ratio: 1748 / 1392, radius: 56, quad: [[0.0625, 0.1878], [0.443, 0.0668], [0.9416, 0.7035], [0.5611, 0.8613]] },
  // a laptop display: 1.54 wide, rounded only at the top, the camera notch drawn back over the recording;
  // the recording was made on a MacBook at the display's own shape, so it fills the screen edge to edge
  // a 16:10 display with no notch; the full-screen recording (1.54) fills it, losing a thin strip top and bottom
  desk: { src: jdLaptopDesk, ratio: 1600 / 2000, screen: { w: 1612, h: 1000 }, radius: 0, fit: "object-cover object-center", quad: [[0.122, 0.1083], [0.8589, 0.1004], [0.8535, 0.6708], [0.1357, 0.6798]] },
  // the armchair MacBook on the Even page, steeply angled; its recording is the display's own shape
  couch: { src: evCouchLaptop, ratio: 1334 / 2000, screen: { w: 1540, h: 1000 }, radius: "18px 18px 2px 2px", notch: true, fit: "object-fill", quad: [[0.1523, 0.2918], [0.5124, 0.0306], [0.5782, 0.4261], [0.239, 0.7141]] },
  // the sofa-arm MacBook on the Even page, nearly straight on
  evThemes: { src: evThemesLaptop, ratio: 1600 / 2000, screen: { w: 1612, h: 1000 }, radius: 0, quad: [[0.122, 0.1083], [0.8589, 0.1004], [0.8535, 0.6708], [0.1357, 0.6798]] },
  csLap: { src: csSofaLaptop, ratio: 1334 / 2000, screen: { w: 1540, h: 1000 }, radius: "18px 18px 2px 2px", notch: true, fit: "object-fill", quad: [[0.2924, 0.2481], [0.6601, 0.2092], [0.6822, 0.5994], [0.3188, 0.6751]] },
  sofaLap: { src: evSofaLaptop, ratio: 1334 / 2000, screen: { w: 1540, h: 1000 }, radius: "18px 18px 2px 2px", notch: true, fit: "object-fill", quad: [[0.2924, 0.2481], [0.6601, 0.2092], [0.6822, 0.5994], [0.3188, 0.6751]] },
  laptop: { src: jdLaptopChair, ratio: 1322 / 2000, screen: { w: 1540, h: 1000 }, radius: "14px 14px 0 0", notch: true, fit: "object-fill", quad: [[0.2464, 0.1196], [0.824, 0.1829], [0.7839, 0.7768], [0.2013, 0.6885]] },
};
const SCREEN = { w: 390, h: 845 };
// maps a w x h box onto a quad (Heckbert's square-to-quad), as a CSS matrix3d
const toQuad = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(",");
};
// children, when given, play on the screen in place of a recording
const HandPhone = ({ hand = "camera", poster, mp4, alt = "", children }) => {
  const H = HANDS[hand];
  const ref = useRef(null);
  const [W, setW] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const quad = H.quad.map(([x, y]) => [x * W, y * W * H.ratio]);
  const S = H.screen || SCREEN, fit = H.fit || "object-cover object-top";
  // a still: the baked photo already shows the screen, so it is just the picture
  if (!mp4 && !children)
    return (
      <div ref={ref} className="jd-hand" style={{ aspectRatio: `1 / ${H.ratio}` }}>
        <img src={H.src} alt={alt} className="jd-hand-photo" />
      </div>
    );
  return (
    <div ref={ref} className="jd-hand" role="img" aria-label={alt} style={{ aspectRatio: `1 / ${H.ratio}` }}>
      <img src={H.src} alt="" className="jd-hand-photo" />
      {W > 0 && (
        <div className="jd-hand-screen" style={{ width: S.w, height: S.h, borderRadius: H.radius, transform: `matrix3d(${toQuad(S.w, S.h, quad)})` }}>
          {children || <Clip mp4={mp4} poster={poster} className={`w-full h-full ${fit}`} />}
          {H.notch && <i className="jd-lap-notch" />}
        </div>
      )}
    </div>
  );
};

// one notification up close, as Purple Garden does it: a glass card running off the right edge,
// the app icon big on its tile, the title and the line in large white type
const BigNotif = ({ bg, title, text }) => (
  <div className="jd-bignotif" style={{ background: bg }}>
    <div className="jd-bignotif-card">
      <span className="jd-bignotif-tile"><img src={jdIcon} alt="" /></span>
      <div><p className="jd-bignotif-title">{title}</p><p className="jd-bignotif-text">{text}</p></div>
    </div>
  </div>
);

// a phone on a panel (photo or colour), screen as a still or a loop
const PhonePanel = ({ bg, ratio = "4 / 5", frame, poster, mp4, h = "h-[80%]" }) => (
  <Panel bg={bg} ratio={ratio}>
    <Device kind="phone" frame={frame} poster={poster} mp4={mp4} className={`${h} drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)]`} />
  </Panel>
);

const JoydropPage = ({ p }) => {
  useJoydropFonts();
  const S = (h) => p.sections.find((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const solution = S("Solution"), problem = S("Problem"), eng = S("Getting to iOS"), visual = S("Redesign");
  const feed = S("Design decisions"), onboard = S("Answer the why before sign-up");
  const communities = S("Communities"), notifs = S("Notifications"), inapp = S("Person first, next step on the row");
  const search = S("One job per button"), web = S("On the web"), impact = S("Impact");
  const iphone = solution.phoneDemo.frame;
  const why = (d) => `${d.decision.options[d.decision.chose].label}. ${d.decision.why}`;
  return (
    <>
      <Opening
        p={p}
        cover={
          <div className="jd-cover" style={{ background: bgImg(jdBlurViolet) }}>
            <span className="jd-cover-word">joydrop</span>
          </div>
        }
        lead="Recognition that takes thirty seconds, and lasts."
        aside={<PhonePanel bg={bgImg(jdBlurLilac)} frame={iphone} mp4={solution.phoneDemo.mp4} poster={solution.phoneDemo.poster} h="h-[84%]" />}
        facts={[
          ["What I did", p.role],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Team", p.team.map((t) => t.name).join(", ")],
          ["Live", <a key="site" href={p.site} target="_blank" rel="noopener noreferrer" className="m-link">{p.siteLabel}</a>],
        ]}
        intro={[p.summary, problem.body, solution.body]}
      />

      {/* three panels in a row (Purple Garden's strip): the voice, the phone in a hand, the notification */}
      <Grid className="m-gap">
        <Fig col="1 / span 4">
          <div className="jd-quote" style={{ background: JD.white }}>
            <span className="jd-mono">Onboarding</span>
            <p>Someone out there is about to be seen.</p>
            <span className="jd-mono">joydrop.me</span>
          </div>
        </Fig>
        <Fig col="5 / span 4">
          <div className="jd-tile"><img src={jdHand} alt="Sending a joydrop on an iPhone, held in a hand" className="jd-tile-img" /></div>
        </Fig>
        <Fig col="9 / span 4">
          <BigNotif bg={bgImg(jdHolo)} title="Joydrop" text="Dina sent you a joydrop. Take a look!" />
        </Fig>
      </Grid>

      <Section title={visual.heading} body={visual.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption="The brand world: warm black, one violet, Fraunces for the voice and Space Mono for the labels. Neo-brutalist on purpose, so it feels made by hand." capCol="36rem">
            <Moodboard />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 3")}>The palette: two blacks, one violet and warm neutrals. The tints under them sit behind the screens on this page.</p>
          <Fig col="4 / span 9"><Palette colors={visual.brand.colors} /></Fig>
        </Grid>
        <Grid className="m-gap">
          {/* these two pngs come with their own iPhone frame, so they go on the panel as they are */}
          <Fig col="1 / span 6" caption="Before. The web login, squeezed onto a phone.">
            <Panel bg={bgImg(jdBlurCream)}><img src={visual.compare.before} alt="" loading="lazy" className="w-[41%] h-auto drop-shadow-[0_30px_40px_rgba(0,0,0,0.3)]" /></Panel>
          </Fig>
          <Fig col="7 / span 6" caption={"After. The native iOS login: “Seen starts here.”"}>
            <Panel bg={bgImg(jdBlurNight)}><img src={visual.compare.after} alt="" loading="lazy" className="w-[41%] h-auto drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" /></Panel>
          </Fig>
        </Grid>
      </Section>

      <Section title={eng.heading} body={eng.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12">
            <Panel bg={bgImg(jdHolo)} ratio="16 / 9"><img src={jdPhones} alt="Three iPhones showing Joydrop: the feed, a drop's preview, and the first-drop screen" className="w-[68%] h-auto drop-shadow-[0_40px_50px_rgba(10,4,30,0.45)]" /></Panel>
          </Fig>
        </Grid>
      </Section>

      <Section title={feed.heading} body={[feed.body, why(feed)]}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 5" caption={feed.image.caption}>
            <img src={feed.image.src} alt="" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        {/* the three after-screens, four columns each, each on its own photo */}
        <Grid className="m-gap">
          {feed.carousel.map((c, i) => (
            <Fig key={c.poster} col={`${1 + i * 4} / span 4`} caption={c.caption}>
              <PhonePanel bg={c.tone} frame={c.frame} poster={c.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Statement text="The moment to say thanks always passes. Joydrop gives it thirty seconds to land." />

      <Section title={onboard.heading} body={[...onboard.decision.options.map((o) => `${o.label}: ${o.note}`), why(onboard)]}>
        <Grid className="m-gap m-top">
          <Fig col="3 / span 8" caption={onboard.image.caption}>
            <img src={onboard.image.src} alt="" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          {onboard.phones.map((ph, i) => (
            <Fig key={ph.poster} col={i ? "7 / span 6" : "1 / span 6"} caption={ph.caption}>
              <PhonePanel bg={ph.tone} ratio="1 / 1" frame={ph.frame} mp4={ph.mp4} poster={ph.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title={notifs.heading} body={notifs.body}>
        {/* the triggers, stacked like a lock screen, on frosted glass over violet */}
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12">
            <Panel bg={bgImg(jdBlurViolet)} ratio="16 / 9" className="jd-notif-panel">
              <NotifStack />
            </Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          {/* the lock screen in a hand, the banner on its own panel */}
          <Fig col="2 / span 5" caption={notifs.phones[0].caption}>
            <HandPhone poster={notifs.phones[0].poster} alt="Joydrop notifications grouped on an iPhone lock screen, held in a hand" />
          </Fig>
          <Fig col="8 / span 5" caption={notifs.phones[1].caption}>
            <PhonePanel bg={notifs.phones[1].tone} frame={notifs.phones[1].frame} poster={notifs.phones[1].poster} />
          </Fig>
        </Grid>
      </Section>

      <Section title={communities.heading} body={[communities.body, communities.list.join(". ") + "."]}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 10" caption={communities.media[0].caption}>
            <img src={communities.media[0].src} alt="" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="3 / span 10" caption={communities.media[1].caption}>
            <img src={communities.media[1].src} alt="" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      {/* two smaller fixes, before and after side by side with the note beside */}
      {[inapp, search].map((d, k) => (
        <Section key={d.heading} title={d.heading} body={d.body}>
          <Grid className="m-gap m-top">
            {k === 1 && <p className="m-cap m-side" style={at("1 / span 3")}>{d.compare.caption}</p>}
            <Fig col={k ? "4 / span 4" : "1 / span 4"} caption="Before">
              <PhonePanel bg="#efeee9" frame={d.compare.frame} poster={d.compare.before} />
            </Fig>
            <Fig col={k ? "8 / span 5" : "5 / span 5"} caption="After">
              {/* both afters in a hand */}
              {k ? (
                <HandPhone hand="hold" poster={d.compare.after} alt="Joydrop's search on an iPhone, held in a hand" />
              ) : (
                <HandPhone hand="sofa" poster={d.compare.after} alt="Joydrop's in-app notifications on an iPhone, held in a hand" />
              )}
            </Fig>
            {k === 0 && <p className="m-cap m-side" style={at("10 / span 3")}>{d.compare.caption}</p>}
          </Grid>
        </Section>
      ))}

      <Section title={web.heading} body={web.body}>
        {/* the recordings are 2:1, wider than a laptop screen, so they sit in plain browser windows
            at their own shape instead of being cropped by a MacBook frame */}
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption="Logging in, the feed, notifications and sending a Joydrop.">
            <HandPhone hand="laptop" mp4={jdWebLaptopMp4} poster={jdWebLaptopPoster} alt="Joydrop on the web, on a MacBook" />
          </Fig>
        </Grid>
        {/* what changes with the space, three across */}
        <Grid className="m-gap">
          <ol className="jd-points" style={at("4 / span 9")}>
            {web.list.map((t, i) => (
              <li key={t}><p className="m-num">{String(i + 1).padStart(2, "0")}</p><p>{t}</p></li>
            ))}
          </ol>
        </Grid>
        <Grid className="m-gap">
          <Fig col="1 / span 8">
            <HandPhone hand="desk" mp4={jdWebCommunitiesMp4} poster={jdWebCommunitiesPoster} alt="Joydrop's communities and marketplace on a MacBook" />
          </Fig>
          <p className="m-cap m-side" style={at("10 / span 3")}>A community, adding a member, then the marketplace: claiming a spot at an event.</p>
        </Grid>
        {/* every web screen on one wall, three by two */}
        <Grid className="m-gap">
          <Fig col="1 / span 12" caption="Six screens of the web app, from onboarding to the marketplace.">
            <div className="jd-wall" style={{ background: bgImg(jdBlurLilac) }}>
              {WEB_SCREENS.map((w) => (
                <div key={w.label}>
                  <Browser><img src={w.src} alt={w.label} loading="lazy" className="jd-browser-media" /></Browser>
                  <p className="jd-mono jd-wall-label">{w.label}</p>
                </div>
              ))}
            </div>
          </Fig>
        </Grid>
      </Section>

      <Section title={impact.heading}>
        <Grid className="m-gap-sm">
          {impact.stats.map((st, i) => (
            <div key={st.label} data-fade className="m-stat" style={at(`${1 + i * 4} / span 4`)}>
              <p className="m-xl">{st.value}</p>
              <p className="m-grey">{st.label}</p>
            </div>
          ))}
        </Grid>
      </Section>

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </>
  );
};

// ---------------------------------------------------------------- Layer
// the app's own voice: warm paper, near-black ink, one bronze accent, spaced capitals for labels and a
// handwritten script for the second word of every heading. Its screens sit on the blurred photos the app
// itself uses, or on paper.
const LY = { paper: "#E8E6DE", ivory: "#ECE9E0", stone: "#B8B6AF", ink: "#111111", bronze: "#764823" };
// an app's own typefaces, fetched only when its case study opens
const useAppFonts = (key, families) => {
  useEffect(() => {
    if (document.querySelector(`link[data-app-fonts="${key}"]`)) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.appFonts = key;
    l.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.appendChild(l);
  }, [key, families]);
};
const useLayerFonts = () => useAppFonts("layer", "family=Jost:wght@400&family=Pinyon+Script");

// a design call, set big: the dropped options struck through in grey, the kept one in ink and tagged.
// one per line, or (inline) running on like a sentence when there are many short ones
const Choice = ({ d, inline = false }) => (
  <Grid className="m-gap m-top">
    <div data-fade className={inline ? "m-choice is-inline" : "m-choice"} style={at("1 / span 10")}>
      {d.options.map((o, i) => (
        <p key={o.label} className={`m-xl ${i === d.chose ? "" : "m-grey m-strike"}`}>
          {o.label}{i === d.chose && <span className="m-kept-tag ly-kept">Kept</span>}
        </p>
      ))}
    </div>
  </Grid>
);
// a heading the way the app sets one: the first words in Jost, the last in bronze script
const LyHead = ({ text, className = "" }) => {
  const i = text.lastIndexOf(" ");
  return <span className={`ly-head ${className}`}>{text.slice(0, i)} <em>{text.slice(i + 1)}</em></span>;
};

const LayerPage = ({ p }) => {
  useLayerFonts();
  const S = (h) => p.sections.filter((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const [solution] = S("Solution"), [problem] = S("Problem"), [onboarding] = S("Onboarding");
  const [decision] = S("Design decision"), [goodPhoto, routines] = S("Core flows");
  const [visual] = S("Visual design"), [privacy] = S("Privacy"), [later] = S("What's next");
  const d = decision.decision;
  return (
    <>
      <Opening
        p={p}
        cover={<img src={lyCard} alt="Layer on an iPhone, lying on a cork coaster on linen" className="m-cover-img ly-cover-img" />}
        lead="Skin, in order."
        aside={<HandPhone hand="lyStart" mp4={onboarding.carousel[0].mp4} poster={onboarding.carousel[0].poster} alt="Layer's start screen, skin, in order, on an iPhone between two hands" />}
        facts={[
          ["What I did", "Design, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary, problem.body]}
      />

      {/* three flows, three phones, each on the blurred photo the app pairs it with: one to a row,
          zigzagging (phone left and words right, then the other way round), so each gets its own room */}
      <Section title={solution.heading} body={solution.body}>
        {solution.flows.map((f, i) => {
          const flip = i % 2 === 1;
          return (
            <Grid key={f.label} className={`${i ? "m-gap" : "m-gap m-top"} ly-zig`}>
              <Fig col={flip ? "7 / span 6" : "1 / span 6"}>
                <PhonePanel bg={f.tone} ratio="4 / 3" frame={f.frame} mp4={f.mp4} poster={f.poster} h="h-[86%]" />
              </Fig>
              <div data-fade className="ly-zig-text" style={at(flip ? "2 / span 4" : "8 / span 4")}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{f.label}</p>
                <p className="m-grey">{f.text}</p>
              </div>
            </Grid>
          );
        })}
      </Section>

      {/* the type and the colour, early, because every screen after this is set in them */}
      <Section title={visual.heading} body={visual.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 5" caption={visual.phones[0].caption}>
            <HandPhone hand="lyHand" poster={visual.phones[0].poster} alt="Layer's shelf on an iPhone, held in a hand" />
          </Fig>
          <Fig col="6 / span 7" className="ly-pal-fig" caption="The palette: warm paper and stone, near-black ink, one bronze for the thing to tap. Underneath, the four blurred photos the screens sit on.">
            <Palette className="ly-palette" ink={LY.ink} paper={LY.ivory} colors={visual.brand.colors}
              low={[["Hills", bgImg(lyHills), "Hills"], ["Water", bgImg(lyWater), "Water"], ["Trees", bgImg(lyTrees), "Trees"], ["Beach", bgImg(lyBeach), "Beach"]]} />
          </Fig>
        </Grid>
      </Section>

      <Section title={onboarding.heading} body="The same bottle means different things on different skin, so Layer asks first: your skin type, how easily it reacts, and how it has handled actives like retinol.">
        <Grid className="m-gap m-top">
          {/* the start screen already plays at the top, so the questions and the tour's last card */}
          {onboarding.carousel.slice(1).map((c, i) => (
            <Fig key={c.poster} col={i ? "7 / span 6" : "1 / span 6"} caption={c.caption}>
              {i ? (
                <HandPhone hand="lyTour" poster={c.poster} alt="The last card of Layer's tour on an iPhone, in front of a cork board" />
              ) : (
                <HandPhone hand="lyStand" poster={c.poster} alt="Layer's skin questions on an iPhone standing on linen" />
              )}
            </Fig>
          ))}
        </Grid>
      </Section>

      <Statement text={`${problem.heading}, in tiny type nobody can use. Layer reads it for you.`} />

      <Section title={decision.heading} body={d.why}>
        <Choice d={d} />
        <Grid className="m-gap">
          <ol className="m-steps ly-steps" style={at("4 / span 9")}>
            {decision.steps.map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      <Section title={goodPhoto.heading} body="Everything Layer knows about a product comes from this one photo, so the screen coaches the shot before the camera opens.">
        {/* one phone, centred on the page at the same size as the flows above, the caption under it */}
        <Grid className="m-gap m-top">
          <Fig col="4 / span 6" caption={goodPhoto.phones[0].caption}>
            <PhonePanel bg={goodPhoto.phones[0].tone} ratio="4 / 3" frame={goodPhoto.phones[0].frame} poster={goodPhoto.phones[0].poster} h="h-[86%]" />
          </Fig>
        </Grid>
      </Section>

      <Section title={routines.heading} body={routines.list}>
        <Grid className="m-gap m-top">
          {routines.phones.map((ph, i) => (
            <Fig key={ph.poster} col={i ? "7 / span 6" : "1 / span 6"} caption={ph.caption}>
              <PhonePanel bg={i ? bgImg(lyTrees) : bgImg(lyWater)} ratio="1 / 1" frame={ph.frame} poster={ph.poster} h="h-[84%]" />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title={privacy.heading} body={privacy.list}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12">
            <Panel bg={bgImg(lyHills)} ratio="16 / 9"><img src={lyPhones} alt="Three iPhones showing Layer: the start screen, a voice check-in and a routine review" loading="lazy" className="w-[60%] h-auto drop-shadow-[0_40px_50px_rgba(20,12,4,0.45)]" /></Panel>
          </Fig>
        </Grid>
      </Section>

      <Section title={later.heading} body={later.list} />

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </>
  );
};

// ---------------------------------------------------------------- Bound
// paper and ink: a blackletter name, a letterpress serif in small caps, a typewriter mono for pages and
// dates, and the screens on blurred photos of people reading
const BD = { paper: "#F2EADB", card: "#FAF5EA", ink: "#221A14", forest: "#2F4A35", oxblood: "#8A2C22" };
const BoundPage = ({ p }) => {
  useAppFonts("bound-mother", "family=IM+Fell+English+SC&family=DM+Mono:wght@400&family=UnifrakturMaguntia");
  const S = (h) => p.sections.filter((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const [solution] = S("Solution"), [problem] = S("Problem"), [research] = S("Research"), [process] = S("Process");
  const [spoilers, tear, seal] = S("Design decision"), [meetup, small] = S("Core flows");
  const [hood] = S("Under the hood"), [visual] = S("Visual design"), [later] = S("What's next"), [reflection] = S("Reflection");
  const why = (d) => [d.body, ...d.decision.options.map((o) => `${o.label}: ${o.note}`), d.decision.why].filter(Boolean);
  return (
    <>
      <Opening
        p={p}
        cover={
          <div className="jd-cover bd-cover" style={{ background: bgImg(bdLibrary) }}>
            <span className="bd-cover-word">Bound</span>
          </div>
        }
        lead="A book club that lives on a shelf, not in a group chat."
        aside={<Panel bg={bgImg(bdReading)} ratio="4 / 5"><img src={p.hero} alt="Bound's start screen and shelves on two iPhones" className="w-[78%] h-auto" /></Panel>}
        facts={[
          ["What I did", "Design, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stackLabel],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary, problem.body]}
      />

      {/* the three flows, each on its own photo of people reading */}
      <Section title="The app" body="Tear in, put your books on the shelf, add the next one.">
        <Grid className="m-gap m-top">
          {solution.flows.map((f, i) => (
            <Fig key={f.label} col={`${1 + i * 4} / span 4`} caption={<><span className="m-ink">{f.label}.</span> {f.text}</>}>
              <PhonePanel bg={f.tone} frame={f.frame} mp4={f.mp4} poster={f.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      {/* the old group chat, typing itself out */}
      <Section title={research.heading} body={research.chat.text}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 7">
            <Panel bg={research.chat.tone} ratio="7 / 6"><GroupChat chat={research.chat} frame={research.chat.frame} /></Panel>
          </Fig>
          <p className="m-cap m-side" style={at("9 / span 4")}>The club's real thread, more or less: what page, whose place, and who spoiled what.</p>
        </Grid>
      </Section>

      <Statement text={`${problem.heading}. Now it lives on one shelf.`} />

      <Section title={process.heading} body={process.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={process.image.caption}>
            <img src={process.image.src} alt="Lo-fi wireframes of Bound's core flow" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      <Section title={spoilers.heading} body={why(spoilers)}>
        <Choice d={spoilers.decision} />
        <Grid className="m-gap">
          {spoilers.carousel.map((c, i) => (
            <Fig key={c.poster} col={`${1 + i * 4} / span 4`} caption={c.caption}>
              <PhonePanel bg={[BD.paper, BD.ink, BD.paper][i]} frame={c.frame} poster={c.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title={tear.heading} body={why(tear)}>
        <Choice d={tear.decision} />
        <Grid className="m-gap">
          <Fig col="1 / span 12" caption={tear.image.caption}>
            <img src={tear.image.src} alt="The tear transition, frame by frame" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      <Section title={meetup.heading} body={meetup.list}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 8">
            <PhonePanel bg={meetup.phoneDemo.tone} ratio="3 / 2" frame={meetup.phoneDemo.frame} mp4={meetup.phoneDemo.mp4} poster={meetup.phoneDemo.poster} h="h-[86%]" />
          </Fig>
          <p className="m-cap m-side" style={at("10 / span 3")}>{meetup.phoneDemo.caption}</p>
        </Grid>
      </Section>

      <Section title={small.heading}>
        <Grid className="m-gap m-top">
          {small.carousel.map((c, i) => (
            <Fig key={c.poster} col={`${1 + i * 4} / span 4`} caption={<><span className="m-ink">{c.title}.</span> {c.caption}</>}>
              <PhonePanel bg={bgImg([bdNotes, bdWindow, bdReaders][i])} frame={c.frame} poster={c.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title={hood.heading} body="Offline first, live when it matters, and the privacy rules in Postgres where no client can skip them.">
        <Grid className="m-gap-sm">
          <ol className="m-steps bd-steps" style={at("4 / span 9")}>
            {hood.steps.map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      <Section title={visual.heading} body="The look came from old library cards, bookcloth and letterpress: cream paper, dark ink, and the deep colours of cloth bindings.">
        <Grid className="m-gap m-top">
          <Fig col="1 / span 7" caption="A blackletter for the name, IM Fell English in small caps for headings, DM Mono for pages and dates.">
            <div className="ly-type bd-type" style={{ background: BD.paper }}>
              <span className="bd-mono">p. 214 · Oct 6</span>
              <div>
                <p className="bd-black">Bound</p>
                <p className="bd-fell">Reading now</p>
              </div>
              <span className="bd-mono">Club notes (2) · Spoilers past p. 228</span>
            </div>
          </Fig>
          <Fig col="8 / span 5" caption={visual.phones[0].caption}>
            <PhonePanel bg={BD.ink} ratio="7 / 8" frame={visual.phones[0].frame} poster={visual.phones[0].poster} h="h-[86%]" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 3")}>The palette: paper and card, ink, and the colours of cloth bindings. Underneath, the photos the screens sit on.</p>
          <Fig col="4 / span 9">
            <Palette className="bd-palette" ink={BD.ink} paper={BD.card} colors={visual.brand.colors}
              low={[["Library", bgImg(bdLibrary), "Library"], ["Reading", bgImg(bdReading), "Reading"], ["Readers", bgImg(bdReaders), "Readers"], ["Notes", bgImg(bdNotes), "Notes"], ["Window", bgImg(bdWindow), "Window"]]} />
          </Fig>
        </Grid>
      </Section>

      <Section title={seal.heading} body={seal.decision.why}>
        <Choice d={seal.decision} inline />
        <Grid className="m-gap">
          <Fig col="1 / span 12" caption={seal.images[0].caption}>
            <img src={seal.images[0].src} alt="Six app icon directions for Bound" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 4")}>{seal.images[1].caption}</p>
          <Fig col="6 / span 6">
            <img src={seal.images[1].src} alt="Bound's wax seal icon on an iPhone home screen" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      {/* what I learned: two lines, big */}
      <Section title="What I learned">
        <Grid className="m-gap-sm">
          {reflection.learned.map((l, i) => (
            <div key={l.title} data-fade className="m-stat" style={at(i ? "7 / span 6" : "1 / span 6")}>
              <p className="m-xl">{l.title}</p>
              <p className="m-grey">{l.text}</p>
            </div>
          ))}
        </Grid>
      </Section>

      <Section title={later.heading} body={later.list} />

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </>
  );
};

// ---------------------------------------------------------------- Even
// a map app, so the page borrows from wayfinding: the recording itself as the cover, the sketches on a
// strip you drag, the inks as round line bullets, the four palettes on one switcher, the numbers on a
// departure board
const EV = { ink: "#15120F", ground: "#F2F4CB", amber: "#FFC857", orange: "#E9724C", red: "#C5283D", blue: "#1D4ED8" };
// the colour each palette's bullet takes on the switcher
const THEME_DOT = { Peach: "#E9724C", Auburn: "#A8452F", Citrus: "#F2C230", Midnight: "#2B2F5A" };

// the four ways the city prints, on a laptop's screen: one at a time, crossfading, moving on by itself until you pick
const Themes = ({ items, every = 3500 }) => {
  const [on, setOn] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef(null);
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (held || !seen || still) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % items.length), every);
    return () => clearTimeout(t);
  }, [on, held, seen, still, items.length, every]);
  return (
    <div ref={root} className="ev-themes">
      <HandPhone hand="evThemes" alt={`Even's map on a MacBook, in ${items[on].title}`}>
        <div className="ev-themes-art">
          {items.map((t, i) => (
            <img key={t.src} src={t.src} alt="" loading="lazy" className={i === on ? "is-on" : ""} />
          ))}
        </div>
      </HandPhone>
      <div className="ev-themes-bar" role="tablist" aria-label="Map palettes">
        {items.map((t, i) => (
          <button key={t.title} type="button" role="tab" aria-selected={i === on} className={i === on ? "is-on" : ""}
            onClick={() => { setOn(i); setHeld(true); }}>
            <i style={{ background: THEME_DOT[t.title] }} />
            <span className="m-h">{t.title}</span>
            <span className="m-grey">{t.caption}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// the numbers as a departure board: a line bullet, what it is, and the figure in amber
const Board = ({ stats }) => (
  <div className="ev-board" data-fade>
    <div className="ev-board-head"><span>Line</span><span>Measure</span><span>Now</span></div>
    {stats.map((st, i) => (
      <div key={st.label} className="ev-board-row">
        <i style={{ background: [EV.orange, EV.blue, EV.red][i % 3] }}>{i + 1}</i>
        <span>{st.label}</span>
        <b>{st.value}</b>
      </div>
    ))}
  </div>
);


// the cover's name as a little cartoon, told with its own letters: the full stop crouches and hops back over
// the word, lands by the first e, then tunnels home through the word. It slips behind each letter and
// squeezes through the gaps between them, going thin and tall to fit, wriggling, then popping through,
// while the letters either side pinch in to make way. It comes out after the n and bounces into place.
// The gaps are measured off the real letters' ink along the dot's line, so it fits at any size; with
// reduced motion the word just sits still.
const EvenWord = () => {
  const box = useRef(null), dot = useRef(null), base = useRef(null), ls = useRef([]);
  const [g, setG] = useState(null);
  useEffect(() => {
    const measure = () => {
      const el = box.current, letters = ls.current;
      if (!el || letters.length < 4) return;
      [...letters, dot.current].forEach((x) => (x.style.transform = ""));
      const B = el.getBoundingClientRect();
      const cs = getComputedStyle(letters[0]), em = parseFloat(cs.fontSize);
      const cv = document.createElement("canvas"); cv.width = Math.ceil(B.width); cv.height = Math.ceil(B.height);
      const ctx = cv.getContext("2d");
      ctx.font = `${cs.fontWeight} ${em}px ${cs.fontFamily}`;
      const y0 = base.current.getBoundingClientRect().top - B.top;
      const r = ctx.measureText(".").actualBoundingBoxAscent / 2;
      const org = letters.map((x) => x.getBoundingClientRect().left - B.left);
      const ink = (i) => { const m = ctx.measureText("even"[i]); return { l: org[i] - m.actualBoundingBoxLeft, r: org[i] + m.actualBoundingBoxRight }; };
      const box4 = [0, 1, 2, 3].map(ink);
      // draw the four letters where the page put them, then read along the dot's line for the gaps
      letters.forEach((x, i) => ctx.fillText("even"[i], org[i], y0));
      const yy = Math.round(y0 - r);
      const row = ctx.getImageData(0, yy, cv.width, 1).data;
      const empty = (x) => row[Math.round(x) * 4 + 3] < 40;
      const gaps = [0, 1, 2].map((i) => {
        // the widest run of empty pixels between one letter's middle and the next one's
        const a = (box4[i].l + box4[i].r) / 2, b = (box4[i + 1].l + box4[i + 1].r) / 2;
        let best = null, run = null;
        for (let x = Math.ceil(a); x <= b; x++) {
          if (empty(x)) { run = run ? [run[0], x] : [x, x]; if (!best || run[1] - run[0] > best[1] - best[0]) best = run; } else run = null;
        }
        const [l, rr] = best || [(box4[i].r + box4[i + 1].l) / 2, (box4[i].r + box4[i + 1].l) / 2];
        return { x: (l + rr) / 2, w: rr - l };
      });
      // every letter pinches about the side away from the gap, on the baseline
      [...letters, dot.current].forEach((x) => { const rr = x.getBoundingClientRect(); x.dataset.oy = y0 - (rr.top - B.top); x.dataset.left = rr.left - B.left; });
      const d0 = dot.current.getBoundingClientRect(), m = ctx.measureText(".");
      const hx = d0.left - B.left - m.actualBoundingBoxLeft + (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 2;
      setG({ em, r, y: y0 - r, H: hx, start: box4[0].l - r * 1.6, gaps, ink: box4 });
    };
    let dead = false;
    document.fonts.ready.then(() => !dead && measure());
    const ro = new ResizeObserver(() => measure());
    ro.observe(box.current);
    return () => { dead = true; ro.disconnect(); };
  }, []);

  useEffect(() => {
    if (!g || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const L = ls.current, d = dot.current, { em, r, y, H, start, gaps, ink } = g;
    const PI = Math.PI, ease = (x) => 0.5 - Math.cos(PI * x) / 2;
    const arc = (a, b, h, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h * 4 * u * (1 - u)];
    // the plan: crouch, hop back, land, then for each gap: slide to it, squeeze and wriggle in it, pop out;
    // then slide out from behind the n to home and bounce
    const stops = [start, ...gaps.map((q) => q.x), H];
    const CROUCH = 200, HOP = 650, LAND = 220, SLIDE = 380, SQUEEZE = 420, HOME = 420;
    const RUN = CROUCH + HOP + LAND + gaps.length * (SLIDE + SQUEEZE) + SLIDE + HOME, T = RUN + 3200;
    let raf, t0 = performance.now();
    const pinch = (i, side, k) => {
      // narrow a letter toward its far side, as if the dot were pushing it aside
      const el = L[i], ox = (side < 0 ? ink[i].l : ink[i].r) - el.dataset.left;
      el.style.transformOrigin = `${ox}px ${el.dataset.oy}px`;
      el.style.transform = `scaleX(${1 - k})`;
    };
    const tick = (now) => {
      const t = (now - t0) % T;
      let x = H, yy = y, sx = 1, sy = 1, behind = false;
      L.forEach((el) => (el.style.transform = ""));
      if (t < CROUCH) { const k = ease(t / CROUCH); sx = 1 + 0.25 * k; sy = 1 - 0.25 * k; }
      else if (t < CROUCH + HOP) { const u = (t - CROUCH) / HOP; [x, yy] = arc([H, y], [start, y], 0.7 * em, u); sx = 1 - 0.15 * Math.sin(PI * u); sy = 1 + 0.2 * Math.sin(PI * u); }
      else if (t < CROUCH + HOP + LAND) { const u = (t - CROUCH - HOP) / LAND, s = Math.sin(PI * u); x = start; sx = 1 + 0.35 * s; sy = 1 - 0.3 * s; }
      else {
        let u = t - CROUCH - HOP - LAND;
        x = H;
        for (let i = 0; i < stops.length - 1; i++) {
          const last = i === stops.length - 2;
          if (u < SLIDE) { x = stops[i] + (stops[i + 1] - stops[i]) * ease(u / SLIDE); behind = true; break; }
          u -= SLIDE;
          if (last) {
            // out from behind the n and a bounce into place
            if (u < HOME) { const v = u / HOME; x = H; yy = y - 0.08 * em * Math.sin(PI * v) * (1 - v); const s = Math.sin(PI * Math.min(1, v * 2.5)); sx = 1 + 0.3 * s * (1 - v); sy = 1 - 0.25 * s * (1 - v); }
            break;
          }
          if (u < SQUEEZE) {
            // in the gap: thin and tall to fit, a wriggle, the letters either side pinched in
            const v = u / SQUEEZE, fit = Math.min(1, Math.max(0.28, gaps[i].w / (2 * r))), squeeze = Math.sin(PI * v);
            const wr = 0.06 * Math.sin(v * PI * 6) * squeeze;
            x = stops[i + 1] + wr * r;
            sx = 1 - (1 - fit) * squeeze; sy = 1 + (1 / Math.max(fit, 0.4) - 1) * 0.55 * squeeze;
            pinch(i, -1, 0.06 * squeeze); pinch(i + 1, 1, 0.06 * squeeze);
            break;
          }
          u -= SQUEEZE;
        }
      }
      d.style.zIndex = behind ? "0" : "2";
      d.style.transformOrigin = `50% ${d.dataset.oy}px`;
      d.style.transform = `translate(${x - H}px, ${yy - y}px) scale(${sx}, ${sy})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); [...L, d].forEach((x) => { x.style.transform = ""; x.style.zIndex = ""; }); };
  }, [g]);

  return (
    <div ref={box} className="ev-word-box">
      <span className="ev-cover-word">
        {"even".split("").map((c, i) => <span key={i} ref={(x) => (ls.current[i] = x)} className="ev-l">{c}</span>)}
        <b ref={dot}>.</b><i ref={base} className="ev-base" />
      </span>
    </div>
  );
};

const EvenPage = ({ p }) => {
  const S = (h) => p.sections.filter((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const [solution] = S("Solution"), [problem] = S("Problem"), [exploration] = S("Exploration");
  const [sign, rail] = S("Design"), [palette, themes] = S("Visual design"), [eng] = S("Engineering");
  const [ios, both] = S("iOS"), [impact] = S("Impact"), [later] = S("What's next");
  return (
    <>
      <Opening
        p={p}
        cover={
          <div className="jd-cover ev-cover">
            <img src={evStreet} alt="A steep San Francisco street of bay windows" className="ev-cover-img" />
            <EvenWord />
          </div>
        }
        lead={`${p.tagline}.`}
        aside={<div className="ev-aside"><Clip mp4={p.cardDemo.mp4} poster={p.cardDemo.poster} className="w-full h-full object-cover" /></div>}
        facts={[
          ["What I did", "Design, data, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Live", <a key="site" href={p.site} target="_blank" rel="noopener noreferrer" className="m-link">{p.siteLabel}</a>],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary, ...solution.body]}
      />

      <Statement text={`${problem.heading}. One 15% hill or one missing curb ramp is enough to end the trip.`} />

      {/* the five sketches on a strip you drag, like a contact sheet */}
      <Section title={exploration.heading} body={exploration.body}>
        <div className="m-gap m-top ev-strip">
          <DragStrip label="Drag the sketches">
            {exploration.carousel.map((c, i) => (
              <figure key={c.src} className="ev-sketch">
                <img src={c.src} alt="" loading="lazy" draggable={false} className="m-img" />
                <figcaption className="m-cap"><span className="m-num">{String(i + 1).padStart(2, "0")}</span> {c.caption}</figcaption>
              </figure>
            ))}
          </DragStrip>
        </div>
      </Section>

      {/* the two modes, stepped across the grid */}
      <Section title={sign.heading} body={sign.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 9" caption={sign.media[0].caption}>
            <img src={sign.media[0].src} alt="Even planning a route in San Francisco" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="4 / span 9" caption={sign.media[1].caption}>
            <img src={sign.media[1].src} alt="Even's Reach mode, the ring as a dial" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      <Section title={rail.heading} body={rail.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={rail.web[0].caption}>
            <HandPhone hand="couch" mp4={rail.web[0].mp4} poster={rail.web[0].poster} alt="Even's map tools rail on a MacBook, on an armchair" />
          </Fig>
        </Grid>
        <Grid className="m-gap">
          <p className="m-cap m-side" style={at("1 / span 3")}>{rail.web[1].caption}</p>
          <Fig col="5 / span 8">
            <HandPhone hand="sofaLap" mp4={rail.web[1].mp4} poster={rail.web[1].poster} alt="Even's guided tour on a MacBook, on a sofa arm" />
          </Fig>
        </Grid>
      </Section>

      {/* the inks as line bullets, then the four palettes on one switcher */}
      <Section title={palette.heading} body={palette.body}>
        <Grid className="m-gap m-top">
          <ul className="ev-dots" style={at("1 / span 12")}>
            {palette.brand.colors.map((c) => (
              <li key={c.hex} data-fade>
                <i style={{ background: c.hex }} />
                <p className="m-h">{c.name}</p>
                <p className="m-grey">{c.hex}</p>
              </li>
            ))}
          </ul>
        </Grid>
      </Section>

      <Section title={themes.heading} body={themes.body}>
        <Grid className="m-gap m-top">
          <div style={at("2 / span 10")}><Themes items={themes.carousel} /></div>
        </Grid>
      </Section>

      <Section title={eng.heading} body={eng.body}>
        <Grid className="m-gap-sm">
          <ol className="m-steps bd-steps" style={at("4 / span 9")}>
            {eng.steps.map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      {/* iPhone: the two recordings tall on the hills they're for, then two screens smaller */}
      <Section title={ios.heading} body={ios.body}>
        <Grid className="m-gap m-top">
          {ios.flows.map((f, i) => (
            <Fig key={f.label} col={i ? "7 / span 6" : "1 / span 6"} caption={<><span className="m-ink">{f.label}.</span> {f.text}</>}>
              <PhonePanel bg={f.tone} frame={f.frame} mp4={f.mp4} poster={f.poster} h="h-[82%]" />
            </Fig>
          ))}
        </Grid>
        <Grid className="m-gap">
          {ios.phones.map((ph, i) => (
            <Fig key={ph.poster} col={i ? "8 / span 4" : "3 / span 4"} caption={ph.caption}>
              <PhonePanel bg={bgImg(i ? evBgMidnight : evBgCitrus)} ratio="4 / 5" frame={ph.frame} poster={ph.poster} />
            </Fig>
          ))}
        </Grid>
      </Section>

      <Section title={both.heading} body={both.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={both.image.caption}>
            <img src={evBuildLaptop} alt="The web app, the iOS simulator and prettymaps side by side on a MacBook" loading="lazy" className="m-img" />
          </Fig>
        </Grid>
      </Section>

      <Section title={impact.heading}>
        <Grid className="m-gap-sm">
          <div style={at("1 / span 12")}><Board stats={impact.stats} /></div>
        </Grid>
      </Section>

      <Section title={later.heading} body={later.list} />

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </>
  );
};

// ---------------------------------------------------------------- CellScope
// close to Apple's own tools: SF Pro and SF Mono, one blue, green and red only for charging and low. The
// cover is the thing itself: a battery's gas gauge read live, each value next to the raw word it came from.
const CS = { paper: "#F5F5F7", ink: "#1D1D1F", blue: "#0071E3", green: "#34C759", red: "#FF3B30" };
const hex16 = (n) => "0x" + ((Math.round(n) + 0x10000) & 0xffff).toString(16).toUpperCase().padStart(4, "0");

// a three-cell laptop pack, charging to full and running back down, at 60x
const useGauge = () => {
  const [s, setS] = useState({ soc: 0.46, amps: 2.6, temp: 31 });
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let charging = true;
    const id = setInterval(() => setS((p) => {
      let { soc, temp } = p;
      if (soc >= 0.995) charging = false;
      if (soc <= 0.22) charging = true;
      // constant current to 80%, then a taper; a wobbling load when it runs down
      const amps = charging ? (soc < 0.8 ? 2.6 : 2.6 * Math.max(0.12, (1 - soc) / 0.2)) : -(1.25 + 0.35 * Math.sin(Date.now() / 900) + 0.08 * Math.random());
      soc = Math.min(1, Math.max(0.2, soc + amps * 0.0016));
      temp += (29 + amps * amps * 0.9 - temp) * 0.08;
      return { soc, amps, temp };
    }), 700);
    return () => clearInterval(id);
  }, []);
  const volts = 3 * (3.35 + 0.82 * Math.pow(s.soc, 0.85)) + s.amps * 0.06;
  return [
    { label: "Voltage", cmd: "0x09", value: volts.toFixed(2), unit: "V", raw: hex16(volts * 1000) },
    { label: "Current", cmd: "0x0A", value: `${s.amps > 0 ? "+" : "−"}${Math.abs(s.amps).toFixed(2)}`, unit: "A", raw: hex16(s.amps * 1000) },
    { label: "Temperature", cmd: "0x08", value: s.temp.toFixed(1), unit: "°C", raw: hex16((s.temp + 273.15) * 10) },
    { label: "State of charge", cmd: "0x0D", value: String(Math.round(s.soc * 100)), unit: "%", raw: hex16(s.soc * 100), charging: s.amps > 0 },
  ];
};

const Gauge = () => {
  const rows = useGauge();
  return (
    <div className="cs-cover">
      <div className="cs-cover-bar">
        <span>CellScope · Laptop 01</span>
        <span className="cs-mono">addr 0x0B · read_word_data</span>
        <span className="cs-live"><i />{rows[3].charging ? "Charging" : "On battery"}</span>
      </div>
      <dl className="cs-rows">
        {rows.map((r) => (
          <div key={r.label} className="cs-row">
            <dt>{r.label}<span className="cs-mono">{r.cmd}</span></dt>
            <dd className="cs-val">{r.value}<small>{r.unit}</small></dd>
            {/* the raw word, keyed on its value so it flashes each time it changes */}
            <dd key={r.raw} className="cs-mono cs-raw">{r.raw}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

// code on a dark card, comments in grey
const Code = ({ src, title }) => (
  <figure data-fade className="cs-code">
    {title && <figcaption className="cs-mono">{title}</figcaption>}
    <pre className="cs-mono">
      {src.split("\n").map((ln, i) => {
        // a trailing or whole-line comment: "#" for Python, "//" for Swift
        const tail = ["  # ", "  // "].map((m) => ln.indexOf(m)).find((i) => i >= 0);
        const at_ = tail != null ? tail : /^\s*(#|\/\/)/.test(ln) ? 0 : -1;
        return <span key={i}>{at_ < 0 ? ln : <>{ln.slice(0, at_)}<em>{ln.slice(at_)}</em></>}{"\n"}</span>;
      })}
    </pre>
  </figure>
);

// a recording or still on a soft grey sheet, like a window in a product shot
const Sheet = ({ mp4, poster, src, alt = "" }) => (
  <div className="cs-sheet">{mp4 ? <Clip mp4={mp4} poster={poster} className="cs-shot" /> : <img src={src} alt={alt} loading="lazy" className="cs-shot" />}</div>
);

const CellScopePage = ({ p }) => {
  const S = (h) => p.sections.filter((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const [solution] = S("Solution"), [problem] = S("Problem"), [wire, model] = S("Engineering");
  const [memory] = S("Design decision"), [api] = S("API"), [visual] = S("Visual design"), [impact] = S("Impact"), [later] = S("What's next");
  return (
    <>
      <Opening
        p={p}
        cover={<Gauge />}
        lead={`${p.tagline}.`}
        aside={<HandPhone hand="csLap" mp4={p.cardDemo.mp4} poster={p.cardDemo.poster} alt="The CellScope dashboard on a MacBook, on a sofa arm" />}
        facts={[
          ["What I did", "Design, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Live", <a key="site" href={p.site} target="_blank" rel="noopener noreferrer" className="m-link">{p.siteLabel}</a>],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary, problem.body]}
      />

      <Section title={solution.heading} body={solution.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={solution.clips[0].caption}>
            <Sheet mp4={solution.clips[0].mp4} poster={solution.clips[0].poster} />
          </Fig>
        </Grid>
      </Section>

      <Statement text={`${problem.heading}. Nothing comes off the bus as a nice number.`} />

      {/* the decoder beside what it decodes */}
      <Section title={wire.heading} body={[wire.body, wire.steps[0].text]}>
        <Grid className="m-gap m-top cs-pair">
          <div style={at("1 / span 6")}><Code src={wire.steps[0].code} title="sbs.py · one decoder" /></div>
          <Fig col="7 / span 6" caption={wire.clips[0].caption}>
            <Sheet mp4={wire.clips[0].mp4} poster={wire.clips[0].poster} />
          </Fig>
        </Grid>
      </Section>

      <Section title={model.heading} body={model.body}>
        <Grid className="m-gap-sm">
          <ol className="m-steps ly-steps" style={at("4 / span 9")}>
            {model.steps.map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      <Section title={memory.heading} body={[memory.decision.why, memory.steps[0].text]}>
        <Choice d={memory.decision} />
        <Grid className="m-gap">
          <div style={at("3 / span 8")}><Code src={memory.steps[0].code} title="poll.py · stateless, throttled" /></div>
        </Grid>
      </Section>

      <Section title={api.heading} body={api.body}>
        <Grid className="m-gap-sm">
          <ul className="cs-ways" style={at("4 / span 9")}>
            <li><p className="cs-mono">REST</p><p className="m-grey">For the dashboard</p></li>
            <li><p className="cs-mono">JSON-RPC 2.0</p><p className="m-grey">For scripts and test rigs, with batch requests and the spec's error codes</p></li>
          </ul>
        </Grid>
      </Section>

      <Section title={visual.heading} body={visual.body}>
        <Grid className="m-gap m-top">
          <ul className="cs-swatches" style={at("4 / span 9")}>
            {visual.brand.colors.map((c) => (
              <li key={c.hex} data-fade>
                <i style={{ background: c.hex }} />
                <p className="m-h">{c.name}</p>
                <p className="m-grey cs-mono">{c.hex}</p>
              </li>
            ))}
          </ul>
        </Grid>
        <Grid className="m-gap">
          {visual.images.map((im, i) => (
            <Fig key={im.src} col={i ? "7 / span 6" : "1 / span 6"} caption={im.caption}>
              <PhonePanel bg={im.tone} ratio="1 / 1" frame={csIphone} poster={im.src} h="h-[86%]" />
            </Fig>
          ))}
        </Grid>
      </Section>

      {/* the numbers as the dashboard's own stat cards */}
      <Section title={impact.heading}>
        <Grid className="m-gap-sm">
          {impact.stats.map((st, i) => (
            <div key={st.label} data-fade className="cs-stat" style={at(`${1 + i * 4} / span 4`)}>
              <p className="cs-stat-label">{st.label}</p>
              <p className="cs-stat-val">{st.value}</p>
            </div>
          ))}
        </Grid>
      </Section>

      <Section title={later.heading} body={later.list} />

      <Section title="Tools" body={p.tools.map((t) => (t.note ? `${t.name} (${t.note})` : t.name)).join(", ")} />
    </>
  );
};

// ---------------------------------------------------------------- Lumon Interface
// a deep CRT blue, a phosphor white with a cyan glow, one colour per temper, Montserrat throughout
const LU = { blue: "#01223D", deep: "#00182D", phos: "#C8F4FC", glow: "#50C5E4" };
const TEMPERS = [
  { key: "woe", name: "Woe", hex: "#7DBA67" },
  { key: "frolic", name: "Frolic", hex: "#E2CF58" },
  { key: "dread", name: "Dread", hex: "#DA7BCB" },
  { key: "malice", name: "Malice", hex: "#3B56E2" },
];
// how each temper moves, by time in seconds and a per-digit seed: [x, y] in em
const MOVE = {
  woe: (t, s) => [0, 0.12 + 0.1 * Math.sin(t * 1.1 + s)],
  frolic: (t, s) => [0, -Math.abs(Math.sin(t * 3.2 + s)) * 0.28],
  dread: (t, s) => [0.05 * Math.sin(t * 41 + s * 7), 0.05 * Math.cos(t * 37 + s * 5)],
  malice: (t, s) => { const p = (t * 0.45 + s * 0.13) % 1; return p > 0.92 ? [0.14 * Math.sin(p * 90), 0.08] : [0, 0]; },
};
// a seeded random, so the field is the same on every load
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// a field of digits like the refining screen: a few clusters each move in their temper's way, and the
// digits swell where the pointer is
const NumberField = ({ cols = 22, rows = 9, clusters = 4, className = "" }) => {
  const root = useRef(null), cells = useRef([]);
  const grid = useMemo(() => {
    const centres = Array.from({ length: clusters }, (_, i) => ({ c: 2 + rnd(i + 1) * (cols - 4), r: 1 + rnd(i + 9) * (rows - 2), t: TEMPERS[i % 4].key }));
    return Array.from({ length: rows * cols }, (_, i) => {
      const c = i % cols, r = (i / cols) | 0;
      const hit = centres.find((q) => Math.hypot((q.c - c) * 0.8, q.r - r) < 1.6);
      return { d: Math.floor(rnd(i + 40) * 10), t: hit?.t, s: rnd(i + 80) * 6 };
    });
  }, [cols, rows, clusters]);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = root.current; let px = -1e4, py = -1e4, raf, on = false;
    const move = (e) => { const b = el.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; };
    const leave = () => { px = py = -1e4; };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) raf = requestAnimationFrame(tick); });
    const tick = (now) => {
      if (!on) return;
      const t = now / 1000;
      cells.current.forEach((n, i) => {
        if (!n) return;
        const g = grid[i]; let [x, y] = g.t ? MOVE[g.t](t, g.s) : [0, 0];
        const dx = n.offsetLeft + n.offsetWidth / 2 - px, dy = n.offsetTop + n.offsetHeight / 2 - py;
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / 130);
        n.style.transform = `translate(${x}em, ${y}em) scale(${1 + k * 1.1})`;
      });
      raf = requestAnimationFrame(tick);
    };
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [grid]);
  return (
    <div ref={root} className={`lu-field ${className}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} aria-hidden="true">
      {grid.map((g, i) => <span key={i} ref={(x) => (cells.current[i] = x)}>{g.d}</span>)}
    </div>
  );
};

// one temper on its own: a little cluster moving the way that temper moves, in its colour
const TemperCell = ({ t }) => {
  const ref = useRef(null);
  const digits = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ d: Math.floor(rnd(i * 3 + t.hex.length + t.key.length * 7) * 10), s: i * 0.7 })), [t]);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf;
    const tick = (now) => {
      [...(ref.current?.children || [])].forEach((n, i) => { const [x, y] = MOVE[t.key](now / 1000, digits[i].s); n.style.transform = `translate(${x}em, ${y}em)`; });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [t, digits]);
  return <div ref={ref} className="lu-temper-digits" aria-hidden="true">{digits.map((g, i) => <span key={i}>{g.d}</span>)}</div>;
};


// the rest of the floor as a little floor plan: three rooms off one corridor. Pick a room (or let it tour by
// itself) and a dot walks down the hall to it while the screen beside the map plays what's inside.
const ROOMS = [
  { key: "security", label: "Security office", x: 30, y: 26, w: 120, h: 78, door: [90, 150] },
  { key: "overtime", label: "Overtime", x: 140, y: 196, w: 120, h: 78, door: [200, 150] },
  { key: "waffle", label: "Perpetuity Wing", x: 250, y: 26, w: 120, h: 78, door: [310, 150] },
];
const centre = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const Floor = ({ clips, every = 11000 }) => {
  const [on, setOn] = useState(0), [held, setHeld] = useState(false), [seen, setSeen] = useState(false);
  const root = useRef(null), dot = useRef(null), from = useRef(0);
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (held || !seen || still) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % clips.length), every);
    return () => clearTimeout(t);
  }, [on, held, seen, still, clips.length, every]);
  // walk: out of the last room to its door, along the hall, in through the next door
  useEffect(() => {
    const a = ROOMS[from.current], b = ROOMS[on], pts = [centre(a), a.door, b.door, centre(b)];
    from.current = on;
    const place = ([x, y]) => dot.current && dot.current.setAttribute("transform", `translate(${x} ${y})`);
    if (still || a === b) return place(centre(b));
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = seg.reduce((x, y) => x + y, 0);
    const T = 380 + total * 4.2, t0 = performance.now(); let raf;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / T), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      let d = e * total, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
      const u = seg[i] ? d / seg[i] : 1;
      place([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, still]);
  const pick = (i) => { setOn(i); setHeld(true); };
  const c = clips[on];
  return (
    <div ref={root} className="lu-floor">
      <div className="lu-map" data-fade>
        <svg viewBox="0 0 400 300" role="group" aria-label="Floor plan: pick a room">
          <rect x="10" y="132" width="380" height="36" className="lu-hall" />
          <text x="20" y="154" className="lu-map-small">HALL</text>
          {ROOMS.map((r, i) => (
            <g key={r.key} className={`lu-room ${i === on ? "is-on" : ""}`} role="button" tabIndex={0} aria-pressed={i === on}
              aria-label={r.label} onClick={() => pick(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(i))}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} />
              <line x1={r.door[0]} y1={r.y < 132 ? r.y + r.h : r.y} x2={r.door[0]} y2={r.y < 132 ? 132 : 168} className="lu-door" />
              <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 4} textAnchor="middle">{r.label}</text>
              <text x={r.x + 8} y={r.y + 14} className="lu-map-small">{String(i + 1).padStart(2, "0")}</text>
            </g>
          ))}
          <g ref={dot} transform={`translate(${centre(ROOMS[0]).join(" ")})`}><circle r="9" className="lu-dot-glow" /><circle r="4.5" className="lu-dot" /></g>
        </svg>
        <p className="lu-map-hint">{held ? "Pick another room." : "Pick a room, or wait for the tour."}</p>
      </div>
      <figure className="lu-floor-screen" data-fade>
        <Crt key={c.mp4} mp4={c.mp4} poster={c.poster} />
        <figcaption className="m-cap"><span className="lu-floor-title">{c.title}</span> {c.caption}</figcaption>
      </figure>
    </div>
  );
};

// a recording on the terminal's blue, under scanlines
const Crt = ({ mp4, poster }) => (
  <div className="lu-crt"><Clip mp4={mp4} poster={poster} className="w-full h-auto block" /></div>
);

const LumonPage = ({ p }) => {
  useAppFonts("lumon", "family=Montserrat:wght@300;400;500;600");
  // a phone gets a narrower field with bigger digits
  const [narrow] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  const S = (h) => p.sections.filter((s) => s.nav === h || s.eyebrow === h);
  const [play] = S("Solution"), [show] = S("Research"), [hall] = S("Down the hall"), [eng] = S("Engineering"), [visual] = S("Visual design"), [later] = S("What's next");
  const [refining, complete, mde] = play.clips;
  return (
    <div className="lu-page">
      <Opening
        p={p}
        cover={
          <div className="lu-cover">
            {narrow ? <NumberField cols={11} rows={12} clusters={4} /> : <NumberField cols={26} rows={10} clusters={5} />}
            <p className="lu-cover-word">{p.tagline}.</p>
          </div>
        }
        lead="A playable refinement terminal, in the browser."
        aside={<Panel bg={`radial-gradient(120% 90% at 50% 30%, #F3F6F6 0%, #DCE3E4 70%, #C9D3D5 100%)`} ratio="5 / 4"><img src={p.terminal} alt="The terminal booting up on its desk" className="lu-terminal" /></Panel>}
        facts={[
          ["What I did", "Design, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Live", <a key="site" href={p.site} target="_blank" rel="noopener noreferrer" className="m-link">{p.siteLabel}</a>],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary]}
      />

      <Section title={play.heading} body={play.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={refining.caption}><Crt mp4={refining.mp4} poster={refining.poster} /></Fig>
        </Grid>
        <Grid className="m-gap">
          <Fig col="1 / span 6" caption={complete.caption}><Crt mp4={complete.mp4} poster={complete.poster} /></Fig>
          <Fig col="7 / span 6" caption={mde.caption}><Crt mp4={mde.mp4} poster={mde.poster} /></Fig>
        </Grid>
      </Section>

      <Statement text="Mostly empty blue, one glowing cyan, and numbers that feel alive." />

      <Section title={show.heading} body={show.body}>
        <Grid className="m-gap m-top">
          {show.clips.map((c, i) => (
            <Fig key={c.mp4} col={i ? "7 / span 6" : "1 / span 6"} caption={c.caption}>
              <Clip mp4={c.mp4} poster={c.poster} className="w-full h-auto block" />
            </Fig>
          ))}
        </Grid>
      </Section>

      {/* the four tempers, each one moving its own way */}
      <Section title={eng.heading} body={[eng.body, eng.steps[0].text]}>
        <Grid className="m-gap m-top">
          <ul className="lu-tempers" style={at("1 / span 12")}>
            {TEMPERS.map((t) => (
              <li key={t.key} data-fade style={{ "--t": t.hex }}>
                <TemperCell t={t} />
                <p className="m-h">{t.name}</p>
                <p className="m-grey">{{ woe: "Sinks", frolic: "Bounces", dread: "Trembles", malice: "Sits still, then jerks" }[t.key]}</p>
              </li>
            ))}
          </ul>
        </Grid>
        <Grid className="m-gap-sm">
          <ol className="m-steps bd-steps" style={at("4 / span 9")}>
            {eng.steps.slice(1).map((st, i) => (
              <li key={st.label}>
                <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
                <p className="m-h">{st.label}</p>
                <p className="m-grey">{st.text}</p>
              </li>
            ))}
          </ol>
        </Grid>
      </Section>

      <Section title={hall.heading} body={hall.body}>
        <Grid className="m-gap m-top">
          <div style={at("1 / span 12")}><Floor clips={hall.clips} /></div>
        </Grid>
      </Section>

      <Section title={visual.heading} body={visual.body}>
        <Grid className="m-gap m-top">
          <div className="lu-type" data-fade style={at("1 / span 12")}>
            <p className="lu-type-big">Aa 0123456789</p>
            <p className="lu-type-meta">Montserrat · Light, Regular, Medium, Semibold</p>
            <NumberField cols={30} rows={3} clusters={3} className="lu-type-field" />
          </div>
        </Grid>
        <Grid className="m-gap">
          <ul className="lu-swatches" style={at("1 / span 12")}>
            {visual.brand.colors.map((c) => (
              <li key={c.hex} data-fade>
                <i style={{ background: c.hex, "--g": c.hex }} />
                <p className="m-h">{c.name}</p>
                <p className="m-grey">{c.hex}</p>
              </li>
            ))}
          </ul>
        </Grid>
      </Section>

      <Section title={later.heading} body={later.list} />

      <Section title="Tools" body={p.tools.map((t) => t.name).join(", ")} />
    </div>
  );
};
// ---------------------------------------------------------------- Zoomies
// the game's own world: one flat sky, a black road, three clouds, everything drawn on a pixel grid
// and scaled up crisp (image-rendering: pixelated, like .nearest filtering in SpriteKit)
const ZM = { sky: "#87CFFA" };

// the cover: the game running by itself. Clouds drift at their own speeds, a log rolls in, the dog clears it
const ZmScene = ({ run, clouds, log }) => (
  <div className="zm-scene" role="img" aria-label="The Zoomies dog running under drifting pixel clouds and jumping a log">
    {clouds.map((c, i) => <img key={c.label} src={c.src} alt="" className={`zm-px zm-cloud zm-cloud-${i + 1}`} />)}
    <div className="zm-road" />
    <div className="zm-jump"><div className="zm-dog sprite-run" style={{ backgroundImage: `url(${run})`, "--frames": 8 }} /></div>
    <img src={log} alt="" className="zm-px zm-log" />
  </div>
);

// one sprite strip, playing at the game's own timing (hold: ms to sit on the last frame before looping)
const ZmSprite = ({ s, ratio = "1 / 1", col }) => {
  const play = s.frames * s.ms, total = play + (s.hold || 0);
  const id = `zm-${s.name.toLowerCase()}`;
  return (
    <figure data-fade className="m-fig" style={at(col)}>
      {s.hold > 0 && (
        <style>{`@keyframes ${id} { 0% { background-position-x: 0%; animation-timing-function: steps(${s.frames}, jump-none); } ${((play / total) * 100).toFixed(2)}% { background-position-x: 100%; } 100% { background-position-x: 100%; } }`}</style>
      )}
      <div className={`m-panel ${ratio === "wide" ? "zm-wide" : ""}`} style={{ background: ZM.sky, aspectRatio: ratio === "wide" ? "2 / 1" : ratio }}>
        <div role="img" aria-label={`${s.name} animation`} className="zm-sprite"
          style={{ backgroundImage: `url(${s.src})`, backgroundSize: `${s.frames * 100}% 100%`, animation: s.hold ? `${id} ${total}ms linear infinite` : `sprite-play ${play}ms steps(${s.frames}, jump-none) infinite` }} />
      </div>
      <figcaption className="m-cap"><span className="m-ink">{s.name}.</span> {s.frames} frames at {s.ms}ms. {s.note}</figcaption>
    </figure>
  );
};

// pixel pieces on the sky, each at the same integer-ish scale (k: the game's own extra scale, for the clouds)
const ZmShelf = ({ items, k = [], className = "" }) => (
  <ul className={`zm-shelf ${className}`} style={{ "--n": items.length }}>
    {items.map((a, i) => (
      <li key={a.label} data-fade>
        <div className="zm-tile"><img src={a.src} alt={a.label} className="zm-px zm-piece" style={{ "--k": k[i] || 1 }} /></div>
        <p className="m-h">{a.label}</p>
        <p className="m-grey">{a.note}</p>
      </li>
    ))}
  </ul>
);

const ZoomiesPage = ({ p }) => {
  const S = (h) => p.sections.filter((s) => s.nav === h || s.heading === h || s.eyebrow === h);
  const [solution] = S("Solution"), [why] = S("Why I made it"), [sprites] = S("Process");
  const [sky, things, colours] = S("Visual design"), [decision] = S("Design decision");
  const by = (n) => sprites.sprites.find((s) => s.name === n);
  const [splash, start, menu] = solution.flows;
  const d = p.landscapeDemo;
  return (
    <>
      <Opening
        p={p}
        cover={<ZmScene run={by("Run").src} clouds={sky.assets} log={things.assets[0].src} />}
        lead={`${solution.heading}.`}
        aside={<Panel bg={ZM.sky} ratio="4 / 3"><Device kind="landscape" frame={d.frame} mp4={d.mp4} poster={d.poster} className="w-[86%] drop-shadow-[0_24px_30px_rgba(20,60,90,0.3)]" /></Panel>}
        facts={[
          ["What I did", "Art, design, engineering"],
          ["Platform", p.platform],
          ["Built with", p.stack.join(", ")],
          ["Code", <a key="gh" href={p.github} target="_blank" rel="noopener noreferrer" className="m-link">GitHub</a>],
        ]}
        intro={[p.summary, why.body]}
      />

      {/* the three screens you see before and around a run */}
      <Section title={solution.heading} body={solution.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={<><span className="m-ink">{splash.label}.</span> {splash.text}</>}>
            <Panel bg={splash.tone} ratio="21 / 9"><Device kind="landscape" frame={splash.frame} mp4={splash.mp4} poster={splash.poster} className="w-[58%] drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" /></Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap">
          {[start, menu].map((f, i) => (
            <Fig key={f.label} col={i ? "7 / span 6" : "1 / span 6"} caption={<><span className="m-ink">{f.label}.</span> {f.text}</>}>
              <Panel bg={f.tone} ratio="4 / 3"><Device kind="landscape" frame={f.frame} mp4={f.mp4} poster={f.poster} className="w-[84%] drop-shadow-[0_24px_30px_rgba(0,0,0,0.25)]" /></Panel>
            </Fig>
          ))}
        </Grid>
      </Section>

      <Statement text={`${why.heading}. Every frame drawn by hand, every one played at the game's own speed.`} />

      {/* drawing them in Pixilart, then every strip playing */}
      <Section title={sprites.heading} body={sprites.body}>
        <Grid className="m-gap m-top">
          <Fig col="1 / span 12" caption={sprites.mac.caption}>
            <Panel bg={sprites.mac.tone} ratio="16 / 9"><Device kind="laptop" frame={sprites.mac.frame} mp4={sprites.mac.mp4} poster={sprites.mac.poster} className="w-[72%] drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]" /></Panel>
          </Fig>
        </Grid>
        <Grid className="m-gap zm-sprites">
          <ZmSprite s={by("Run")} col="1 / span 6" ratio="wide" />
          <ZmSprite s={by("Jump")} col="7 / span 3" />
          <ZmSprite s={by("Idle")} col="10 / span 3" />
        </Grid>
        <Grid className="m-gap-sm zm-sprites">
          {["Bark", "Hurt", "Die", "Sit"].map((n, i) => <ZmSprite key={n} s={by(n)} col={`${1 + i * 3} / span 3`} />)}
        </Grid>
      </Section>

      {/* the world: the clouds, the things on the road, then the colours */}
      <Section title={sky.heading} body={sky.body}>
        <Grid className="m-gap m-top">
          <div style={at("1 / span 12")}><ZmShelf items={sky.assets} k={[1.8, 2.3, 2.8]} className="is-sky" /></div>
        </Grid>
      </Section>

      <Section title={things.heading} body={things.body}>
        <Grid className="m-gap m-top">
          <div style={at("1 / span 12")}><ZmShelf items={things.assets} /></div>
        </Grid>
      </Section>

      <Section title={colours.heading} body={colours.body}>
        <Grid className="m-gap m-top">
          <ul className="zm-swatches" style={at("1 / span 12")}>
            {colours.brand.colors.map((c) => (
              <li key={c.hex} data-fade>
                <i style={{ background: c.hex }} />
                <p className="m-h">{c.name}</p>
                <p className="m-grey cs-mono">{c.hex}</p>
              </li>
            ))}
          </ul>
        </Grid>
      </Section>

      {/* the physics call: the options, then each piece of it beside the Swift that does it */}
      <Section title="Design decision" body={decision.decision.why}>
        <Choice d={decision.decision} />
        {decision.steps.map((st, i) => (
          <Grid key={st.label} className={`${i ? "m-gap-sm" : "m-gap"} zm-step`}>
            <div style={at("1 / span 3")}>
              <p className="m-num">{String(i + 1).padStart(2, "0")}</p>
              <p className="m-h">{st.label}</p>
              <p className="m-grey">{st.text}</p>
            </div>
            <div style={at("4 / span 9")}><Code src={st.code} title="GameScene.swift" /></div>
          </Grid>
        ))}
      </Section>

      <Section title="Tools" body={p.tools.map((t) => t.name).join(", ")} />
    </>
  );
};

const PAGES = { lumon: LumonPage, utter: UtterPage, joydrop: JoydropPage, layer: LayerPage, bound: BoundPage, even: EvenPage, cellscope: CellScopePage, zoomies: ZoomiesPage };

export default function CaseMother({ slug }) {
  const root = useRef(null);
  usePageMotion(root);
  const p = findProject(slug);
  const Page = PAGES[slug];
  if (!p || !Page) return null;
  return (
    <main ref={root} className="case-mother">
      <Page p={p} />
      <Next current={p.slug} />
      {/* the footer runs the full width on the same 20px gutter as the grid */}
      <div className="m-foot"><Footer tight /></div>
    </main>
  );
}
