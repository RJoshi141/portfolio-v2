<div align="center">
  <img src="public/logo.png" alt="Logo" width="100" />
  <h1>Ritika's Portfolio</h1>
  <p>A work-first portfolio: case studies told as one continuous scroll, real screen recordings in device frames, and a few small games along the way.</p>

  <a href="https://rjoshi141.github.io/portfolio-v2/">rjoshi141.github.io/portfolio-v2</a>
  <br /><br />

  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/GSAP-0AE448?style=flat-square&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=githubpages&logoColor=white" alt="GitHub Pages" />
</div>

## Screens

<div align="center">
  <img src="docs/screenshots/mac-work.png" alt="Work page in a MacBook frame" width="49%" />
  <img src="docs/screenshots/mac-about.png" alt="About page in a MacBook frame" width="49%" />
  <br /><br />
  <img src="docs/screenshots/iphone-home.png" alt="Home page in an iPhone frame" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/iphone-utter.png" alt="Utter case study in an iPhone frame" width="240" />
</div>

## What this is

The source for my personal site. Everything is custom built: no templates and no component library for layout. The design is quiet and typographic (one typeface, Inter, in one narrow column), with light and dark themes, sound effects you can turn off, and motion that respects reduced-motion settings.

## Pages

| Page | Route | What's on it |
| --- | --- | --- |
| **About** | `#/about` | The landing page. A short intro, selected work, what shaped me, writing, an "Off the clock" board with photos and what I'm reading, and a game of Connect Four against Pip |
| **Work** | `#/work` | Every project, as a grid of cards or a list of spec sheets with screens, plus my GitHub contribution graph |
| **Case study** | `#/work/:slug` | Most projects scroll as one continuous story (`CaseDrop.jsx`); the rest use the chaptered layout (`Case.jsx`) |
| **Resume** | `#/resume` | Education, experience and toolbox, with the resume downloadable as PDF, Word, plain text or a zipped webpage |
| **Contact** | `#/contact` | A Book a call button and an email that drafts itself for the reason you pick (`#/contact/hiring` links straight to one) |

Pages slide in from the right, and a dock along the bottom moves between them.

## Case studies

Joydrop, Utter, Layer, Bound, Even, CellScope, Zoomies and an iPhone Duo study, among others. All of them come from one file, `src/revamp/data/projects.js`. Projects with `drop: true` use the continuous-scroll layout, where headings fall in letter by letter, paragraphs line by line, and pictures open like a blind being pulled down. A case study can mix:

- **Device demos:** iPhone, Apple Watch and MacBook frames, each with a looping screen recording fitted to the frame's screen
- **Design decisions:** the options I considered, with the one I picked and why
- **Before and after rows, code steps, design panels** (swatches, type, sprite sheets) and **results**

## Notable features

**Pip, the glass bot:** a small 3D bot (React Three Fiber) floats along the bottom of the page on wider screens, follows your cursor and answers questions about me, my projects and how to reach me. Its knowledge comes from the same data files as the case studies. It answers locally by default; set `VITE_BOT_URL` to the Cloudflare Worker in `bot-worker/` to have Claude write the answers.

**Book a call in place:** every "Book a call" link opens Calendly in a card over the page instead of a new tab.

**Name loader:** my initials open into my full name while the site loads.

**Games:** Connect Four against Pip on the About page. Air Hockey and Ink Drops are in `src/next/` too; Ink Drops can pin pictures to a shared wall through the worker in `ink-worker/`.

**GitHub graph:** `scripts/github-graph.mjs` saves my contribution graph before every build, so the Work page draws it in the site's own greys without calling GitHub from the browser.

**Smooth scroll:** Lenis drives the scrolling and GSAP (ScrollTrigger and SplitText) the scroll-linked motion.

## Tech stack

| Layer | Tech |
| --- | --- |
| Framework | React 19 + Vite |
| Styling | Tailwind CSS and one stylesheet, `src/next/next.css` |
| Motion | GSAP (ScrollTrigger, SplitText), Lenis, Framer Motion for the lightbox |
| 3D | Three.js, React Three Fiber, Drei |
| Backend (optional) | Cloudflare Workers: `bot-worker` (Claude answers for Pip), `ink-worker` (Ink Drops wall, Workers KV) |
| Media | ffmpeg-compressed MP4 loops with first-frame posters |
| Deployment | GitHub Pages via `gh-pages` |

## Getting started

```bash
# install dependencies
npm install

# start the dev server
npm run dev

# production build (refreshes the GitHub graph first)
npm run build

# build and publish to GitHub Pages
npm run deploy
```

### Environment variables

All optional. Put them in `.env.local`.

| Variable | What it does |
| --- | --- |
| `VITE_BOT_URL` | URL of `bot-worker`, so Pip answers with Claude instead of its built-in matcher |
| `VITE_INK_URL` | URL of `ink-worker`, for the shared Ink Drops wall |
| `VITE_FORM_ENDPOINT` | A Formspree or Web3Forms endpoint for the Contact form; without it, sending opens the visitor's mail app |

Each worker's setup steps are in the comments at the top of its `worker.js`.

## Repo structure

```
index.html                # mounts src/next/main.jsx
src/
├── next/                 # the site
│   ├── NextApp.jsx       # routes, page transitions, dock, theme and footer
│   ├── pages/            # About, Work, Case, CaseDrop, Resume, Contact
│   ├── bot/              # Pip: the 3D scene, face and answers (brain.js)
│   ├── motion.js         # GSAP setup and shared animations
│   ├── shared.jsx        # small shared pieces (devices, clips, rolls, clock)
│   ├── Booking.jsx       # the in-page Calendly card
│   ├── NameLoader.jsx    # the loading screen
│   ├── ConnectFour.jsx, AirHockey.jsx, InkDrops.jsx
│   ├── GithubGraph.jsx   # reads data/github.json
│   ├── sound.js          # sound effects
│   └── next.css          # all the site's styles
├── revamp/
│   ├── data/
│   │   ├── projects.js   # every project and case study
│   │   └── content.js    # experience, writing, socials, Calendly link
│   ├── components/       # case study extras and the lightbox
│   └── pages/            # case study pieces reused by the current pages
└── assets/               # logos, gallery photos, sounds, case study media
public/                   # Resume (pdf, docx, txt, zip), favicons
scripts/github-graph.mjs  # saves the GitHub contribution graph
bot-worker/               # Cloudflare Worker: Claude answers for Pip
ink-worker/               # Cloudflare Worker: the Ink Drops wall
docs/screenshots/         # images for this README
```

## Adding a project

Add an entry to `src/revamp/data/projects.js` with a `slug`, `name`, `tagline`, `tags` and a card image (`frame`) or a `cardDemo`. Give it `sections` for a full case study (add `drop: true` for the continuous-scroll layout), or a `link` to send the card straight to an external site. Put its media in `src/assets/case-studies/<slug>/`.
