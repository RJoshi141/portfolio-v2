// Contact: an email draft, ready to send. Three drafts, one per reason someone writes, paged with the
// arrows up top (01 / 03): a role on your team, something to build, or just saying hi. Each is a real
// email laid out like a mail app (To, From, Subject, the message), already written so nobody faces an
// empty box; edit any of it and send. Edits stay put while you page between drafts.
// Sending: posts to VITE_FORM_ENDPOINT (Formspree / Web3Forms) when it's set; otherwise the visitor's
// mail app opens with the draft filled in. The copy button copies the draft instead.
// Every draft also offers a quick call, top right (Calendly, in the booking card).
// The draft lives in the URL (#/contact/hiring), so a link can send recruiters straight to it.
import { useEffect, useRef, useState } from "react";
import sendGlass from "../../assets/nav/send-glass.svg";
import { usePageMotion } from "../shared";
import { Footer } from "../NextApp";
import { CALENDLY, socials } from "../../revamp/data/content";
import { openBooking } from "../openBooking";

const EMAIL = (socials.find((s) => s.label === "Email")?.href || "").replace("mailto:", "");
const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT;

// the three drafts
const DRAFTS = [
  {
    id: "hiring", title: "A role on your team", topic: "A role",
    subject: "Let's talk about a role on our team",
    body: "Hi Ritika,\n\nI came across your portfolio and would love to talk about a product engineering role on our team.\n\nThe way you take products from idea to shipped caught my attention. I'd be happy to share more about the role and hear what you're looking for next.\n\nWould you be open to a conversation?\n\nThanks,\n",
  },
  {
    id: "build", title: "Something to build together", topic: "A project",
    subject: "An idea I'd love your help with",
    body: "Hi Ritika,\n\nI'm working on something and think you'd be a great fit to help build it.\n\nThe idea: \nWhere I could use help: \nTimeline: \n\nWould you be up for a chat?\n\nThanks,\n",
  },
  {
    id: "hi", title: "Just saying hi", topic: "Just saying hi",
    subject: "Hello from your portfolio",
    body: "Hi Ritika,\n\nI just wanted to say \n\nCheers,\n",
  },
];
const pad = (n) => String(n).padStart(2, "0");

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

// ---------------------------------------------------------------- the draft
const Chevron = ({ left }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);
const CopyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
    <rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
  </svg>
);

const Compose = ({ at, setAt }) => {
  const d = DRAFTS[at];
  // every draft keeps its own edits while you page between them
  const [drafts, setDrafts] = useState(() => Object.fromEntries(DRAFTS.map((x) => [x.id, { from: "", subject: x.subject, body: x.body }])));
  const f = drafts[d.id];
  const set = (k) => (e) => { const v = e.target.value; setDrafts((all) => ({ ...all, [d.id]: { ...all[d.id], [k]: v } })); setErr(""); };
  const [status, setStatus] = useState({}); // per draft: sending | sent
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const btn = useRef(null), copyT = useRef(0);
  const page = (step) => { setErr(""); setAt((at + step + DRAFTS.length) % DRAFTS.length); };

  // left / right arrows page the drafts, unless you're typing
  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.("input,textarea,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft") page(-1);
      if (e.key === "ArrowRight") page(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const copy = async () => {
    try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${f.subject}\n\n${f.body}`); } catch { return; }
    setCopied(true); clearTimeout(copyT.current); copyT.current = setTimeout(() => setCopied(false), 1600);
  };

  const send = async (e) => {
    e.preventDefault();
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
      setErr("Couldn't send. Email me directly instead.");
    }
  };
  const sent = status[d.id] === "sent";

  return (
    <form onSubmit={send} className="cmail" aria-label={d.title}>
      <div className="flex items-center justify-between gap-4">
        <div className="cmail-pager">
          <button type="button" onClick={() => page(-1)} aria-label="Previous draft" className="cmail-arrow no-red"><Chevron left /></button>
          <span className="cmail-count" aria-live="polite">{pad(at + 1)} <span className="text-[var(--muted)]">/ {pad(DRAFTS.length)}</span></span>
          <button type="button" onClick={() => page(1)} aria-label="Next draft" className="cmail-arrow no-red"><Chevron /></button>
        </div>
        {/* rather talk? a quick call, on every draft */}
        <a href={CALENDLY} target="_blank" rel="noopener noreferrer" onClick={openBooking} className="cmail-book no-red"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>Book a call</a>
      </div>

      {/* re-keyed per draft so each one eases in fresh */}
      <div key={d.id} className="contact-panel">
        <h1 className="cmail-title">{d.title}</h1>
        <p className="cmail-sub">Edit this draft, then send it.</p>

        {sent ? (
          <p className="cmail-sent">Sent! Thank you so much. I'll write back within a couple of days.</p>
        ) : (
          <>
            <div className="cmail-rows">
              <div className="cmail-row"><span className="cmail-label">To</span><span className="truncate">{EMAIL}</span></div>
              <label className="cmail-row"><span className="cmail-label">From</span><input className="cmail-input" value={f.from} onChange={set("from")} placeholder="Your name or email (optional)" autoComplete="email" /></label>
              <label className="cmail-row"><span className="cmail-label">Subject</span><input className="cmail-input" value={f.subject} onChange={set("subject")} /></label>
            </div>
            <textarea data-lenis-prevent className="cmail-body" value={f.body} onChange={set("body")} aria-label="Message" spellCheck />

            <div className="cmail-foot">
              <p className="cmail-note">{ENDPOINT ? "Goes straight to my inbox. I reply within a couple of days." : "Your email app opens with this draft. Choose your sending account there."}</p>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={copy} className="cmail-copy no-red" aria-label="Copy this draft">
                  <CopyIcon /><span className={`copy-pop cmail-copied ${copied ? "is-on" : ""}`} aria-live="polite">{copied ? "Copied!" : ""}</span>
                </button>
                <button ref={btn} type="submit" disabled={status[d.id] === "sending"} className="contact-btn no-red">
                  <img src={sendGlass} alt="" className="w-5 h-5" draggable={false} />
                  {status[d.id] === "sending" ? "Sending…" : "Send to Ritika"}
                </button>
              </div>
            </div>
            {err && <p className="mt-3 text-[0.85rem] text-red-500">{err}</p>}
          </>
        )}
      </div>
    </form>
  );
};

export default function Contact({ slug }) {
  const root = useRef(null);
  usePageMotion(root);
  const start = DRAFTS.findIndex((d) => d.id === slug);
  const [at, setAtRaw] = useState(start < 0 ? 0 : start);
  // keep the draft in the URL without triggering a page change
  const setAt = (i) => { setAtRaw(i); history.replaceState(null, "", `#/contact/${DRAFTS[i].id}`); };

  return (
    <main ref={root} className="soft-ink px-5 md:px-10 pt-[10.3rem] md:pt-[13.3rem]">
      <div className="max-w-[36rem] mx-auto">
        <Compose at={at} setAt={setAt} />
      </div>
      <Footer />
    </main>
  );
}
