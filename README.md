# Akshat Mehra — Portfolio

A single-page portfolio for a DevOps engineer: near-black wine-red editorial
design, a live 3D DevSecOps particle sphere in the hero, and a draggable 3D
skills gallery. Built with React, Vite, TypeScript, Tailwind CSS, `motion`,
three.js and React Three Fiber.

**Live target:** <https://akshat831mehra.github.io>

---

## Run it locally

```bash
npm install
npm run dev
```

The dev server prints a local URL (usually <http://localhost:5173>).

```bash
npm run typecheck   # TypeScript, no emit
npm run build       # typecheck + production build into dist/
npm run preview     # serve the production build
```

Node 20+ is recommended (the deploy workflow uses Node 22).

---

## What is where

| Path | Purpose |
| --- | --- |
| `src/data/content.ts` | **All copy and data** — profile, experience, projects, incident, education, certifications, lifecycle stages, 31 showcase tools and skill groups. |
| `src/data/logos.ts` | Brand SVG paths used by the logo renderer. |
| `src/components/Hero.tsx` | Hero copy, CTAs, copyable command and the lazy hero canvas. |
| `src/components/HeroSphere.tsx` | Fibonacci particle sphere, lifecycle markers, stage selector and tooltip panel. |
| `src/components/SkillsGallery.tsx` | Draggable 3D skills gallery (SPHERE / HELIX / BARREL / RING), FX toggle and selection panel. |
| `src/components/Logo.tsx` | Renders a brand icon, or a generic line icon for cloud services without an official mark. |
| `src/components/ui/` | Reveal/stagger primitives, magnetic buttons, section heading, icons and scroll progress. |
| `src/styles.css` | Theme tokens, buttons, cards, glow and skeleton styles. |
| `tailwind.config.js` | Wine palette, type scale, shadows and keyframes. |
| `public/` | Favicon, OG image, fallback illustrations, robots.txt. |
| `.github/workflows/deploy.yml` | Builds and publishes `dist/` to GitHub Pages. |

### Edit the content

Everything user-facing is in `src/data/content.ts`:

- `pitch`, `about`, `aboutLong`, `workingStyle`, `quickFacts`
- `experience` (Zentek Infosoft, Emizen Tech)
- `projects` and `incident`
- `education`, `certifications`
- `lifecycleNodes` (the nine hero stages and their tool lists)
- `showcaseTools` / `content.skills` (the gallery and the full grouped list)

Keep dates, metrics and claims factual — the current copy uses the supplied
`70%` provisioning reduction, `40%` faster deployments and the production
incident exactly as provided.

If you add or remove showcase tools, keep `showcaseOrder` and `toolLogos` in
sync. The mobile gallery uses a curated subset defined by `MOBILE_TOOLS` in
`src/components/SkillsGallery.tsx`.

---

## Design notes

- Palette: background `#0d0a0b` → `#120b0d`, surface `#1a1013`, wine `#722F37`,
  highlight `#B23A48`, rose `#E8A3AD`, text `#F3EDEE`, muted `#A89A9D`.
- Type: Inter for display/UI, DM Mono for labels and code.
- Motion: scroll reveals with `[0.22, 1, 0.36, 1]`, staggered children,
  magnetic CTAs, nav underlines, smooth anchor scroll and a wine progress bar.
- The hero sphere uses a Fibonacci distribution with additive points, shimmer,
  drag inertia and a travelling pulse. `SECURE` sits at the centre because it
  spans the whole loop.
- The gallery projects a real 3D layout onto accessible DOM buttons each frame
  (rather than CSS3D-transformed HTML), so labels stay crisp and clicks remain
  reliable on mobile. Far cards are scaled, blurred and dimmed; drag applies
  inertia; selecting a card brings it to the front.
- Adaptive quality: particle count and DPR adapt to the device, the hero stops
  when off-screen or the tab is hidden, and the mobile gallery shows fewer
  cards. DPR is capped at 2 on desktop and 1.5 on mobile.
- Fallbacks: when WebGL is unavailable or `prefers-reduced-motion` is set, the
  canvases are replaced with static artwork (`public/hero-fallback.svg`,
  `public/skills-fallback.svg`) and the full skills list stays readable.

---

## Placeholders to replace

- **Resume:** the Download Resume buttons point to `/resume.pdf`. A one-page PDF
  generated from the content in `content.ts` is included so the CTA works;
  **replace `public/resume.pdf` with the latest real resume before publishing.**
- **Project links:** `projects[].github` is currently `#` for both projects, so
  the cards show “Repository link coming soon”. Add the real repository URLs in
  `src/data/content.ts`.
- **OG image:** `public/og-image.png` is a 1200×630 placeholder built from the
  wine theme. Swap it if you want a different social preview.
- **LinkedIn:** `linkedinUrl` and the displayed `in/akshat-mehra` label in
  `src/components/Contact.tsx` should match the final profile slug.

---

## Deploy to GitHub Pages

This is configured for the **user site** repository
`Akshat831mehra.github.io`, which is served from `/`. `vite.config.ts` therefore
sets `base: "/"`.

1. Create the repository `Akshat831mehra.github.io` on GitHub.
2. Push this project to `main`.
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. The workflow runs on every push to `main` and publishes `dist/`.

If you instead deploy to a project page such as
`https://akshat831mehra.github.io/portfolio/`, change `base` in
`vite.config.ts` to `"/portfolio/"` and update the absolute URLs in
`index.html` (`og:image`, canonical and JSON-LD) to include the subpath.

The build is a static site. `public/.nojekyll` is included so GitHub Pages
serves Vite's hashed asset files unchanged.

---

## Accessibility & performance

- Semantic landmarks, skip link, visible focus states, keyboard-operable stage
  selector and gallery cards, `aria-pressed`/`aria-current` on stateful controls.
- Decorative canvases are `aria-hidden`; every tool is also available in the
  grouped text list below the gallery.
- Lazy-loaded 3D chunks behind `Suspense` skeletons; no layout shift while they
  load.
- `prefers-reduced-motion` switches off the canvases and the marquee.
- Tested at 390 px and 1440 px; the layout is fluid from 360 px to 1920 px.
