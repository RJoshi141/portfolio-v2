// Resume, laid out like the case studies (after motherdesign.com): "Resume" at 60px with the download
// on the right, then Education, Experience and Toolbox, each with its name in columns 1 to 3. Each role
// is a row: its dates in a column of their own (in the heading serif, like a classic CV), the logo tile,
// "Role @ Company" over the place, and a + that opens the details; a soft panel comes up behind the row
// when you point at it, and stays while it's open.
import { useEffect, useRef, useState } from "react";
import { usePageMotion } from "../shared";
import { Grid, at, Section, PageFoot } from "../mother";
import { experience } from "../../revamp/data/content";
import joydrop from "../../assets/joydrop.svg";
import bme from "../../assets/bme.png";
import toyota from "../../assets/toyota-icon.svg";
import beco from "../../assets/beco.png";
import pg from "../../assets/P&G.svg";
import kroger from "../../assets/kroger-icon.svg";
import uc from "../../assets/uc.png";
import ucLogo from "../../assets/uc-logo.png";
import ucGrad from "../../assets/resume/uc-grad.jpg";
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
import aiClaude from "../../assets/tools/ai/claude.svg";
import aiClaudeCode from "../../assets/tools/ai/claude-code.svg";
import aiChatgpt from "../../assets/tools/ai/chatgpt.svg";
import aiGemini from "../../assets/tools/ai/gemini.svg";
import aiGrok from "../../assets/tools/ai/grok.svg";
import aiCursor from "../../assets/tools/ai/cursor.svg";
import aiCopilot from "../../assets/tools/ai/copilot.svg";
import aiV0 from "../../assets/tools/ai/v0.svg";

// the resume in four formats, picked from the menu next to the Download button
const FORMATS = [
  { id: "pdf", label: "PDF", note: "Best for reading and printing", file: "Resume.pdf" },
  { id: "docx", label: "Word", note: "Editable .docx", file: "Resume.docx" },
  { id: "txt", label: "Text", note: "Plain .txt, for forms and ATS", file: "Resume.txt" },
  { id: "html", label: "Webpage", note: "HTML, zipped", file: "Resume.zip" },
].map((f) => ({ ...f, href: `${import.meta.env.BASE_URL}${f.file}`, name: `Ritika-Joshi-Resume.${f.file.split(".").pop()}` }));
const LOGO = { Joydrop: joydrop, "Bright Mind Enrichment": bme, Toyota: toyota, "BECO Ventures": beco, "P&G": pg, Kroger: kroger };
// the AI tools I build with (logos from LobeHub's open icon set)
const AI_TOOLS = [["Claude", aiClaude], ["Claude Code", aiClaudeCode], ["ChatGPT", aiChatgpt], ["Gemini", aiGemini], ["Grok", aiGrok], ["Cursor", aiCursor], ["GitHub Copilot", aiCopilot], ["v0", aiV0]];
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
// small line icons for the education row: a graduation cap for the GPA, an award ribbon for the Dean's List
const Cap = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c3 2 9 2 12 0v-5" /><path d="M22 10v5" /></svg>
);
const Ribbon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="9" r="6" /><path d="m8.5 13.8-1.5 7.2 5-3 5 3-1.5-7.2" /></svg>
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

// a logo tile, square with soft corners like an app icon
const Tile = ({ src, alt }) => (
  <span className="mr-logo w-11 h-11 shrink-0 rounded-[12px] bg-white overflow-hidden flex items-center justify-center">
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
  return (
    <li className={`group/role mr-row${open ? " is-open" : ""}`}>
      <button type="button" onClick={toggle} className="no-red w-full flex items-start gap-5 text-left">
        <span className="mr-when">{e.when.split(" – ").map((part, j) => <span key={j}>{j ? `– ${part}` : part}</span>)}</span>
        <span className={`shrink-0 transition-[transform,opacity] duration-300 ease-out ${open ? "-rotate-[8deg]" : ""}`}>{e.company === "Joydrop" ? <img src={joydrop} alt="Joydrop" className="mr-logo w-11 h-11 shrink-0 rounded-[12px]" /> : <Tile src={LOGO[e.company]} alt={e.company} />}</span>
        <span className="flex-1 min-w-0">
          <span className="block"><span className="font-medium text-[var(--ink)]">{e.title}</span> <span className="mx-1 italic text-[var(--ink)]">@</span> <span className="font-semibold text-[var(--ink)]">{e.company}</span></span>
          <span className="mt-1 flex flex-wrap items-center text-[var(--muted)]">{ICONS[e.whereIcon] && <span aria-hidden className="inline-block h-4 mr-1.5 [&>svg]:h-full [&>svg]:w-auto" dangerouslySetInnerHTML={{ __html: ICONS[e.whereIcon] }} />}{e.where}</span>
        </span>
        {/* + turns into × when open */}
        <span aria-hidden className={`mt-0.5 text-[1.2rem] leading-none text-[var(--muted)] transition-transform duration-300 ${open ? "rotate-45" : ""}`}>+</span>
      </button>
      {/* details and photos both toggle the role when clicked */}
      <div onClick={toggle} className="cursor-pointer">
        <div ref={box} className="overflow-hidden"
          style={{ height: h, transition: open ? "height .22s cubic-bezier(.2,.7,.3,1)" : "height .18s cubic-bezier(.55,0,.7,.4)" }}
          onTransitionEnd={(ev) => { if (open && ev.target === box.current) setH("auto"); }}>
          {/* two plain lines about the role: what it was, then what came of it (the full bullets stay in the data, for Pip) */}
          <p className="mr-indent pt-3 text-[var(--muted)] leading-[1.4]">{e.line}</p>
          {e.more && <p className="mr-indent pt-2 text-[var(--muted)] leading-[1.4]">{e.more}</p>}
        </div>
        {PHOTOS[e.company] && (
          <div key={bounces} className={`mt-5 mr-indent pb-1 flex flex-wrap gap-2.5 transition-opacity duration-300 ${open ? "" : "group-hover/role:opacity-70"} ${bounces && !open ? "photo-bounce" : ""}`}>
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
    <main ref={root} className="case-mother soft-ink mr">
      <Grid className="mc-head">
        <h1 data-fade className="m-xl" style={at("1 / span 7")}>Resume</h1>
        <p data-fade className="m-xl m-grey" style={at("1 / span 7")}>Product engineer, San Francisco.</p>
        <div data-fade className="mr-download" style={at("9 / span 4")}><DownloadResume /></div>
      </Grid>

      <Section title="Education" col="4 / span 8">
        <div data-fade className="mr-row mr-row-static">
          <div className="flex items-start gap-5">
            <span className="mr-when"><span>Class of</span><span>2024</span></span>
            <span className="mr-logo w-11 h-11 shrink-0 rounded-[12px] bg-white overflow-hidden flex items-center justify-center"><img src={ucLogo} alt="University of Cincinnati" className="w-full h-full object-contain scale-[1.05]" /></span>
            <span className="flex-1 min-w-0">
              <span className="block"><span className="font-medium text-[var(--ink)]">B.S. in Computer Science</span> <span className="mx-1 italic text-[var(--ink)]">@</span> <span className="font-semibold text-[var(--ink)]">University of Cincinnati</span></span>
              <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--muted)]">
                <span className="inline-flex items-center">{ICONS.cincinnati && <span aria-hidden className="inline-block h-4 mr-1.5 [&>svg]:h-full [&>svg]:w-auto" dangerouslySetInnerHTML={{ __html: ICONS.cincinnati }} />}Cincinnati, OH</span>
                <span className="inline-flex items-center gap-1.5"><Cap />GPA 3.7</span>
                <span className="inline-flex items-center gap-1.5"><Ribbon />Dean&apos;s List</span>
              </span>
            </span>
          </div>
          {/* from graduation: the student address at commencement, and on campus in cap and gown */}
          <div className="mt-5 mr-indent pb-1 flex flex-wrap gap-2.5">
            <img src={uc} alt="Giving the student address at commencement" loading="lazy" className="h-[4.25rem] md:h-[4.75rem] aspect-[16/10] rounded-[10px] object-cover" />
            <img src={ucGrad} alt="In cap and gown on campus" loading="lazy" className="h-[4.25rem] md:h-[4.75rem] aspect-[16/10] rounded-[10px] object-cover object-[50%_72%]" />
          </div>
        </div>
      </Section>

      <Section title="Experience" col="4 / span 8">
        <ol className="mr-rows">{experience.map((e) => <Role key={e.company} e={e} />)}</ol>
      </Section>

      <Section title="Toolbox" col="4 / span 8">
        {/* the dev tools, then the AI tools on a row of their own */}
        {[TOOLS, AI_TOOLS].map((set, k) => (
          <ul key={k} className={`flex flex-wrap gap-2.5 ${k ? "mt-2.5" : ""}`}>
            {set.map(([name, src]) => (
              <li key={name} title={name}>
                <span className="mr-logo w-11 h-11 rounded-[12px] bg-white flex items-center justify-center">
                  <img src={src} alt={name} className="w-[60%] h-[60%] object-contain" />
                </span>
              </li>
            ))}
          </ul>
        ))}
      </Section>

      <PageFoot />
    </main>
  );
}
