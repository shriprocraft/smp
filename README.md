# SMP INNOVATIONS — landing page

Static, dependency-free site (HTML + CSS + vanilla JS). Upload the folder to any host
(cPanel/Apache, Netlify, Vercel, Cloudflare Pages, GitHub Pages).

## Before going live — required

| # | Task | Where |
|---|------|-------|
| 1 | **Set the real domain.** Replace every `https://www.example.com` with the production domain (e.g. find/replace across the folder). | `index.html`, `robots.txt`, `sitemap.xml` |
| 2 | **Open Graph image.** A branded 1200×630 card is included at `images/og-smp-innovations-coimbatore.jpg`. Optionally replace it with a real studio photo at the same filename and size. | `images/` |
| 3 | **Add real portfolio work.** Instructions are at the top of the file. Until then each category shows a "Request samples on WhatsApp" tile; no projects are faked. | `js/portfolio.js` |
| 4 | **Choose where form enquiries go.** With `FORM_ENDPOINT` empty, the form validates and then opens WhatsApp with the enquiry pre-filled. To receive email instead, create a Formspree/Web3Forms/Getform endpoint and paste its URL. | `js/main.js` → `CONFIG.FORM_ENDPOINT` |
| 5 | **Replace the map embed (important).** Google doesn't match the address text "111-C Advocate Building…" to an exact pin, so the embed currently shows a general Coimbatore view. Open the business on Google Maps → Share → Embed a map, and paste that URL into the iframe's `data-src`. Also check that the "Get Directions" links end at the right place. | `index.html` → `#map-iframe` |
| 6 | **Social links.** Add them to the footer and to the Organization `sameAs` array in the JSON-LD only when real profiles exist. | `index.html` |

## Updating CSS/JS

After editing `css/styles.css` or the JS files, bump the `?v=` number on their links in `index.html` (and `404.html`) so browsers load the new version instead of a cached copy.

## Brand colours

The site uses only the official SMP INNOVATIONS palette, defined once at the top of `css/styles.css`:

| Token | Colour | Used for |
|---|---|---|
| `--red` | #E02128 | Primary buttons, highlights, icons, active navigation, key headings, accents |
| `--white` | #FFFFFF | Main background, text on red |
| `--text` | #171717 | Body text and headings; footer background |
| `--text-2` | #666666 | Secondary text |
| `--light` | #F7F7F7 | Alternate sections and cards |
| `--line` | #EAEAEA | Borders and dividers |

Buttons: **primary** = red background + white text (inverts to white/red on hover); **secondary** = white background + red border and text (fills red on hover).
To adjust the brand later, change these six variables; the illustrations in `index.html` use the same hex values.

## Design system (Baseline template)

The layout, typography (Onest), spacing and motion follow the GetLayers "Baseline" template; colours follow the SMP brand palette above.
All content and features are SMP INNOVATIONS' own.

- **Adaptive sizing:** the root font size scales with the viewport (1rem = 16px at 1920 / 1440 / 1024 / 360px widths),
  so the whole page stays proportional. Above 1920px, `js/main.js` scales it up.
- **Smooth scroll:** [Lenis](https://github.com/darkroomengineering/lenis) is loaded through the import map in `<head>`.
  If the CDN is unreachable, the site falls back to native scrolling.
- **Motion:** a small spring engine in `js/main.js` drives the loader, word and line reveals, in-view rise-ins, hover
  springs (off at 768px and below), parallax, the hero service slider, the About carousel, the menu and the quote modal.
  `prefers-reduced-motion` is respected.
- **Quote modal:** every "Get a Free Quote" button opens a modal. The same enquiry form (from the Contact section) moves
  into it, so there is one form with one set of validation and delivery logic.
- **Hero image:** `images/hero/smp-innovations-hero-coimbatore-{768,1280,1920,2560}` in AVIF + WebP (JPEG fallback at
  1280/1920), cropped from the supplied 6000×4000 PNG (letterbox bars removed, 16 MB → 30–190 KB). To swap it, export new files
  at the same names; the crop focus is set by `object-position` on `.hero-img` in `css/styles.css`.
- **Logo:** `images/brand/` holds transparent versions keyed from the supplied logo JPEG, in brand red (#E02128) and
  white: `logo-full-*` (with the INNOVATIONS bar: loader and footer) and `logo-mark-*` (emblem only, used beside the
  "SMP INNOVATIONS" text in the header, sticky bar, menu and 404, where the bar lettering would be too small to read).
  Favicons and app icons (`favicon-32.png`, `apple-touch-icon.png`, `icon-192/512.png`) are made from the emblem.
  For the sharpest print and large-screen use, ask the designer for the original vector (SVG/AI/PDF) logo.
- **Generated photography:** `images/generated/` holds AI-generated images (Figma AI, gpt-image-2.5), each as
  AVIF + WebP at 768/1280px: `about-creative-studio` (About card), six service images (`graphic-design-services`,
  `professional-printing`, `video-editing-studio`, `product-photography`, `photo-restoration`, `ecommerce-creative`)
  in the service panels, six `portfolio-*` category visuals listed in `js/portfolio.js`, the "Everything Your Brand
  Needs" visuals (`why-design-print-proof`, `why-photo-video-shoot` portrait cards at 600/960px and the
  `why-colour-swatches` icon at 256/512px) and eight `industry-*` photos in the Industries cards (24 images in total). The portfolio visuals show
  the style of each category and name no clients — replace them with real project work when available. The source
  images are also kept in the Figma file "SMP Innovations – Website Images".
- **Other images:** service illustrations are inline SVG; the template's demo tennis photos are **not** used.
- **Previous design:** the earlier version is kept in `_previous-design/` (blocked in `robots.txt`). Delete the folder
  once you're happy with the new design.

## Analytics

Install GA4 (gtag) or Google Tag Manager in `<head>`. The site already sends these events
to `gtag()` or `dataLayer` automatically when present:

`phone_click`, `whatsapp_click`, `quote_click`, `directions_click`, `service_cta_click`,
`enquiry_submit`, `service_open`, `portfolio_filter`, `portfolio_open`, `portfolio_sample_request`
(each with a `label` showing where on the page it happened).

Mark `phone_click`, `whatsapp_click` and `enquiry_submit` as key events (conversions) in GA4.

## SEO checklist (included)

- Title, meta description, canonical, Open Graph and Twitter Card tags
- One H1, H2 per section, H3 for services, benefits, industries, steps
- JSON-LD `@graph`: Organization, LocalBusiness (ProfessionalService), WebSite, 6 × Service, FAQPage.
  It has no ratings, reviews, opening hours, coordinates, prices or social profiles, because none were supplied.
  BreadcrumbList was left out on purpose: a single-page site has no breadcrumb trail, and a one-item list gives no benefit.
- `robots.txt`, `sitemap.xml`, `404.html` (+ `.htaccess` for Apache hosts; on Netlify/Vercel a root `404.html` is used automatically)
- Lazy-loaded map and portfolio images; all illustrations are inline SVG (no image weight)
- Add portfolio photos as **WebP** (or AVIF), ~1200px wide, descriptive filenames

## After launch

1. Add the domain to Google Search Console, verify, and submit `sitemap.xml`.
2. Test with Google's Rich Results Test and PageSpeed Insights.
3. Follow `docs/google-business-profile.md`.
