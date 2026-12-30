# NileCore Solutions — Demo Gallery

[Live gallery](https://nilecore-solutions.github.io/demos) · [nilecore.net](https://nilecore.net) · [hello@nilecore.net](mailto:hello@nilecore.net) · [WhatsApp +20 103 9488662](https://wa.me/201039488662)

---

These are working demos of the services NileCore Solutions builds. They are public so clients, and other developers, can read the source before they commit to a project.

Each demo is a standalone page made of plain HTML, CSS and JS files. There is no npm, no build step and no framework. Open `index.html` directly in a browser, or visit the live gallery above.

---

## Why these exist

Most freelancers and small agencies show no demos at all, only claims and stock photos. NileCore only claims experience in services it can show. That means real code on GitHub that clients can click through and developers can read.

---

## Demo status

| #   | Demo                                                | Service / Package                            | Price                | Status                               |
| --- | --------------------------------------------------- | -------------------------------------------- | -------------------- | ------------------------------------ |
| 01  | [Analytics Dashboard](analytics-dashboard/)         | Included in Business & Professional packages | Custom quote         | ✅ Live                               |
| 02  | [E-Commerce Store](ecommerce-store/)                | E-Commerce add-on (20 items)                 | Price on request     | 🔜 Coming soon                       |
| 03  | [SEO Dashboard](seo-dashboard/)                     | SEO Keyword Research add-on                  | Price on request     | 🔜 Coming soon                       |
| 04  | [WhatsApp Business](whatsapp-business/)             | WhatsApp Business setup                      | Price on request     | 🔜 Coming soon                       |
| 05  | [Google Business Profile](google-business-profile/) | Google Business Profile setup                | Price on request     | 🔜 Coming soon                       |
| 06  | [Business Website](business-website/)               | Business package (5 pages)                   | From EGP 18,000      | ✅ Live                               |
| 07  | [Web App Dashboard](web-app-dashboard/)             | Custom web application                       | Quoted per project   | 🔜 Coming soon                       |
| 08  | [API Documentation](api-documentation/)             | REST API development                         | Quoted per project   | 🔜 Coming soon                       |

Each new demo replaces its "Coming soon" placeholder in [the gallery](index.html) once it is built and polished. Nothing unfinished represents NileCore publicly.

---

## Website packages

| Package      | Starting price  |
| ------------ | --------------- |
| Launch       | From EGP 9,000  |
| Business     | From EGP 18,000 |
| Professional | From EGP 35,000 |

Special offer for our first clients — ask us about it when you request the price list.

What each package, add-on, consultation service and bundle includes is on [nilecore.net](https://nilecore.net), where you can request the full price list.

---

## Repository structure

```text
demos/
  index.html                      ← gallery homepage
  README.md
  LICENSE
  .gitignore

  brand/                          ← logos, favicons, SVG sprite
    icon-color.svg / icon-white.svg
    logo-color.svg / logo-white.svg
    logo-sprites.svg              ← inline SVG sprite (CSS-variable fills, themed)
    watermark-dark.svg            ← faint mark for light backgrounds
    watermark-light.svg           ← faint mark for dark backgrounds
    favicon.ico / favicon.svg / apple-touch-icon.png / site.webmanifest / …

  styles/                         ← shared CSS
    base.css                      ← design tokens, typography, dark mode, RTL, drawer, reveal
    site.css                      ← NileCore page chrome (nav, hero, sections, CTA, footer)
    gallery.css                   ← gallery demo cards

  scripts/                        ← shared JS
    theme.js                      ← light/dark toggle (localStorage + OS preference)
    i18n.js                       ← English / Arabic switcher with RTL (shared by every page)
    drawer.js                     ← mobile side drawer (hamburger menu)
    site.js                       ← nav scroll state, scroll reveal, count-up
    redirect.js                   ← reads data-redirect on <html> and navigates (no meta refresh)
    demos.js                      ← shared DEMOS data array (gallery + coming-soon)
    gallery.js                    ← renders demo cards into #js-demos-grid
    gallery-ar.js                 ← gallery Arabic dictionary

  coming-soon/                    ← shared placeholder for unbuilt demos
    index.html / styles.css / app.js / i18n-ar.js

  business-website/               ← Demo 06 ✅ Live — Nour Dental Studio (fictional clinic, EN / AR)
    index.html                    ← Home
    services.html                 ← Services (6 expanded cards + process + FAQ)
    about.html                    ← About (story, timeline, team, values, credentials)
    case-studies.html             ← Case Studies (4 client results)
    contact.html                  ← Contact (form + map)
    styles.css                    ← all demo styles (extends base.css)
    app.js                        ← nav scroll, slider, FAQ, form validation, animations
    i18n-ar.js                    ← Arabic dictionary

  analytics-dashboard/            ← Demo 01 ✅ Live — analytics for a fictional Cairo dental clinic (EN / AR)
  ecommerce-store/                ← Demo 02 (redirect stub)
  seo-dashboard/                  ← Demo 03 (redirect stub)
  whatsapp-business/              ← Demo 04 (redirect stub)
  google-business-profile/        ← Demo 05 (redirect stub)
  web-app-dashboard/              ← Demo 07 (redirect stub)
  api-documentation/              ← Demo 08 (redirect stub)
```

Each unbuilt demo folder holds a redirect stub: a small `index.html` with a `data-redirect` attribute. `redirect.js` reads it and sends the visitor to the coming-soon page. No `<meta http-equiv="refresh">` tags are used.

---

## Tech stack

Vanilla HTML, CSS and a little JavaScript. No frameworks, no build tools, no npm. Charts are drawn with SVG and CSS, and animations use `IntersectionObserver` and `requestAnimationFrame`.

Fonts (Google Fonts): **Space Grotesk** for headings, **DM Sans** for body text, **JetBrains Mono** for code and numbers, and **Cairo** for Arabic.

---

## Standards every demo meets

- Separate HTML, CSS and JS files, with no inline styles or scripts
- The NileCore demo banner at the top of every page: _"Demo by NileCore Solutions · Senior-Led · Worldwide Delivery · All data in this demo is fictional · nilecore.net"_
- The NileCore palette (Void Black, Carbon, Nile Electric, Pharaoh Gold, Frost White, Slate) through CSS custom properties
- Light and dark mode, switched by `theme.js` and saved in `localStorage`
- Mobile responsive, tested at 375 px, 768 px and 1280 px
- Sample data that feels local: fictional Egyptian small businesses, EGP prices, Paymob, Fawry and cash on delivery where relevant
- An Arabic (RTL) toggle where it makes sense, and a prominent WhatsApp button in the website demos
- `globalThis` instead of `window` (SonarQube compliant)
- Native semantic HTML: `<ul>` / `<li>` for lists and `<hr>` for separators, with no ARIA roles standing in for built-in elements
- `defer` on all external scripts, so no JavaScript blocks rendering
- SVG logos drawn from an inline sprite (`<use href="#id">`): sharp at any DPI, with no extra file requests on `file://`
- Internal links point to `index.html` explicitly, so they work over `file://`
- Fictional data only: no real client data, no Lorem ipsum, no round numbers

---

## License

All rights reserved. See [LICENSE](LICENSE). The code is public to view and evaluate, not to reuse: copying, redistributing or adapting it into other projects needs written permission from NileCore Software Solutions. All business data shown (names, reviews, prices) is fictional.

---

© 2026 NileCore Software Solutions · [nilecore.net](https://nilecore.net)
