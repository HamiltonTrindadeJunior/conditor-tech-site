# Conditor Tecnologia

Static site and portfolio for **Conditor Tecnologia** (Conditor Soluções Tecnológicas — São Paulo, Brazil). Built without frameworks, runtime dependencies, or external tracking APIs.

**Live (Cloud Run):** https://conditortecnologia.cloud.run *(fallback: `conditor-tech-site-i4la3cqmjq-ue.a.run.app`)*  
**GitHub Pages mirror:** https://hamiltontrindadejunior.github.io/conditor-tech-site/  
**Custom domain (staged in `CNAME.pending`):** `conditortecnologia.com.br`

## What's inside

- **Two pages:** `index.html` (service umbrella landing page, institutional film, interactive scheduling wizard, founder bio, Corus quick-guide drawer) and `servicos.html` (portfolio showcasing the Magic Bakery and Corgi Store case studies, 3D gyroscope emblem with live tilt telemetry, scroll-linked marquee, and filterable case grid).
- **Bilingual (`pt-BR` / `en-US`) & dual theme:** Dark-first (`#0B0D10` / `#E5A00D`) with light mode (`#F4F5F7` / `#835200`), synced across tabs via `localStorage` (`conditor.theme.v1`, `conditor.lang.v1`) and `<meta name="color-scheme">`.
- **Single data source:** Official Conditor contacts & social links (WhatsApp, email, Instagram, Facebook, YouTube, X, Discord, TikTok, GitHub), business hours (Mon–Fri, `08:00–18:00` `America/Sao_Paulo`), 2026–2027 Brazilian national & SP holidays, Corus prompts, and both translation dictionaries live in `assets/data.js`.
- **Local-first scheduling & QR codes:** `assets/qrcode.js` generates ISO/IEC 18004 SVG QR codes locally via DOM APIs (no `innerHTML`, no third-party QR endpoints). `assets/scheduler.js` handles calendar navigation, optional São Paulo CEP lookup via ViaCEP (strict 8-digit regex, `AbortController`, 7s timeout), editable summaries, and safe WhatsApp/email handoffs.
- **Synced gapless ambient audio:** Starts at 10% volume with a Web Audio API loop seam crossfade and shares enabled/volume state between pages via `sessionStorage`. Videos (`WebM` + `MP4`, BT.709 `yuv420p`) use `preload="none"` and bypass the service worker cache so range requests work properly.
- **Security & accessibility:** Strict meta Content-Security-Policy, HTTP security headers on Cloud Run (`server.js`), bounded input lengths, `rel="noopener noreferrer"` on all external links, skip links, `inert`-locked modal dialogs, APG tablist keyboard navigation, `prefers-reduced-motion`, `forced-colors`, print styles, and WCAG 2.2 AA contrast across both themes.

## Repository layout

```text
index.html              Landing page + inline critical CSS + JSON-LD
servicos.html           Portfolio page (labeled "Portfólio" in nav)
server.js               Zero-dependency HTTP server for Cloud Run (gzip, ETag, Range, security headers)
package.json            Node.js 22+ scripts (start, build) — no runtime dependencies
.gcloudignore           Limits Cloud Run upload to server.js, package.json, and dist/
.firebaserc             Active Google Cloud Starter Tier project binding
assets/
  data.js               Config, channels, holidays, reviews, and i18n copy
  shared.js             Shared theme/color-scheme, audio, modals, inert/tablist a11y, back-to-top, and SW helpers
  app.js                Home controller (blueprint telemetry, i18n, Corus, 3D/scroll)
  servicos.js           Portfolio controller (syncs state with home + 3D gyro/filters)
  scheduler.js          Calendar, ViaCEP coverage check, summary, and WhatsApp/QR
  qrcode.js             Zero-dependency ISO/IEC 18004 SVG QR generator
  styles.css            Core design system, view transitions, print/WHCM, and section styles
  servicos.css          Boot loader, portfolio layout, and compact footer styles
  fonts/                Local WOFF2 subsets (Sora, IBM Plex Sans, JetBrains Mono)
  img/                  SVG/PNG icons, Open Graph cover (1200x630), founder portrait, and Corus states (WebP)
  audio/                Ambient loop track (MP3)
  video/                Institutional & case-study videos (WebM/MP4) + posters
scripts/
  build.mjs             Builds ./dist with minification, content hashes, and budgets
  verify-build.mjs      Checks i18n parity, budgets, DOM safety, links, and robots mode
sw.js                   Versioned service worker (network-first HTML, precached shell)
manifest.webmanifest    PWA manifest
sitemap.xml             XML sitemap for index.html and servicos.html
CNAME.pending           Staged custom domain (only copied when --custom-domain is passed)
```

## Development & build

Requires **Node.js 22+**. No `npm install` step.

```bash
# Preview build (keeps noindex, nofollow)
node scripts/build.mjs
node scripts/verify-build.mjs

# Production build (switches robots to index, follow; omits CNAME until DNS is ready)
node scripts/build.mjs --prod
node scripts/verify-build.mjs --prod

# Serve dist/ locally with the same HTTP server used on Cloud Run
npm start

# Production build with custom domain CNAME included (for GitHub Pages DNS cutover)
node scripts/build.mjs --prod --custom-domain
node scripts/verify-build.mjs --prod --custom-domain
```

To update copy, links, business hours, holidays, or reviews, edit `assets/data.js`, rebuild, and re-run `verify-build.mjs`. Note that the three testimonials currently in `reviews` are preview placeholders and should be replaced with verified client quotes once available.

## Deployment notes

- **Google Cloud Run (`conditor-tech-site`, `us-east1`):** Runs `server.js` directly against `dist/` on the `nodejs22` base image (`--no-build`), serving `https://conditortecnologia.cloud.run` with gzip compression, `ETag`, `Cache-Control`, HTTP `206` byte-range streaming for video/audio, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- **GitHub Pages (`gh-pages`):** Continues serving `https://hamiltontrindadejunior.github.io/conditor-tech-site/` without a `CNAME` until DNS for `conditortecnologia.com.br` is configured. Since GitHub Pages does not expose custom HTTP response headers, edge headers should be configured at the DNS/CDN layer (e.g., Cloudflare) if cutting over the custom domain there.

## License

All brand assets, copy, and source code belong to **Conditor Soluções Tecnológicas**. All rights reserved.
