<div align="center">
  <img src="docs/me.png" alt="Ritika Joshi" width="96" />
  <h1>Ritika's Portfolio</h1>
  <p>My personal site: case studies, a resume, and a few small games. Custom built, no templates.</p>
  <a href="https://rjoshi141.github.io/portfolio-v2/">rjoshi141.github.io/portfolio-v2</a>
</div>

<br />

<div align="center">
  <img src="docs/screenshots/about.jpg" alt="About page" width="49%" />
  <img src="docs/screenshots/work.jpg" alt="Work page" width="49%" />
  <img src="docs/screenshots/case-joydrop.jpg" alt="Joydrop case study" width="49%" />
  <img src="docs/screenshots/resume-dark.jpg" alt="Resume page in dark mode" width="49%" />
</div>

## Stack

React 19, Vite, Tailwind CSS, GSAP + Lenis for motion, and React Three Fiber for Pip, the little 3D bot that answers questions about me. Two optional Cloudflare Workers live in `bot-worker/` and `ink-worker/`. Deployed to GitHub Pages.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build
npm run deploy   # build and publish to GitHub Pages
```

Optional settings go in `.env.local`: `VITE_BOT_URL` (Pip answers with Claude), `VITE_INK_URL` (the Ink Drops wall) and `VITE_FORM_ENDPOINT` (the Contact form).

## Where things are

- `src/next/` is the site: `NextApp.jsx` (routes, dock, footer), `pages/`, `bot/` and `next.css`
- `src/revamp/data/projects.js` holds every project and case study; `content.js` holds experience and socials
- `src/assets/case-studies/<slug>/` holds each project's media
