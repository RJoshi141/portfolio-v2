// Contact: built so reaching out takes no thought. Three soft tiles, one per reason someone writes, each with one of the dock's colour icons.
// "Just saying hi" is picked from the start, so there's a text box ready before anyone decides
// anything. Picking another tile reshapes the section below to fit it:
//   hiring -> a short call (Calendly) and the resume   build -> a short project form   hi -> a quick note
// Each form offers one-tap starter lines, so nobody stares at an empty box.
// The pick lives in the URL (#/contact/hiring), so a link can send recruiters straight to it.
// Underneath, the usual ways to reach me; clicking the email copies it, with a little confetti.
// Notes send to VITE_FORM_ENDPOINT (Formspree / Web3Forms) when it's set; otherwise they open the
// visitor's mail app with everything filled in.
import { useRef, useState } from "react";
import sendGlass from "../../assets/nav/send-glass.svg";
import shapesGlass from "../../assets/nav/shapes-glass.svg";
import suitcaseGlass from "../../assets/nav/suitcase-glass.svg";
import msgsGlass from "../../assets/nav/msgs-glass.svg";
import { go, usePageMotion } from "../shared";
import { Footer } from "../NextApp";
import { CALENDLY, socials } from "../../revamp/data/content";
import chatGlass from "../../assets/nav/chat-glass.svg";

const EMAIL = (socials.find((s) => s.label === "Email")?.href || "").replace("mailto:", "");
const LINKEDIN = socials.find((s) => s.label === "LinkedIn")?.href;
const GITHUB = socials.find((s) => s.label === "GitHub")?.href;
const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT;

// the three ways in; tint is a pale wash of each icon's colour, which fills the picked tile
const PATHS = [
  { id: "hiring", title: "I'm hiring", sub: "Book a quick chat", icon: suitcaseGlass, tint: "#E4F7EC", ink: "#2E9E62" },
  { id: "build", title: "Let's build something", sub: "Tell me about your idea", icon: shapesGlass, tint: "#FFEDE5", ink: "#E0603E" },
  { id: "hi", title: "Just saying hi", sub: "Leave a quick note", icon: msgsGlass, tint: "#E6F1FF", ink: "#3D8FDB" },
];

// ---------------------------------------------------------------- confetti
// a small burst of dots in the dock's colours, flying out from the click and falling away
const CONFETTI = ["#FF9B7A", "#AE97FA", "#6FD3A8", "#80C2F8", "#E784B0", "#FFC94F"];
const burst = (x, y) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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

// the email: click to copy, a "Copied!" pop and confetti
const CopyEmail = ({ className = "" }) => {
  const [copied, setCopied] = useState(false);
  const t = useRef(0);
  const copy = async (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    try { await navigator.clipboard.writeText(EMAIL); } catch { window.location.href = `mailto:${EMAIL}`; return; }
    burst(r.left + r.width / 2, r.top + r.height / 2);
    setCopied(true); clearTimeout(t.current); t.current = setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button type="button" onClick={copy} data-cursor="Copy" className={`copy-email no-red ${className}`} aria-label={`Copy ${EMAIL}`}>
      <span className="hover:underline underline-offset-4">{EMAIL}</span>
      <span className={`copy-pop ${copied ? "is-on" : ""}`} aria-live="polite">{copied ? "Copied!" : ""}</span>
    </button>
  );
};

// ---------------------------------------------------------------- the note form (build / hi)
const field = "mt-1.5 w-full bg-transparent border-b border-[var(--line)] focus:border-[var(--fg)] outline-none py-2 text-[0.95rem] placeholder:text-[var(--muted)]/60 transition-colors";
const small = "text-[0.8rem] text-[var(--muted)]";

const Note = ({ topic, prompt, placeholder, starters = [] }) => {
  const [f, setF] = useState({ name: "", email: "", company: "", message: "" });
  const box = useRef(null), btn = useRef(null);
  // a starter line drops into the message, ready to finish in your own words
  const start = (line) => {
    setF((v) => ({ ...v, message: v.message.trim() ? `${v.message.trim()} ${line}` : line }));
    setErr("");
    requestAnimationFrame(() => { const t = box.current; if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
  };
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [err, setErr] = useState("");
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(""); };

  const send = async (e) => {
    e.preventDefault();
    if (!f.message.trim()) return setErr("Write a message first.");
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return setErr("That email doesn't look right.");
    const subject = `${topic}${f.name ? ` from ${f.name}` : ""}`;
    if (!ENDPOINT) {
      const body = [f.message, "", f.name && `Name: ${f.name}`, f.email && `Email: ${f.email}`, f.company && `Company: ${f.company}`].filter(Boolean).join("\n");
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...f, topic, subject }) });
      if (!res.ok) throw new Error();
      const r = btn.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2);
      setStatus("sent");
      setF({ name: "", email: "", company: "", message: "" });
    } catch {
      setStatus("error");
      setErr("Couldn't send. Email me directly instead.");
    }
  };

  if (status === "sent") return <p className="contact-lead">Sent! Thank you so much. I'll write back within a couple of days.</p>;
  return (
    <form onSubmit={send} className="grid sm:grid-cols-2 gap-x-6 gap-y-6">
      <label className="block">
        <span className={small}>Name</span>
        <input className={field} value={f.name} onChange={set("name")} placeholder="Jane Smith" autoComplete="name" />
      </label>
      <label className="block">
        <span className={small}>Email</span>
        <input className={field} type="email" value={f.email} onChange={set("email")} placeholder="you@email.com" autoComplete="email" />
      </label>
      <label className="sm:col-span-2 block">
        <span className={small}>{prompt}</span>
        <textarea ref={box} className={`${field} min-h-[6rem] resize-y`} value={f.message} onChange={set("message")} placeholder={placeholder} />
      </label>
      {starters.length > 0 && !f.message && (
        <div className="sm:col-span-2 -mt-3 flex flex-wrap gap-2" aria-label="Start with">
          {starters.map((line) => <button key={line} type="button" onClick={() => start(line)} className="starter no-red">{line}</button>)}
        </div>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button ref={btn} type="submit" disabled={status === "sending"} className="contact-btn no-red">
          <img src={sendGlass} alt="" className="w-5 h-5" draggable={false} />
          {status === "sending" ? "Sending…" : "Send to Ritika"}
        </button>
        <p className={small}>Only the message is needed.</p>
        {err && <p className="text-[0.85rem] text-red-500">{err}</p>}
      </div>
    </form>
  );
};

// ---------------------------------------------------------------- what each pick shows
const Panel = ({ id }) => {
  if (id === "hiring") return (
    <>
      <p className="contact-lead">Lovely! The quickest way is a short call. Pick a time that suits you and I'll be there.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a href={CALENDLY} target="_blank" rel="noopener noreferrer" data-cursor="Book" className="contact-btn no-red">
          <img src={chatGlass} alt="" className="w-5 h-5" draggable={false} />Book a quick chat
        </a>
        <a href="#/resume" onClick={go("#/resume")} className="contact-btn contact-btn-quiet no-red">Read my resume</a>
      </div>
      <p className={`mt-4 ${small}`}>Rather email? <CopyEmail className="text-[var(--fg)]" /></p>
    </>
  );
  if (id === "build") return (
    <>
      <p className="contact-lead">Ooh, tell me everything. What are you making, and where could I help?</p>
      <div className="mt-6"><Note topic="A project" prompt="Your idea" placeholder="A few lines about the project, the timeline, the team…" starters={["I have an app idea and need a builder.", "We need a product engineer for a project.", "Could you help with both design and code?"]} /></div>
    </>
  );
  if (id === "hi") return (
    <>
      <p className="contact-lead">Questions, feedback, or just a kind word, it all makes my day. Say anything!</p>
      <div className="mt-6"><Note topic="Just saying hi" prompt="Your note" placeholder="Type here…" starters={["Loved your work!", "I have a question about one of your projects.", "Coffee in SF sometime?"]} /></div>
    </>
  );
  return null;
};

export default function Contact({ slug }) {
  const root = useRef(null);
  usePageMotion(root);
  // "Just saying hi" is ready from the start: a text box before anyone has to decide anything
  const [pick, setPick] = useState(PATHS.some((p) => p.id === slug) ? slug : "hi");

  const choose = (id) => {
    if (id === pick) return;
    setPick(id);
    // keep the pick in the URL without triggering a page change
    history.replaceState(null, "", `#/contact/${id}`);
  };

  return (
    <main ref={root} className="soft-ink px-5 md:px-10 pt-28 md:pt-[calc(30vh-0.15rem)]">
      <div className="max-w-[36rem]">
        <h1 className="text-[1.5rem] md:text-[1.75rem] leading-[1.25] tracking-[-0.02em] font-medium text-[var(--fg)]">I'd love to hear from you.</h1>
        <p className="mt-2 text-[0.85rem] md:text-[0.9rem] text-[var(--muted)]">What brings you here?</p>

        <div role="radiogroup" aria-label="What brings you here?" className="mt-6 grid sm:grid-cols-3 gap-3">
          {PATHS.map((p) => {
            const on = pick === p.id;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => choose(p.id)}
                className={`path-tile no-red ${on ? "is-on" : ""}`} style={{ "--ink": p.ink, "--tint": p.tint }}>
                <span className="path-icon"><img src={p.icon} alt="" className="w-[62%] h-[62%]" draggable={false} /></span>
                <span className="min-w-0 text-left leading-tight">
                  <span className="block text-[0.9rem] md:text-[0.95rem] font-medium text-[var(--fg)]">{p.title}</span>
                  <span className="block mt-1 text-[0.76rem] md:text-[0.8rem] text-[var(--muted)]">{p.sub}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* the section below the tiles: re-keyed on every pick so it eases in fresh */}
        <section key={pick || "none"} className="contact-panel mt-9 min-h-[4rem]" aria-live="polite">
          <Panel id={pick} />
        </section>

        <div className="mt-14 pt-6 border-t border-[var(--line)]">
          <p className={small}>Or reach me directly</p>
          <ul className="mt-3 space-y-2 text-[0.85rem] md:text-[0.9rem]">
            <li className="grid grid-cols-[6rem_minmax(0,1fr)] items-center">
              <span className="text-[var(--muted)]">Email</span>
              <span><CopyEmail /></span>
            </li>
            {[["LinkedIn", "ritika-joshi", LINKEDIN], ["GitHub", "RJoshi141", GITHUB]].map(([k, v, h]) => (
              <li key={k} className="grid grid-cols-[6rem_minmax(0,1fr)]">
                <span className="text-[var(--muted)]">{k}</span>
                <a href={h} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">{v}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Footer />
    </main>
  );
}
