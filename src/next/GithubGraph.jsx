// My GitHub contribution graph, redrawn in the site's own inks: paper grey for quiet days up to
// near-black for the busiest, instead of GitHub's greens. The data is saved at build time by
// scripts/github-graph.mjs, so the page never waits on GitHub. Hovering a day swaps the caption
// for that day's count, so there's no tooltip to chase.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import data from "./data/github.json";

const INKS = [0, 1, 2, 3, 4].map((l) => `var(--gh-${l})`); // GitHub's levels 0 to 4, quiet to busy, set per theme in next.css
const CELL = 10, GAP = 3, STEP = CELL + GAP, TOP = 16; // TOP leaves room for the month names
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// the days in weeks (columns), Sunday at the top, like GitHub lays them out
const weeks = [];
data.days.forEach((d, i) => {
  const day = new Date(`${d[0]}T00:00:00`);
  if (i === 0 || day.getDay() === 0) weeks.push([]);
  weeks[weeks.length - 1].push({ date: d[0], level: d[1], count: d[2], row: day.getDay() });
});
// a month's name over the first week it starts in; the partial first week gives way to the next month
const starts = [];
weeks.forEach((w, c) => {
  const m = Number(w.at(-1).date.slice(5, 7)) - 1;
  if (!starts.length || starts.at(-1).m !== m) starts.push({ c, m });
});
const labels = starts.filter((l, i) => !(starts[i + 1] && starts[i + 1].c - l.c < 3) && l.c <= weeks.length - 3);

const W = weeks.length * STEP - GAP, H = TOP + 7 * STEP - GAP;
const nice = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const caption = (d) => (d ? `${d.count ? `${d.count} contribution${d.count === 1 ? "" : "s"}` : "No contributions"} on ${nice(d.date)}` : `${data.total.toLocaleString()} contributions in the last year`);

export default function GithubGraph() {
  const [day, setDay] = useState(null);
  const scroller = useRef(null);
  // on a phone the graph keeps a readable size and scrolls sideways, starting at the latest weeks
  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth; }, []);
  // it sits at the bottom of the page, so the columns ink in when it scrolls into view
  const fig = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(fig.current);
    return () => io.disconnect();
  }, []);
  return (
    <figure ref={fig} className={`gh${seen ? " is-in" : ""}`}>
      <div ref={scroller} className="gh-scroll" data-lenis-prevent>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[640px] sm:min-w-0 h-auto block" role="img" aria-label={`GitHub contributions: ${caption()}`} onMouseLeave={() => setDay(null)}>
        {labels.map(({ c, m }) => <text key={c} x={c * STEP} y={10} className="gh-month">{MONTHS[m]}</text>)}
        {weeks.map((w, c) => (
          <g key={c} className="gh-col" style={{ "--c": c }}>
            {w.map((d) => (
              <rect key={d.date} x={c * STEP} y={TOP + d.row * STEP} width={CELL} height={CELL} rx={2} fill={INKS[d.level]}
                className={day?.date === d.date ? "is-on" : undefined} onMouseEnter={() => setDay(d)} />
            ))}
          </g>
        ))}
      </svg>
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-4 text-[0.8rem] text-[var(--muted)]">
        <span aria-live="polite" className="tabular-nums">{caption(day)}</span>
        <span className="flex items-center gap-3">
          <span className="hidden sm:flex items-center gap-1.5" aria-hidden>
            Less {INKS.map((c) => <i key={c} className="gh-key" style={{ background: c }} />)} More
          </span>
          <a href={`https://github.com/${data.user}`} target="_blank" rel="noopener noreferrer" className="text-[var(--fg)] hover:opacity-60 transition-opacity">@{data.user}</a>
        </span>
      </figcaption>
    </figure>
  );
}
