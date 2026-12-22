// Utter's design ideas, drawn as hairline diagrams: one ink, one stroke weight, numbered callouts.
// The Watch is the Ultra outline from the paper sketches (v1 to v3), redrawn as vectors so it stays crisp.
// Each drawing traces itself in when it scrolls into view (paths use pathLength="1"; see .ut-sk in next.css).
import { useEffect, useRef } from "react";
import { DragStrip } from "../shared";

const INK = "#16161a";
const K = { todo: "#4E9C8F", reminder: "#E58A6B", idea: "#8A6FE0", note: "#5C86B8" };
const TX = 1010; // where callout labels start

// a stroke that draws itself; t = delay in seconds
const P = ({ t = 0, className = "", style, plain, ...rest }) => (
  <path pathLength={plain ? undefined : 1} className={`d ${className}`} {...rest} style={{ "--d": `${t}s`, ...style }} />
);
const C = ({ t = 0, className = "", style, plain, ...rest }) => (
  <circle pathLength={plain ? undefined : 1} className={`d ${className}`} {...rest} style={{ "--d": `${t}s`, ...style }} />
);
const R = ({ t = 0, className = "", style, ...rest }) => (
  <rect pathLength="1" className={`d ${className}`} {...rest} style={{ "--d": `${t}s`, ...style }} />
);
// text and fills fade in
const T = ({ t = 0, className = "", children, style, ...rest }) => (
  <text className={`f ${className}`} {...rest} style={{ "--d": `${t}s`, ...style }}>{children}</text>
);
const Dot = ({ x, y, r = 4.5, t = 0, fill = INK }) => (
  <circle cx={x} cy={y} r={r} fill={fill} className="f" style={{ "--d": `${t}s` }} />
);

// the Apple Watch Ultra, 300 x 340 at s = 1; children draw on its screen in the same local units (centre 150, 170)
function Watch({ x, y, s = 1, t = 0, children }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={{ "--s": s }}>
      <path pathLength="1" className="d" style={{ "--d": `${t}s` }} d="M296 64 H303 a9 9 0 0 1 9 9 V267 a9 9 0 0 1 -9 9 H296" />
      <R t={t + 0.1} x="311" y="90" width="15" height="74" rx="6.5" />
      <R t={t + 0.15} x="311" y="190" width="8" height="66" rx="3" />
      <R t={t} x="0" y="0" width="300" height="340" rx="98" />
      <R t={t + 0.2} className="thin" x="10" y="10" width="280" height="320" rx="88" />
      <R t={t + 0.3} className="thin" x="19" y="19" width="262" height="302" rx="79" />
      {children}
    </g>
  );
}

// an iPhone outline, 340 x 700 at s = 1
function Phone({ x, y, s = 1, t = 0, children }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={{ "--s": s }}>
      <P t={t + 0.1} d="M-3 150 V210 M-3 235 V300 M343 190 V290" />
      <R t={t} x="0" y="0" width="340" height="700" rx="54" />
      <R t={t + 0.2} className="thin" x="11" y="11" width="318" height="678" rx="44" />
      <R t={t + 0.3} x="125" y="26" width="90" height="26" rx="13" />
      {children}
    </g>
  );
}

// the orb: a circle with a few drifting contour lines inside it, like the gradient's isobars
function Orb({ cx, cy, r, t = 0, tint, lean = 0 }) {
  const k = r / 70;
  const iso = [
    `M${cx - 52 * k} ${cy - 10 * k} C${cx - 30 * k} ${cy - 46 * k}, ${cx + 14 * k} ${cy - 40 * k}, ${cx + 46 * k} ${cy - 24 * k}`,
    `M${cx - 58 * k} ${cy + 22 * k} C${cx - 20 * k} ${cy + (4 + lean) * k}, ${cx + 20 * k} ${cy + (40 + lean) * k}, ${cx + 56 * k} ${cy + 14 * k}`,
    `M${cx - 30 * k} ${cy + 56 * k} C${cx - 4 * k} ${cy + 40 * k}, ${cx + 24 * k} ${cy + (62 + lean) * k}, ${cx + 40 * k} ${cy + 50 * k}`,
  ];
  return (
    <g>
      <C t={t} cx={cx} cy={cy} r={r} />
      {iso.map((p, i) => (
        <P key={i} t={t + 0.25 + i * 0.12} className="faint" d={p} style={{ ...(tint && i ? { stroke: tint, opacity: 0.9 } : null) }} />
      ))}
    </g>
  );
}

// the white centre button; glyph: "mic" | "bars" | "check"
function Centre({ cx, cy, r = 22, glyph = "mic", t = 0, pressed }) {
  const g = {
    mic: <P t={t + 0.3} d={`M${cx} ${cy - 9} v9 M${cx - 4} ${cy - 9} a4 4 0 0 1 8 0 v9 a4 4 0 0 1 -8 0 z M${cx - 8} ${cy + 1} a8 8 0 0 0 16 0 M${cx} ${cy + 9} v4`} />,
    bars: <P t={t + 0.3} d={[-10, -5, 0, 5, 10].map((o, i) => `M${cx + o} ${cy - [4, 9, 12, 7, 3][i]} V${cy + [4, 9, 12, 7, 3][i]}`).join(" ")} />,
    check: <P t={t + 0.3} d={`M${cx - 8} ${cy + 1} l5 5 l11 -12`} />,
  }[glyph];
  return (
    <g>
      <C t={t} cx={cx} cy={cy} r={r} />
      {pressed && <C t={t + 0.15} className="thin" cx={cx} cy={cy} r={r - 5} />}
      {g}
    </g>
  );
}

// a numbered callout: leader from the anchor (ax, ay) to a label at y = ty
function Callout({ n, ax, ay, ty, label, text = [], t = 0, x = TX }) {
  return (
    <g>
      <Dot x={ax} y={ay} t={t} />
      <P t={t} className="lead" d={`M${ax} ${ay} L${x - 60} ${ty} H${x - 22}`} />
      <C t={t + 0.2} className="thin" cx={x} cy={ty} r="15" />
      <T t={t + 0.3} x={x} y={ty + 6} className="sk-n" textAnchor="middle">{n}</T>
      <T t={t + 0.3} x={x + 32} y={ty + 8} className="sk-h">{label}</T>
      {text.map((t, i) => (
        <T key={i} t={t + 0.4} x={x + 32} y={ty + 42 + i * 28} className="sk-p">{t}</T>
      ))}
    </g>
  );
}

function Head({ n, title, sub }) {
  return (
    <g>
      <T x="72" y="104" className="sk-num">{n}</T>
      <T x="118" y="104" className="sk-title">{title}</T>
      <T x="72" y="146" className="sk-sub">{sub}</T>
      <T x="1528" y="934" className="sk-mark" textAnchor="end">utter</T>
      <circle cx="1536" cy="930" r="5" fill={K.idea} className="f" />
    </g>
  );
}

// the paper: a faint 40px grid
function Paper() {
  const v = [], h = [];
  for (let i = 40; i < 1600; i += 40) v.push(`M${i} 0V1000`);
  for (let i = 40; i < 1000; i += 40) h.push(`M0 ${i}H1600`);
  return (
    <g>
      <rect width="1600" height="1000" fill="#fbfaf7" />
      <path d={v.join("") + h.join("")} stroke="#efece5" strokeWidth="1" fill="none" />
    </g>
  );
}

// a cubic's point at t, for placing marks along the hand-off arc
const bez = (p, t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]);
};

/* ---- 01 the orb is the button ---- */
function S1() {
  const X = 230, Y = 210, S = 1.85, g = (lx, ly) => [X + lx * S, Y + ly * S];
  const [o1x, o1y] = g(205, 112), [o2x, o2y] = g(172, 160), [o3x, o3y] = g(178, 268);
  return (
    <>
      <Head n="01" title="The orb is the button" sub="One round thing on a black screen: the logo, the button and the loading state at once." />
      <Watch x={X} y={Y} s={S}>
        <C t={0.5} plain className="dash" cx="150" cy="160" r="92" />
        <P t={0.9} d="M211.5 98 L220.5 100.9 L219.2 91.6" />
        <Orb cx={150} cy={160} r={76} t={0.4} />
        <Centre cx={150} cy={160} r={24} t={0.7} />
        <T t={0.9} x="150" y="276" className="sk-in" textAnchor="middle">say it.</T>
      </Watch>
      <Callout n="1" ax={o1x} ay={o1y} ty={300} t={1.1} label="It drifts" text={["The colours move slowly at rest,", "so the watch looks awake."]} />
      <Callout n="2" ax={o2x} ay={o2y} ty={545} t={1.3} label="One thing to tap" text={["A white centre, sized for a thumb."]} />
      <Callout n="3" ax={o3x} ay={o3y} ty={760} t={1.5} label="Two words of help" text={["Grey, lowercase, then out of the way."]} />
    </>
  );
}

/* ---- 02 hold, talk, let go ---- */
function S2() {
  const xs = [150, 640, 1130], Y = 220, S = 1.05;
  const steps = [
    { h: "Hold the centre", p: ["The orb wakes and listens."] },
    { h: "Talk", p: ["It swells with your voice;", "the mic turns into bars."] },
    { h: "Let go", p: ["Sent to the phone.", "No send button."] },
  ];
  const cxs = xs.map((x) => x + 150 * S);
  return (
    <>
      <Head n="02" title="Hold, talk, let go" sub="Recording is one gesture, so it works without looking: press, speak, release." />
      <Watch x={xs[0]} y={Y} s={S}>
        <Orb cx={150} cy={160} r={70} t={0.4} />
        <Centre cx={150} cy={160} r={22} t={0.6} pressed />
        <C t={0.8} plain className="dash" cx="150" cy="160" r="34" />
        <T t={0.8} x="150" y="276" className="sk-in" textAnchor="middle">listening</T>
      </Watch>
      <Watch x={xs[1]} y={Y} s={S} t={0.3}>
        <T t={0.8} x="150" y="70" className="sk-in strong" textAnchor="middle">0:03</T>
        <C t={0.7} plain className="dash" cx="150" cy="168" r="66" />
        <Orb cx={150} cy={168} r={84} t={0.6} />
        <Centre cx={150} cy={168} r={22} t={0.8} glyph="bars" />
        <P t={1} className="thin" d="M246 168 h14 m-5 -5 l5 5 l-5 5 M54 168 h-14 m5 -5 l-5 5 l5 5" />
      </Watch>
      <Watch x={xs[2]} y={Y} s={S} t={0.6}>
        <Orb cx={150} cy={160} r={70} t={0.9} />
        <Centre cx={150} cy={160} r={22} t={1.1} glyph="check" />
        <T t={1.2} x="150" y="276" className="sk-in" textAnchor="middle">sent</T>
      </Watch>
      {/* the timeline: press, the voice, release */}
      <P t={1.2} className="thin" d={`M${cxs[0]} 660 H${cxs[2]}`} />
      <Dot x={cxs[0]} y={660} r={7} t={1.3} />
      <P t={1.4} d={Array.from({ length: 33 }, (_, i) => {
        const x = cxs[0] + 70 + i * ((cxs[2] - cxs[0] - 140) / 32);
        const a = 6 + Math.abs(Math.sin(i * 1.7) * 18 + Math.sin(i * 0.6) * 10);
        return `M${x.toFixed(1)} ${660 - a} V${660 + a}`;
      }).join(" ")} />
      <C t={1.6} cx={cxs[2]} cy={660} r={8} />
      {steps.map((st, i) => (
        <g key={st.h}>
          <T t={1.5 + i * 0.15} x={cxs[i]} y="748" textAnchor="middle" className="sk-n">{`0${i + 1}`}</T>
          <T t={1.5 + i * 0.15} x={cxs[i]} y="786" textAnchor="middle" className="sk-h">{st.h}</T>
          {st.p.map((t, j) => <T key={t} t={1.6 + i * 0.15} x={cxs[i]} y={820 + j * 28} textAnchor="middle" className="sk-p">{t}</T>)}
        </g>
      ))}
    </>
  );
}

/* ---- 03 the orb guesses ---- */
function S3() {
  const X = 200, Y = 230, S = 1.7, g = (lx, ly) => [X + lx * S, Y + ly * S];
  const kinds = [
    { k: "todo", cue: "buy, fix, finish, send" },
    { k: "reminder", cue: "remind me, at six, tomorrow" },
    { k: "idea", cue: "what if, maybe, could" },
    { k: "note", cue: "everything else" },
  ];
  const ky = (i) => 330 + i * 130;
  const [ox, oy] = g(220, 175);
  return (
    <>
      <Head n="03" title="The orb guesses" sub="While you talk, it leans toward the colour of the kind it hears. Sorting starts before you let go." />
      <Watch x={X} y={Y} s={S}>
        <T t={0.6} x="150" y="66" className="sk-in strong" textAnchor="middle">0:03</T>
        <Orb cx={150} cy={152} r={74} t={0.4} tint={K.reminder} lean={14} />
        <Centre cx={150} cy={152} r={20} t={0.7} glyph="bars" />
        <T t={0.9} x="150" y="264" className="sk-in ink" textAnchor="middle">remind me to call mum</T>
        <P t={1.1} d="M84 271 H138" style={{ stroke: K.reminder }} className="d" />
      </Watch>
      {/* the guess: from the orb to the kind it hears */}
      <P t={1.3} plain className="dash-lead" d={`M${ox} ${oy} C${ox + 230} ${oy + 2}, ${TX - 110} ${ky(1)}, ${TX - 40} ${ky(1)}`} />
      <P t={1.6} d={`M${TX - 52} ${ky(1) - 7} l12 7 l-12 7`} />
      {kinds.map((c, i) => (
        <g key={c.k}>
          <C t={1 + i * 0.12} cx={TX} cy={ky(i)} r="17" style={{ stroke: K[c.k] }} />
          {i === 1 && <C t={1.7} cx={TX} cy={ky(i)} r="25" style={{ stroke: K[c.k] }} className="thin" />}
          <T t={1.1 + i * 0.12} x={TX + 46} y={ky(i) + 8} className={`sk-h${i === 1 ? "" : " soft"}`}>{c.k}</T>
          <T t={1.2 + i * 0.12} x={TX + 46} y={ky(i) + 42} className="sk-p">{`“${c.cue}”`}</T>
        </g>
      ))}
    </>
  );
}

/* ---- 04 keep it? ---- */
function S4() {
  const X = 230, Y = 210, S = 1.85, g = (lx, ly) => [X + lx * S, Y + ly * S];
  const [a1x, a1y] = g(232, 112), [a3x, a3y] = g(244, 232), [a4x, a4y] = g(252, 150);
  return (
    <>
      <Head n="04" title="Keep it?" sub="One glance to catch a bad take before it sends. The likely answer is the brightest thing on screen." />
      <Watch x={X} y={Y} s={S}>
        <T t={0.5} x="150" y="70" className="sk-in" textAnchor="middle">0:04</T>
        <T t={0.6} x="150" y="118" className="sk-in ink big" textAnchor="middle">call mum at six</T>
        <circle cx="96" cy="150" r="4" fill={K.reminder} className="f" style={{ "--d": "0.7s" }} />
        <T t={0.7} x="106" y="155" className="sk-in">reminder · today 18:00</T>
        <C t={0.8} cx="82" cy="232" r="26" />
        <P t={1} d="M90 224 a11 11 0 1 0 3 10 M91 216 v9 h-9" />
        <C t={0.9} cx="150" cy="232" r="26" />
        <P t={1.1} d="M142 224 l16 16 M158 224 l-16 16" />
        <C t={1} cx="218" cy="232" r="26" />
        <C t={1.1} className="thin" cx="218" cy="232" r="21" />
        <P t={1.2} d="M218 242 V222 m-8 8 l8 -8 l8 8" />
      </Watch>
      <Callout n="1" ax={a1x} ay={a1y} ty={320} t={1.3} label="Read it back" text={["One line of what it heard,", "to catch a bad take."]} />
      <Callout n="2" ax={a4x} ay={a4y} ty={545} t={1.45} label="Already filed" text={["The kind and the time come", "from the words, not a menu."]} />
      <Callout n="3" ax={a3x} ay={a3y} ty={790} t={1.6} label="Send is the white one" text={["Redo and toss stay dark and equal,", "so the likely answer stands out."]} />
    </>
  );
}

/* ---- 05 wrist to inbox ---- */
function S5() {
  const arc = [[500, 520], [650, 300], [880, 290], [1058, 370]];
  const cards = [
    { k: "reminder", w: 170, isNew: true },
    { k: "todo", w: 200 },
    { k: "idea", w: 140 },
    { k: "note", w: 185 },
  ];
  const stops = [
    { t: 0.14, h: "Sent", p: "the moment you let go", dx: 22, dy: 10, a: "start" },
    { t: 0.5, h: "Transcribed", p: "on the iPhone", dx: 0, dy: 52, a: "middle" },
    { t: 0.85, h: "Filed", p: "by kind, in its colour", dx: 6, dy: -64, a: "end" },
  ];
  const PX = 1030, PY = 150, PS = 1.06;
  return (
    <>
      <Head n="05" title="Wrist to inbox" sub="The watch only listens. The phone does the rest, and the thought is waiting when you look." />
      <Watch x={150} y={330} s={1.05}>
        <Orb cx={150} cy={160} r={62} t={0.4} />
        <Centre cx={150} cy={160} r={20} t={0.6} glyph="check" />
        <T t={0.7} x="150" y="272" className="sk-in" textAnchor="middle">sent</T>
      </Watch>
      <Phone x={PX} y={PY} s={PS} t={0.3}>
        <T t={0.7} x="34" y="104" className="sk-in ink big">inbox</T>
        {[0, 1, 2, 3, 4].map((i) => (
          <R key={i} t={0.8 + i * 0.05} className="thin" x={34 + i * 56} y="124" width={i ? 48 : 40} height="20" rx="10" />
        ))}
        {cards.map((c, i) => {
          const y = 168 + i * 96;
          return (
            <g key={c.k}>
              <R t={0.9 + i * 0.1} x="28" y={y} width="284" height="80" rx="18" className={c.isNew ? "" : "thin"} />
              <C t={1 + i * 0.1} cx="56" cy={y + 40} r="9" style={{ stroke: K[c.k] }} />
              <P t={1.05 + i * 0.1} className="thin" d={`M78 ${y + 33} h${c.w} M78 ${y + 51} h${c.w * 0.55}`} />
            </g>
          );
        })}
        <T t={1.9} x="298" y="214" className="sk-in" textAnchor="end">new</T>
      </Phone>
      <P t={1.1} plain className="dash-lead" d={`M${arc[0]} C${arc[1]} ${arc[2]} ${arc[3]}`} />
      <P t={1.8} d={`M${arc[3][0] - 13} ${arc[3][1] - 9} l13 9 l-15 4`} />
      {stops.map((s, i) => {
        const [x, y] = bez(arc, s.t);
        return (
          <g key={s.h}>
            <C t={1.3 + i * 0.2} cx={x} cy={y} r="8" style={{ fill: "#fbfaf7" }} />
            <T t={1.4 + i * 0.2} x={x + s.dx} y={y + s.dy} textAnchor={s.a} className="sk-h">{s.h}</T>
            <T t={1.45 + i * 0.2} x={x + s.dx} y={y + s.dy + 30} textAnchor={s.a} className="sk-p">{s.p}</T>
          </g>
        );
      })}
    </>
  );
}

const UT_SKETCHES = [
  { key: "orb", Draw: S1, caption: "The orb is the button: drift, one target, true black." },
  { key: "hold", Draw: S2, caption: "Hold, talk, let go: recording as one gesture." },
  { key: "guess", Draw: S3, caption: "The orb guesses the kind while you talk." },
  { key: "keep", Draw: S4, caption: "Keep it? The review, one glance long." },
  { key: "handoff", Draw: S5, caption: "Wrist to inbox: the watch listens, the phone files." },
];

// one diagram; it draws itself the first time it's mostly on screen
function UtSketch({ Draw, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("on"); io.disconnect(); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <svg ref={ref} viewBox="0 0 1600 1000" className="ut-sk m-img" role="img" aria-label={label}>
      <Paper />
      {Draw()}
    </svg>
  );
}

// the five drawings on a strip you drag, numbered like a contact sheet
export function UtSketches() {
  return (
    <DragStrip label="Drag the drawings">
      {UT_SKETCHES.map((c, i) => (
        <figure key={c.key} className="ut-sketch">
          <UtSketch Draw={c.Draw} label={c.caption} />
          <figcaption className="m-cap"><span className="m-num">{String(i + 1).padStart(2, "0")}</span> {c.caption}</figcaption>
        </figure>
      ))}
    </DragStrip>
  );
}
