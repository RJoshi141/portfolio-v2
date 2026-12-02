// Booking a call without leaving the site: "Book a quick chat" anywhere (Contact, Pip's replies)
// opens Calendly in a white card over a dimmed page, like a native scheduler. Esc, the X or a click
// on the dim closes it. Cmd/Ctrl-click still opens Calendly in a new tab.
//
// The card hugs Calendly's own card, with no white margin around it: the iframe is drawn larger than
// the card and cropped to exactly Calendly's box (measured from its page). Calendly's box is 800px
// wide (details + calendar) until a day is picked, then 1060px (with the times), so the card widens
// the first time you click inside it. The height follows the page height Calendly posts. On small
// screens Calendly stacks everything in one column, so there the frame is simply shown full size.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CALENDLY } from "../revamp/data/content";

const FRAME_W = 1180; // wide enough for Calendly's 1060px three-column card
const TOP = 66; // Calendly's margin above its card
const BELOW = 32; // and below it
const NARROW = 800, WIDE = 1060; // its card before and after a day is picked
const STACKED = 860; // below this window width, no cropping

// Calendly's inline embed, in the site's colours (black for the picked day, like the rest of the site)
const embedUrl = () => {
  const u = new URL(CALENDLY);
  const p = { embed_domain: location.host, embed_type: "Inline", hide_gdpr_banner: "1", background_color: "ffffff", text_color: "141413", primary_color: "141413" };
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.toString();
};

const useWindow = () => {
  const [s, set] = useState(() => [innerWidth, innerHeight]);
  useEffect(() => { const r = () => set([innerWidth, innerHeight]); addEventListener("resize", r); return () => removeEventListener("resize", r); }, []);
  return s;
};

export default function Booking() {
  const [open, setOpen] = useState(false); // mounted
  const [on, setOn] = useState(false); // visible (drives the fade and scale)
  const [pageH, setPageH] = useState(0); // Calendly's page height, once it reports it
  const [wide, setWide] = useState(false);
  const closeBtn = useRef(null), back = useRef(null), frame = useRef(null);
  const [vw, vh] = useWindow();

  useEffect(() => {
    const show = () => { back.current = document.activeElement; setPageH(0); setWide(false); setOpen(true); };
    window.addEventListener("booking:open", show);
    return () => window.removeEventListener("booking:open", show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    // the page's scrollbar goes away while it's open (so the dim covers the whole window); its width is
    // kept as padding so nothing behind shifts
    root.style.setProperty("--sbw", `${Math.max(0, innerWidth - document.body.getBoundingClientRect().width)}px`);
    root.classList.add("booking-open");
    window.__lenis?.stop();
    const id = requestAnimationFrame(() => { setOn(true); closeBtn.current?.focus(); });
    const key = (e) => { if (e.key === "Escape") setOn(false); };
    // Calendly reports its page height; any click inside the frame (focus moves into it) means a day is
    // likely being picked, which is when its card grows to make room for the times
    const msg = (e) => {
      if (!/calendly\.com$/.test(new URL(e.origin).hostname)) return;
      const h = e.data?.event === "calendly.page_height" && parseFloat(e.data.payload?.height);
      if (h > 300) setPageH(h);
    };
    const blur = () => setTimeout(() => { if (document.activeElement === frame.current) setWide(true); }, 0);
    // the page behind stays put: wheel, touch and scrolling keys over the dim do nothing (Calendly's
    // frame still scrolls itself, since those events never reach this page)
    const stop = (e) => e.preventDefault();
    const keys = (e) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key) && !e.target.closest?.("iframe,input,textarea,button,a")) e.preventDefault(); };
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("keydown", keys);
    window.addEventListener("keydown", key);
    window.addEventListener("message", msg);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", key); window.removeEventListener("message", msg); window.removeEventListener("blur", blur);
      window.removeEventListener("wheel", stop); window.removeEventListener("touchmove", stop); window.removeEventListener("keydown", keys);
      root.classList.remove("booking-open"); window.__lenis?.start();
    };
  }, [open]);

  // after the fade out, unmount and hand focus back to whatever opened it
  useEffect(() => {
    if (on || !open) return;
    const id = setTimeout(() => { setOpen(false); back.current?.focus?.(); }, 220);
    return () => clearTimeout(id);
  }, [on, open]);

  if (!open) return null;

  const stacked = vw < STACKED;
  // the crop: Calendly's card, less its 1px border so ours is the only edge
  const cardW = (wide ? WIDE : NARROW) - 2;
  const cardH = (pageH ? pageH - TOP - BELOW : 564) - 2;
  const scale = Math.min(1, (vw - 48) / cardW, (vh - 130) / cardH);
  const box = stacked ? undefined : { width: cardW * scale, height: cardH * scale };
  const inner = stacked ? undefined : { width: cardW, height: cardH, transform: `scale(${scale})` };
  const ifr = stacked ? undefined : { width: FRAME_W, height: Math.max(pageH, 700), top: -(TOP + 1), left: -(FRAME_W - cardW) / 2 };

  return createPortal(
    <div className={`booking ${on ? "is-on" : ""} ${stacked ? "is-stacked" : ""}`} role="dialog" aria-modal="true" aria-label="Book a quick chat with Ritika" onClick={(e) => { if (e.target === e.currentTarget) setOn(false); }}>
      <button ref={closeBtn} type="button" className="booking-x" aria-label="Close" onClick={() => setOn(false)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
      </button>
      <div className="booking-card" style={box}>
        {!pageH && <div className="booking-wait"><span /><span /><span /></div>}
        <div className="booking-crop" style={inner}>
          <iframe ref={frame} title="Pick a time with Ritika" src={embedUrl()} style={ifr} className={pageH ? "is-loaded" : ""} />
        </div>
      </div>
      <a href={CALENDLY} target="_blank" rel="noopener noreferrer" className="booking-out">Open in Calendly</a>
    </div>,
    document.body,
  );
}
