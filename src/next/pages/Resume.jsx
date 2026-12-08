// Resume, after adasilv2.framer.website/resume: a label column on the left (Education, Experience,
// Toolbox), entries on the right. Each role is a logo tile, "Role @ Company", then dates | place,
// with a + that opens the details. Experience comes from the same data as About.
import { useEffect, useRef, useState } from "react";
import { usePageMotion } from "../shared";
import { Footer } from "../NextApp";
import { experience } from "../../revamp/data/content";
import joydrop from "../../assets/joydrop.svg";
import bme from "../../assets/bme.png";
import toyota from "../../assets/toyota-icon.svg";
import beco from "../../assets/beco.png";
import pg from "../../assets/P&G.svg";
import kroger from "../../assets/kroger-icon.svg";
// city landmark line icons, inlined so fill="currentColor" picks up the grey
import sfIcon from "../../assets/city-sf.svg?raw";
import singaporeIcon from "../../assets/city-singapore.svg?raw";
import cincinnatiIcon from "../../assets/city-cincinnati.svg?raw";
import georgetownIcon from "../../assets/city-georgetown-icon.svg?raw";
const ICONS = { sf: sfIcon, singapore: singaporeIcon, cincinnati: cincinnatiIcon, kentucky: georgetownIcon };
// photos from each job, shown as small thumbnails under the role
import pgDesk from "../../assets/resume/pg-desk.jpg";
import becoTeam from "../../assets/resume/beco-team.jpg";
import becoHike from "../../assets/resume/beco-hike.jpg";
import becoFood from "../../assets/resume/beco-food.jpg";
import tSign from "../../assets/resume/toyota-sign.jpg";
import tHat from "../../assets/resume/toyota-hardhat.jpg";
import tCoops from "../../assets/resume/toyota-coops.jpg";
import jdCafe from "../../assets/resume/joydrop-cafe.jpg";
import jdTeam from "../../assets/resume/joydrop-team.jpg";
const PHOTOS = { Joydrop: [jdCafe, jdTeam], Toyota: [tSign, tHat, tCoops], "P&G": [pgDesk], "BECO Ventures": [becoTeam, becoHike, becoFood] };
import figma from "../../assets/tools/latest/figma.svg";
import typescript from "../../assets/tools/latest/typescript.svg";
import react from "../../assets/tools/latest/react.svg";
import nextjs from "../../assets/tools/latest/nextjs.svg";
import nestjs from "../../assets/tools/latest/nestjs.svg";
import firebase from "../../assets/tools/latest/firebase.svg";
import supabase from "../../assets/tools/latest/supabase.svg";
import postgresql from "../../assets/tools/latest/postgresql.svg";
import python from "../../assets/tools/latest/python.svg";
import fastapi from "../../assets/tools/latest/fastapi.svg";
import swift from "../../assets/tools/latest/swift.svg";
import expo from "../../assets/tools/latest/expo.svg";
import xcode from "../../assets/tools/color/xcode.png";

// the resume in four formats, picked from the menu next to the Download button
const FORMATS = [
  { id: "pdf", label: "PDF", note: "Best for reading and printing", file: "Resume.pdf" },
  { id: "docx", label: "Word", note: "Editable .docx", file: "Resume.docx" },
  { id: "txt", label: "Text", note: "Plain .txt, for forms and ATS", file: "Resume.txt" },
  { id: "html", label: "Webpage", note: "HTML, zipped", file: "Resume.zip" },
].map((f) => ({ ...f, href: `${import.meta.env.BASE_URL}${f.file}`, name: `Ritika-Joshi-Resume.${f.file.split(".").pop()}` }));
const LOGO = { Joydrop: joydrop, "Bright Mind Enrichment": bme, Toyota: toyota, "BECO Ventures": beco, "P&G": pg, Kroger: kroger };
const TOOLS = [["Figma", figma], ["TypeScript", typescript], ["React", react], ["Next.js", nextjs], ["NestJS", nestjs], ["Expo", expo], ["Swift", swift], ["Xcode", xcode], ["Python", python], ["FastAPI", fastapi], ["PostgreSQL", postgresql], ["Supabase", supabase], ["Firebase", firebase]];

const Chevron = ({ open }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
    className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
);
const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="res-ico">
    <g className="rd-arrow"><path d="M12 4v11M7 10.5l5 5 5-5" /></g><path className="rd-tray" d="M5 20h14" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

// the header's download controls: a grey pill to choose the format (opens a small menu), and a black
// Download button that saves the resume in that format
const DownloadResume = () => {
  const [fmt, setFmt] = useState(FORMATS[0]);
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === "Escape" && setOpen(false);
    const down = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    window.addEventListener("keydown", key); window.addEventListener("pointerdown", down);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", down); };
  }, [open]);
  return (
    <div className="flex items-center gap-2.5">
      <div ref={wrap} className="relative">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Format: ${fmt.label}`} className="res-format no-red">
          {fmt.label} <span className="rf-chev"><Chevron open={open} /></span>
        </button>
        <ul role="listbox" aria-label="Format" className={`res-menu ${open ? "is-open" : ""}`}>
          {FORMATS.map((f) => (
            <li key={f.id}>
              <button type="button" role="option" aria-selected={f.id === fmt.id} onClick={() => { setFmt(f); setOpen(false); }} className="res-opt no-red" tabIndex={open ? 0 : -1}>
                <span className="min-w-0"><span className="block text-[var(--ink)]">{f.label}</span><span className="block text-[0.76rem] text-[var(--muted)]">{f.note}</span></span>
                {f.id === fmt.id && <Check />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <a href={fmt.href} download={fmt.name} className="res-download no-red"><DownloadIcon /> Download</a>
    </div>
  );
};

// one section of the page: its name on top, like the home page's sections, its content underneath
const Row = ({ label, children }) => (
  <section className="py-10 md:py-12 first-of-type:pt-0">
    <h2 className="mb-6 text-[0.95rem] font-medium text-[var(--muted)]">{label}</h2>
    <div className="min-w-0">{children}</div>
  </section>
);

// a logo tile, square with soft corners like an app icon
const Tile = ({ src, alt }) => (
  <span className="w-11 h-11 shrink-0 rounded-[12px] bg-white overflow-hidden flex items-center justify-center">
    {src && <img src={src} alt={alt} className="w-[72%] h-[72%] object-contain" />}
  </span>
);

const Role = ({ e }) => {
  const [open, setOpen] = useState(false);
  // details animate by pixel height so the opening can overshoot a touch and settle (a tiny bounce)
  const box = useRef(null);
  const [h, setH] = useState(0);
  const [bounces, setBounces] = useState(0); // bumps on each close to replay the photos' bounce
  const toggle = () => {
    const full = box.current.scrollHeight;
    if (open) { setBounces((n) => n + 1); setH(full); requestAnimationFrame(() => requestAnimationFrame(() => setH(0))); }
    else setH(full);
    setOpen(!open);
  };
  const year = e.when.replace(" – ", " – ");
  return (
    <li className="group/role">
      <button type="button" onClick={toggle} className="no-red w-full flex items-start gap-5 text-left">
        <span className={`shrink-0 transition-[transform,opacity] duration-300 ease-out ${open ? "-rotate-[8deg]" : "group-hover/role:opacity-70"}`}>{e.company === "Joydrop" ? <img src={joydrop} alt="Joydrop" className="w-11 h-11 shrink-0 rounded-[12px]" /> : <Tile src={LOGO[e.company]} alt={e.company} />}</span>
        <span className="flex-1 min-w-0">
          <span className="block"><span className="font-medium text-[var(--ink)]">{e.title}</span> <span className="mx-1 text-[var(--ink)]">@</span> <span className="font-semibold text-[var(--ink)]">{e.company}</span></span>
          <span className="mt-1 flex flex-wrap items-center text-[var(--muted)]">{year} <span className="mx-2 opacity-50">|</span> {ICONS[e.whereIcon] && <span aria-hidden className="inline-block h-4 mr-1.5 [&>svg]:h-full [&>svg]:w-auto" dangerouslySetInnerHTML={{ __html: ICONS[e.whereIcon] }} />}{e.where}</span>
        </span>
        {/* + turns into × when open */}
        <span aria-hidden className={`mt-0.5 text-[1.2rem] leading-none text-[var(--muted)] transition-transform duration-300 ${open ? "rotate-45" : ""}`}>+</span>
      </button>
      {/* details and photos both toggle the role when clicked */}
      <div onClick={toggle} className="cursor-pointer">
        <div ref={box} className="overflow-hidden"
          style={{ height: h, transition: open ? "height .4s cubic-bezier(.2,.7,.3,1)" : "height .3s cubic-bezier(.55,0,.7,.4)" }}
          onTransitionEnd={(ev) => { if (open && ev.target === box.current) setH("auto"); }}>
          {/* one plain line about the role (the full bullets stay in the data, for Pip) */}
          <p className="pl-[4rem] pt-3 text-[var(--muted)] leading-[1.55]">{e.line}</p>
        </div>
        {PHOTOS[e.company] && (
          <div key={bounces} className={`mt-5 pl-[4rem] pb-1 flex flex-wrap gap-2.5 transition-opacity duration-300 ${open ? "" : "group-hover/role:opacity-70"} ${bounces && !open ? "photo-bounce" : ""}`}>
            {PHOTOS[e.company].map((src) => <img key={src} src={src} alt="" loading="lazy" className="h-[4.25rem] md:h-[4.75rem] aspect-[16/10] rounded-[10px] object-cover" />)}
          </div>
        )}
      </div>
    </li>
  );
};

export default function Resume() {
  const root = useRef(null);
  usePageMotion(root);
  return (
    <main ref={root} className="soft-ink px-5 md:px-10 pt-[10.55rem] md:pt-[13.35rem]">
      {/* the same narrow column as the home page */}
      <div className="max-w-[36rem] mx-auto text-[0.85rem] md:text-[0.9rem] leading-[1.55]">
        {/* the title on the left, the format menu and Download on the right */}
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pb-12 md:pb-14">
          <div>
            <h1 className="res-title">Resume</h1>
          </div>
          <DownloadResume />
        </header>

        <Row label="Education">
          <div>
          <p><span className="font-medium text-[var(--ink)]">B.S. in Computer Science</span> <span className="mx-1 opacity-50">|</span> <span className="text-[var(--muted)]">May 2024</span></p>
          <p className="mt-1 text-[var(--muted)]">University of Cincinnati</p>
          </div>
        </Row>

        <Row label="Experience">
          <ol className="space-y-11">{experience.map((e) => <Role key={e.company} e={e} />)}</ol>
        </Row>

        <Row label="Toolbox">
          <ul className="flex flex-wrap gap-2.5">
            {TOOLS.map(([name, src]) => (
              <li key={name} title={name}>
                <span className="w-9 h-9 rounded-[10px] bg-white flex items-center justify-center">
                  <img src={src} alt={name} className={`w-[60%] h-[60%] object-contain ${["Next.js"].includes(name) ? "" : ""}`} />
                </span>
              </li>
            ))}
          </ul>
        </Row>
      </div>
      <Footer />
    </main>
  );
}
