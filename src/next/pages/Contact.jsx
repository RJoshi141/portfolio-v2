// Contact, laid out like the case studies (after motherdesign.com): "Let's talk." at 60px, then three
// sections on hairlines. Book a call (the thing I most want people to do); Write, an email already half
// written: pick a reason (hiring, a project, just saying hi) and the draft types itself in, edit any of it
// and send, the To line copies my address; and Elsewhere, my links at 60px.
// Sending: posts to VITE_FORM_ENDPOINT (Formspree / Web3Forms) when it's set; otherwise the visitor's mail
// app opens with the draft filled in. ⌘/Ctrl + Enter sends. Edits stay put while you switch reasons.
// The reason lives in the URL (#/contact/hiring), so a link can send recruiters straight to it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePageMotion, useClock } from "../shared";
import { CALENDLY, socials } from "../../revamp/data/content";
import { openBooking } from "../openBooking";
import { play } from "../sound";

// email first, then the rest of my links
const LINKS = [...socials].sort((a, b) => (a.label === "Email" ? -1 : b.label === "Email" ? 1 : 0));
const EMAIL = (socials.find((s) => s.label === "Email")?.href || "").replace("mailto:", "");
const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT;
const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// the three drafts
const DRAFTS = [
  {
    id: "hiring", tab: "Hiring", topic: "A role",
    subject: "Let's talk about a role on our team",
    body: "Hi Ritika,\n\nI came across your portfolio and would love to talk about a product engineering role on our team.\n\nThe way you take products from idea to shipped caught my attention. I'd be happy to share more about the role and hear what you're looking for next.\n\nWould you be open to a conversation?\n\nThanks,\n",
  },
  {
    id: "build", tab: "A project", topic: "A project",
    subject: "An idea I'd love your help with",
    body: "Hi Ritika,\n\nI'm working on something and think you'd be a great fit to help build it.\n\nThe idea: \nWhere I could use help: \nTimeline: \n\nWould you be up for a chat?\n\nThanks,\n",
  },
  {
    id: "hi", tab: "Just saying hi", topic: "Just saying hi",
    subject: "Hello from your portfolio",
    body: "Hi Ritika,\n\nI just wanted to say \n\nCheers,\n",
  },
];

// ---------------------------------------------------------------- confetti
// a small burst of dots in the dock's colours, flying out from the button and falling away
const CONFETTI = ["#FF9B7A", "#AE97FA", "#6FD3A8", "#80C2F8", "#E784B0", "#FFC94F"];
const burst = (x, y) => {
  if (reduced()) return;
  for (let i = 0; i < 22; i++) {
    const el = document.createElement("span");
    const size = 4 + Math.random() * 4, round = Math.random() < 0.5;
    Object.assign(el.style, {
      position: "fixed", left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${round ? size : size * 0.5}px`,
      borderRadius: round ? "99px" : "1px", background: CONFETTI[i % CONFETTI.length], pointerEvents: "none", zIndex: 400,
    });
    document.body.appendChild(el);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1, v = 50 + Math.random() * 70;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
    el.animate([
      { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${(Math.random() - 0.5) * 360}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx * 1.3}px), calc(-50% + ${dy + 70}px)) rotate(${(Math.random() - 0.5) * 720}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => el.remove();
  }
};

// ---------------------------------------------------------------- icons
const Svg = ({ children, size = 18, w = 1.8 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
const CopyIcon = () => <Svg size={17} w={1.7}><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></Svg>;
const CheckIcon = ({ size = 17 }) => <Svg size={size} w={2}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
const SendIcon = () => <Svg size={17} w={1.9}><path d="M5 12h13M13 6l6 6-6 6" /></Svg>;

// ---------------------------------------------------------------- book a call
// a dark card: a little desk calendar showing today's date, a label that rolls over to "Find a time", and
// an arrow. On hover the calendar's pages fan out and the arrow pill widens.
const BookCall = () => {
  const [day] = useState(() => {
    const d = new Date(), tz = "America/Los_Angeles";
    return { month: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: tz }).format(d), date: new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: tz }).format(d) };
  });
  return (
    <a href={CALENDLY} target="_blank" rel="noopener noreferrer" onClick={openBooking} className="ct-book roll-host no-red">
      <span className="ct-cal" aria-hidden>
        <span className="ct-cal-page" /><span className="ct-cal-page" />
        <span className="ct-cal-face"><span className="ct-cal-month">{day.month}</span><span className="ct-cal-date">{day.date}</span></span>
      </span>
      <span className="ct-book-text">
        <span className="ct-book-title roll"><span>Book a call</span><span aria-hidden>Find a time</span></span>
        <span className="ct-book-sub">Pick a slot on my calendar. It takes a minute.</span>
      </span>
      <span className="ct-book-go" aria-hidden><span className="ct-book-go-label">Open</span><SendIcon /></span>
    </a>
  );
};

// ---------------------------------------------------------------- the reason switch
// three options on a track; the dark pill glides to the one that's picked
const Topics = ({ at, onPick }) => {
  const box = useRef(null), mark = useRef(null), placed = useRef(false);
  useLayoutEffect(() => {
    const place = () => {
      const b = box.current?.children[at + 1], m = mark.current;
      if (!b || !m) return;
      if (!placed.current) m.style.transition = "none";
      m.style.width = `${b.offsetWidth}px`;
      m.style.transform = `translateX(${b.offsetLeft}px)`;
      if (!placed.current) { m.getBoundingClientRect(); m.style.transition = ""; placed.current = true; }
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [at]);
  return (
    <div ref={box} role="tablist" aria-label="Why you're writing" className="ct-topics">
      <span ref={mark} aria-hidden className="ct-topics-mark" />
      {DRAFTS.map((d, i) => (
        <button key={d.id} type="button" role="tab" aria-selected={i === at} onClick={() => onPick(i)} className={`ct-topic no-red ${i === at ? "is-on" : ""}`}>{d.tab}</button>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- the draft
const Compose = ({ at, setAt }) => {
  const d = DRAFTS[at];
  // every draft keeps its own edits while you switch reasons; `edited` drafts never retype themselves
  const [drafts, setDrafts] = useState(() => Object.fromEntries(DRAFTS.map((x) => [x.id, { from: "", subject: x.subject, body: x.body, edited: false }])));
  const f = drafts[d.id];
  const [typed, setTyped] = useState(null); // the body while it types itself in, or null when it's done
  const [status, setStatus] = useState({}); // per draft: sending | sent
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const btn = useRef(null), copyT = useRef(0), form = useRef(null);

  const set = (k) => (e) => { const v = e.target.value; setTyped(null); setDrafts((all) => ({ ...all, [d.id]: { ...all[d.id], [k]: v, edited: true } })); setErr(""); };

  // picking a reason types its draft in, quickly, unless you've already made it your own
  const pick = (i) => {
    if (i === at) return;
    play("tap", false, 0.35);
    setErr(""); setAt(i);
    const next = DRAFTS[i];
    if (drafts[next.id].edited || reduced()) { setTyped(null); return; }
    setTyped("");
  };
  useEffect(() => {
    if (typed === null) return;
    const full = drafts[d.id].body;
    if (typed.length >= full.length) { setTyped(null); return; }
    const id = setTimeout(() => setTyped(full.slice(0, typed.length + 6)), 12);
    return () => clearTimeout(id);
  }, [typed, d.id, drafts]);

  // copy just my address, from the To line
  const [emailCopied, setEmailCopied] = useState(false);
  const emailT = useRef(0);
  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(EMAIL); } catch { window.location.href = `mailto:${EMAIL}`; return; }
    play("tap", false, 0.4);
    setEmailCopied(true); clearTimeout(emailT.current); emailT.current = setTimeout(() => setEmailCopied(false), 1800);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${f.subject}\n\n${f.body}`); } catch { return; }
    setCopied(true); clearTimeout(copyT.current); copyT.current = setTimeout(() => setCopied(false), 1600);
  };

  const send = async (e) => {
    e?.preventDefault();
    if (!f.body.trim()) return setErr("Write a message first.");
    if (!ENDPOINT) {
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(f.subject)}&body=${encodeURIComponent(f.body)}`;
      return;
    }
    setStatus((s) => ({ ...s, [d.id]: "sending" }));
    try {
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ from: f.from, email: /\S+@\S+\.\S+/.test(f.from) ? f.from : undefined, subject: f.subject, message: f.body, topic: d.topic }) });
      if (!res.ok) throw new Error();
      const r = btn.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2);
      setStatus((s) => ({ ...s, [d.id]: "sent" }));
    } catch {
      setStatus((s) => ({ ...s, [d.id]: undefined }));
      setErr("Couldn't send. Copy my email above and write to me directly.");
    }
  };
  // ⌘/Ctrl + Enter sends from anywhere in the draft
  const onKey = (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } };
  const sent = status[d.id] === "sent";
  const again = () => setStatus((s) => ({ ...s, [d.id]: undefined }));

  return (
    <form ref={form} onSubmit={send} onKeyDown={onKey} className="ct-card" aria-label="Write to Ritika">
      <div className="ct-card-head">
        <p className="ct-card-label">What's it about?</p>
        <Topics at={at} onPick={pick} />
      </div>

      {sent ? (
        <div className="ct-sent" role="status">
          <span className="ct-sent-check"><CheckIcon size={26} /></span>
          <p className="ct-sent-title">Sent. Thank you!</p>
          <p className="ct-sent-sub">It's in my inbox, and I'll write back within a couple of days.</p>
          <button type="button" onClick={again} className="ct-ghost no-red">Write another</button>
        </div>
      ) : (
        <>
          <div className="ct-fields">
            <div className="ct-field"><span className="ct-field-label">To</span>
              <span className="flex items-center justify-between gap-3 min-w-0"><span className="truncate">{EMAIL}</span>
                <button type="button" onClick={copyEmail} className={`ct-chip no-red ${emailCopied ? "is-done" : ""}`}>{emailCopied ? <CheckIcon size={14} /> : <CopyIcon />}{emailCopied ? "Copied" : "Copy"}</button>
              </span>
            </div>
            <label className="ct-field"><span className="ct-field-label">From</span><input className="ct-input" value={f.from} onChange={set("from")} placeholder="Your name or email (optional)" autoComplete="email" /></label>
            <label className="ct-field"><span className="ct-field-label">Subject</span><input className="ct-input" value={f.subject} onChange={set("subject")} /></label>
          </div>
          <textarea data-lenis-prevent className="ct-body" value={typed ?? f.body} onChange={set("body")} aria-label="Message" spellCheck />

          <div className="ct-card-foot">
            <p className="ct-note">
              {ENDPOINT ? "Goes straight to my inbox." : "Opens in your email app, ready to send."}
              <span className="ct-kbd-hint"><kbd>{MAC ? "⌘" : "Ctrl"}</kbd><kbd>↵</kbd> to send</span>
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={copy} className="ct-icon-btn no-red" aria-label="Copy this draft" title="Copy this draft">
                {copied ? <CheckIcon /> : <CopyIcon />}
                <span className="sr-only" aria-live="polite">{copied ? "Draft copied" : ""}</span>
              </button>
              <button ref={btn} type="submit" disabled={status[d.id] === "sending"} className="ct-send no-red">
                {status[d.id] === "sending" ? "Sending…" : "Send"}
                <span className="ct-send-arrow"><SendIcon /></span>
              </button>
            </div>
          </div>
          {err && <p className="ct-err" role="alert">{err}</p>}
        </>
      )}
    </form>
  );
};

export default function Contact({ slug }) {
  const root = useRef(null), clock = useRef(null);
  usePageMotion(root);
  useClock(clock);
  const start = DRAFTS.findIndex((d) => d.id === slug);
  const [at, setAtRaw] = useState(start < 0 ? 0 : start);
  // keep the reason in the URL without triggering a page change
  const setAt = (i) => { setAtRaw(i); history.replaceState(null, "", `#/contact/${DRAFTS[i].id}`); };

  return (
    <main ref={root} className="case-mother ct mc">
      <h1 className="sr-only">Contact</h1>
      {/* one screen of cards: who and when on the left (hello, book a call, my links), the email on the right */}
      <section className="cb-board" aria-label="Contact">
        <div className="bx cb-hello" style={{ "--d": 0 }}>
          <p className="cb-title">Let's talk.</p>
          <p className="cb-sub">Book a call, or write. The email is already half written.</p>
          <p className="cb-when"><span>San Francisco, CA</span><span><span ref={clock} /> PT</span></p>
        </div>
        <div className="bx cb-book" style={{ "--d": 1 }}><BookCall /></div>
        <div className="bx cb-links" style={{ "--d": 2 }}>
          <span className="bx-label">Elsewhere</span>
          <ul>
            {LINKS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target={s.label === "Email" ? undefined : "_blank"} rel="noopener noreferrer" className="no-red">
                  <span>{s.label}</span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8 7h9v9" /></svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="bx cb-write" style={{ "--d": 3 }}><Compose at={at} setAt={setAt} /></div>
      </section>
    </main>
  );
}
