# Martin Cruz Presents (pitch demo)

Interactive studio demo for **Martin Cruz** ([@martincruzpresents](https://www.instagram.com/martincruzpresents/)), spun off from the LaurenPhotography template. Public site + admin PIN (any four digits) + sample contracts — all in the browser.

Read [BRAND_RESEARCH.md](BRAND_RESEARCH.md) for sourced brand notes, services, and pitch angles before showing Marty.

## Run locally

```bash
cd d:\Documents\MartinCruzPresents
python -m http.server 8000
```

Open `http://localhost:8000/` and `http://localhost:8000/admin/` in the same browser profile.

## Pitch flow

1. Show the **Studio** theme (dark, gold accent) and switch among **Events**, **Nightlife**, and **Music videos** with the demo theme switcher.
2. Open **Pricing** in admin — adjust video package rate and start a sample sale; watch the public banner update.
3. Submit an inquiry on the public site, then open the new **Lead** under **Clients** and walk through contract preview/signing.

## Customize for Marty

- **Copy & services** — `data/defaults.json` (`settings.businessName`, `packages`, `themes`).
- **About / static sections** — `index.html`.
- **Portfolio** — replace image paths in `defaults.json` themes and `assets/js/sample-photos.js`; add credits in `photo-credits.html`.
- **Contracts** — `data/contract-template.md` (sample only).

Gallery images in this pitch are **licensed stand-ins**, not Martin's Instagram frames. Swap in his exports only with permission.

## Deploy

Same static hosting model as LaurenPhotography (GitHub Pages, Cloudflare Pages, etc.). Pages include `noindex, nofollow` for private pitches until Marty approves launch.