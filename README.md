# ForgeKit

> **500+ tools, forged in your browser.**

**ForgeKit** is a fast, privacy-first suite of **610 free browser utilities** that run 100% client-side with zero backend, wrapped in a **Liquid Glass** transparent UI and packaged as an offline-ready PWA.

---

## Key Features

- **610 Working Browser Tools** across 7 categories — no uploads, no tracking, no server latency.
- **Liquid Glass Design System**: Frosted translucent `.glass` surfaces, animated drifting color blobs (`#38bdf8`, `#a855f7`, `#f472b6`), specular top highlights, dark/light theme toggle (`prefers-color-scheme` + `localStorage`), and `prefers-reduced-motion` support.
- **Instant `Ctrl+K` / `Cmd+K` Command Palette**: Fuzzy search powered by **Fuse.js** over tool names, aliases, and tags with full keyboard navigation (`↑`, `↓`, `Enter`, `Esc`).
- **Favorites, Recents & Shareable URLs**: Pin tools to Favorites, track Recently Opened tools (with one-click Clear Recents), and share pre-filled tool state via URL query parameters.
- **SEO & PWA Ready**: Dynamic `<title>`, Open Graph, and canonical metadata (`useSeoMeta`), auto-generated **618-URL `public/sitemap.xml`** (`1` home + `7` categories + `610` tools), `public/robots.txt`, and `vite-plugin-pwa` offline precaching.
- **Accessible & Mobile-First**: Keyboard skip link (`#main-content`), `:focus-visible` rings, desktop glass sidebar, mobile bottom glass tab bar, `44×44px` touch targets, and paginated category grids.

---

## Architecture Overview

Instead of maintaining 610 separate components, ForgeKit uses **7 reusable, `React.lazy`-loaded engines** paired with **7 declarative JSON registries**:

| Category Registry | Tools | Lazy Engine | Key Capabilities |
| --- | ---: | --- | --- |
| `src/registry/converters.json` | 152 | `ConversionEngine` | Linear, affine (temperature/shoe/ring), inverse (`L/100km`), number base, Roman numerals, All-Units table |
| `src/registry/calculators.json` | 154 | `FormulaEngine` | EMI, SIP, Compound Interest, GST, BMI + CSP-safe `custom` expression evaluator, SVG breakdown & schedules |
| `src/registry/text.json` | 90 | `TextEngine` | Live stats, case presets, LCS line diff, dedupe/sort, slugify, find/replace, Markdown→HTML, cleaners |
| `src/registry/developer.json` | 82 | `CodecEngine` | JSON format/minify/validate, Base64/URL/HTML codecs, JWT decoder, Regex tester, UUID v4, Web Crypto hashes |
| `src/registry/image-pdf.json` | 57 | `CanvasPdfEngine` | Canvas WebP/PNG/JPG compress & resize, Image→Base64, QR codes (`qrcode`), PDF merge/split (`pdf-lib`) |
| `src/registry/visual.json` | 43 | `VisualEngine` | HEX/RGB/HSL/OKLCH converter, WCAG contrast checker, gradients, Liquid Glass, shadows, `clamp()`, filters |
| `src/registry/date-everyday.json` | 32 | `DateUtilityEngine` | World Clock, Age, Date Diff, Date Math, Pomodoro, Countdown, Stopwatch, secure passwords, randomizers |

### Code-Splitting & Heavy Library Isolation
- `src/components/EngineMount.tsx` lazy-loads each of the 7 engines via `React.lazy` + `<Suspense>`.
- `pdf-lib` and `qrcode` are dynamically imported (`await import('pdf-lib')`, `await import('qrcode')`) inside `CanvasPdfEngine` handlers so they are never bundled into the initial page load.
- `vite.config.ts` splits React/Router/Fuse/Lucide into `vendor` and splits each category JSON into its own `registry-*` chunk.

---

## Tech Stack

- **Framework**: React 18, TypeScript, Vite 6
- **Styling & Icons**: Tailwind CSS, custom Liquid Glass CSS tokens (`src/styles/glass.css`), Lucide React
- **Routing & Search**: React Router v6, Fuse.js
- **Client-Side Media**: HTML5 Canvas, `pdf-lib`, `qrcode`
- **PWA & Testing**: `vite-plugin-pwa` (Workbox), Vitest

---

## How to Add a New Tool in 60 Seconds

Adding a tool requires **no new React components or routes**. Drop a single JSON object into the matching file under `src/registry/` (for example, `src/registry/calculators.json`):

```json
{
  "id": "rule-of-72-custom",
  "name": "Rule of 72 Doubling Calculator",
  "slug": "rule-of-72-custom",
  "category": "calculators",
  "engine": "formula",
  "description": "Estimate how many years it takes to double an investment at a given annual return.",
  "tags": ["finance", "investing", "rule of 72", "compounding"],
  "aliases": ["doubling time", "72 rule"],
  "icon": "TrendingUp",
  "popular": false,
  "config": {
    "formula": "custom",
    "customTitle": "Years to Double",
    "customUnit": "years",
    "customExpression": "72 / rate",
    "fields": [
      {
        "id": "rate",
        "label": "Annual Return Rate",
        "type": "number",
        "defaultValue": 12,
        "min": 0.1,
        "max": 100,
        "step": 0.5,
        "suffix": "%"
      }
    ]
  },
  "seo": {
    "title": "Rule of 72 Doubling Calculator – ForgeKit",
    "description": "Calculate investment doubling time in years using the Rule of 72 in your browser."
  }
}
```

Once added, `src/registry/index.ts`, Fuse.js `Ctrl+K` search, `/tool/:slug` routing, `scripts/generate-sitemap.mjs`, and `src/__tests__/registry.test.ts` pick it up automatically.

*(If you regenerate the default registries via `scripts/generate-registries.mjs`, add your entry there or append directly to the target JSON file.)*

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run the Vitest unit & registry accuracy suite
npm test

# 4. Generate sitemap.xml, typecheck, and build production bundle
npm run build

# 5. Preview the production build locally
npm run preview
```

---

## Deploy to Vercel

`vercel.json` is pre-configured with client-side SPA rewrites (`/(.*) -> /index.html`).

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new) (or run `npx vercel` from the project root).
3. Keep the default Vite settings:
   - **Build Command**: `npm run build` *(automatically runs `prebuild` to generate `public/sitemap.xml`, then `tsc -b && vite build`)*
   - **Output Directory**: `dist`
4. Deploy — your 610-tool PWA is live with zero backend configuration.
