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
| `src/components/Hero.tsx` | Content-driven hero, CTAs, copyable command and the lazy hero canvas. |
| `src/components/HeroSphere.tsx` | Fibonacci particle sphere, lifecycle markers, stage selector and tooltip panel. |
| `src/components/SkillsGallery.tsx` | Draggable 3D skills gallery (SPHERE / HELIX / BARREL / RING), FX toggle and selection panel. |
| `src/components/Logo.tsx` | Renders a brand icon, or a generic line icon for cloud services without an official mark. |
| `src/components/ui/` | Reveal/stagger primitives, magnetic buttons, section heading, icons and scroll progress. |
| `src/styles.css` | Theme tokens, buttons, cards, glow and skeleton styles. |
| `tailwind.config.js` | Wine palette, type scale, shadows and keyframes. |
| `public/` | Favicon, OG image, fallback illustrations, robots.txt. |
| `.github/workflows/deploy.yml` | Builds and publishes `dist/` to GitHub Pages. |

### Edit the content

**Edit `src/data/content.ts`. Run `npm run dev` while editing, or run
`npm run build` to rebuild.** No component changes are needed.

Built-in page copy and data include:

- `site`, `name`, `role`, `location`, `email`, `hero`, `pitch`
- `headings` for every built-in section
- `about`, `aboutLong`, `workingStyle`, `quickFacts`
- `experience` (Zentek Infosoft, Emizen Tech)
- `projects`, `projectsUi`, `incident`
- `education`, `certifications`, `credentialsUi`
- `contactForm`, `contactChannels`, `contactLocation`, `contactFootnote`
- `footer`, `navigation`
- `lifecycleNodes` (the nine hero stages and their tool lists)
- `showcaseTools` / `content.skills` (the gallery and full grouped list)
- `extraSections`

#### Add a new section

Add an object to `extraSections`. A complete example:

```ts
{
  id: "writing",                 // unique URL anchor
  after: "projects",             // home | about | experience | projects |
                                 // skills | credentials | contact
  nav: "Writing",                // optional navigation label
  kicker: "Writing — 07",
  title: "Notes from",
  titleMuted: "production.",     // optional second line
  description: "Short write-ups on the failures that taught me the most.",
  paragraphs: ["First paragraph…", "Second paragraph…"],
  items: [
    { title: "Zero-downtime rollbacks", meta: "Kubernetes", body: "…" },
  ],
  links: [{ label: "Read on Medium", href: "https://medium.com/@you" }],
}
```

Every field except `id`, `kicker`, and `title` is optional. `paragraphs`,
`items`, and `links` can be used together or separately. Save, then run
`npm run dev`, or run `npm run build`. Removing an object removes its rendered
section and navigation link. Omit `after` to place the section before Contact;
omit `nav` to keep it out of navigation.

Keep dates, metrics and claims factual — the current copy uses the supplied
`70%` provisioning reduction, `40%` faster deployments and the production
incident exactly as provided.

If you add or remove showcase tools, keep `showcaseOrder` and `toolLogos` in
sync. The mobile gallery uses a curated subset defined by `MOBILE_TOOLS` in
`src/components/SkillsGallery.tsx`. Page metadata (title, description, social
cards and JSON-LD) lives in `index.html`.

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
- The gallery projects real layouts onto accessible DOM buttons each frame
  (rather than CSS3D-transformed HTML), so labels stay crisp and clicks remain
  reliable on mobile. Far cards are scaled, blurred and dimmed in 3D layouts;
  drag applies persistent two-axis rotation plus inertia with no snap-back or
  auto-recentering. Selecting a card opens its category panel. **RING** is a
  motion.dev-style Ferris wheel: a large vertical wheel centered below the
  stage, a wide shallow top arc, full-size sharp cards, in-plane tilt,
  continuous auto-rotation, inertia, endless wrapping, and click-to-front.
  Cards render within ±70° of the top and fade at the edges; FX adds light
  blur/reduced brightness away from the top. Horizontal drag, swipe,
  wheel/trackpad scroll, click snap, and Arrow keys spin it. All cards use
  `translate3d + rotate + scale`, with no 3D/skew transforms.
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
- **OG image:** `public/og-image.png` is a 1200×630 placeholder built from the
  wine theme. Swap it if you want a different social preview.
- **Project links:** set `projects[].github` in `src/data/content.ts` to the real
  repository URLs before publishing; both are currently `#`, so the cards show
  “Repository link coming soon”.

---

## Contact form delivery — Google Apps Script + Google Sheets

The React form sends JSON `{ "name", "email", "message" }` with:

```http
Content-Type: text/plain;charset=utf-8
```

`text/plain` avoids an Apps Script CORS preflight. Success requires response
JSON containing `{ "ok": true }`; `{ "ok": false, "error": "..." }`, invalid
JSON, network failures, or `ok` omitted are shown as errors. The existing
rendered form and error/`mailto` fallback are unchanged. Loading, sent, and
error states remain available.

### Backend source

- **`apps-script/Code.gs`** — copy its contents into a Google Apps Script
  project bound to a Google Sheet, replacing the bound project's `Code.gs`.
  No npm package or server secret is required.
- **Sheet:** the bound spreadsheet can start empty. `Submissions` is created
  automatically, with headers **Timestamp, Name, Email, Message**; headers are
  also inserted if missing. Rows are appended with a timestamp and sanitized
  cells. Values beginning `=`, `+`, `-`, or `@` are prefixed with `'` to prevent
  formula injection.
- **Validation:** name is required and at most **100** characters; email must be
  valid and at most **200**; message must contain **10–4000** characters.
- **Concurrency:** `LockService.getScriptLock()` serializes append + CSV rebuild
  + notification, releasing the lock afterward.
- **One rebuilt CSV:** `portfolio-contacts.csv` is created in your Google
  Drive once. Its Drive file ID is stored in Script Property
  **`PORTFOLIO_CONTACTS_FILE_ID`**, reused, and overwritten; it is never
  duplicated. Contents include a **UTF-8 BOM**, `\r\n` rows, proper quoting,
  escaped double quotes, embedded commas/newlines, and escaped formula-cell
  prefixes. Leave `PORTFOLIO_CONTACTS_FILE_ID` unset initially; on the first
  successful row, an existing same-name file is adopted or one file is created
  and its ID is saved. The script also rebuilds the CSV from all `Submissions`
  rows after every new row. (Rebuilding this output does not rebuild any other
  file.)
- **Notification:** `MailApp.sendEmail()` emails **`NOTIFY_EMAIL`** a copy of
  the new message, including name, email, received timestamp, body, sender as
  **`replyTo`**, and the updated `portfolio-contacts.csv` attachment.
- **Email failure:** a saved sheet row and rebuilt CSV are retained; the error
  is logged. The post-row email attempt does not roll back the submission.

### Script Properties

In **Apps Script → Project Settings → Script Properties**, add:

```text
NOTIFY_EMAIL=akshatmehra831@gmail.com
```

Leave `PORTFOLIO_CONTACTS_FILE_ID` unset on first run; the script writes it.
You can inspect it later to confirm all submissions share one Drive file.

### Deploy the web app

1. Create a Google Sheet (for example `Portfolio Contacts`); a `Submissions`
   tab is not required. **Extensions → Apps Script**.
2. Replace bound `Code.gs` with `apps-script/Code.gs`. Run `getSubmissionsSheet_`
   or make the first test submission, and approve requested **Spreadsheet**,
   **Drive**, and **Mail** permissions for the Google account running it.
3. **Deploy → New deployment**, type **Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` / `Anyone, even anonymous`, as permitted by
     your Workspace; the public portfolio must be able to call it.
   - Copy the **`/exec`** web-app URL, not the **`/dev`** test URL.
4. **Redeploy a new version** after editing `Code.gs`. Apps Script web apps do
   not serve edits to existing deployments until redeployed.

### Frontend environment

Copy `.env.example` to **`.env.local`**, then set:

```bash
VITE_CONTACT_ENDPOINT=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

Restart `npm run dev`, or rebuild for GitHub Pages:

```bash
npm run build
```

For hosted builds (including GitHub Actions), set `VITE_CONTACT_ENDPOINT` as a
build-time environment variable. It is inlined by Vite at **build time**; setting
it only at runtime on GitHub Pages has no effect. The URL itself need not be
secret, but no Apps Script authorization token or other provider secret should
be committed. Do not push or commit local `.env*.local`, `.env`, or private
credentials. The frontend requires no `_replyto`, `_subject`, Netlify, or
FormSubmit fields; `replyTo` is set server-side to the validated sender.

### Contact testing

Submit a message containing **10–4000** characters. Check `Submissions`, the
single `portfolio-contacts.csv`, `PORTFOLIO_CONTACTS_FILE_ID`, and
`NOTIFY_EMAIL`. Check received mail, CSV attachment, `replyTo`, `ok`, and Apps
Script execution logs. A test submission writes a real sheet row and sends real
mail; remove test rows or rebuild the CSV if you do not want them retained.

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
