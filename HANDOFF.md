# Session handoff — Martin Cruz Presents demo

Use this file when opening a **new Cursor chat** on this repo (optionally with `LaurenPhotography` in the same workspace for copying patterns).

## What this is

Pitch demo for **Martin Cruz** ([@martincruzpresents](https://www.instagram.com/martincruzpresents/)), cloned from Cody’s **LaurenPhotography** static studio template (browser-only admin, contracts, pricing).

| Repo | Purpose | Live demo |
| --- | --- | --- |
| [LaurenPhotography](../LaurenPhotography/) | Renbird / Lauren — family & portrait | https://battydev.com/LaurenPhotography/ |
| **MartinCruzPresents** (this repo) | Martin — video · photo · GFX | https://battydev.com/MartinCruzPresents/ |

GitHub: https://github.com/BattyDev/MartinCruzPresents

## Brand (already researched)

Full notes: [BRAND_RESEARCH.md](BRAND_RESEARCH.md)

- Salem / North Shore · Greater Boston · international
- IG highlights → demo themes: **Studio**, **Events + Shoots**, **Nightlife**, **Music videos**
- Sample services in `data/defaults.json`: photo $200, video from $400, GFX from $100 (2018 public card — confirm with Martin)
- YouTube in bio: playlist in `index.html` footer/hero

## Already customized (vs Lauren template)

- `data/defaults.json` — business name, 4 themes, contact block, Marty gallery paths, **Custom scope** (`quoteOnly`) package
- `index.html` — cinematic hero (YouTube embed + IG reel), nightlife UI (`body.mcp-site`), inquiry contact list
- `assets/img/marty/` — IG-sourced hero + gallery (pitch only — Martin must approve)
- `assets/js/store.js` — `mcp-demo-state-v2` localStorage key
- `assets/js/themes.js` / `theme-admin.js` — default theme id `studio` (was `classic`)
- `assets/js/public.js` — brand suffix “Presents”
- `data/contract-template.md` — photo/video creator wording
- `README.md`, `SUGGESTIONS.md`

## Reuse from Lauren (when extending)

Copy patterns, not whole repo:

| Need | Lauren file |
| --- | --- |
| Seed data shape | `LaurenPhotography/data/defaults.json` |
| Public render | `LaurenPhotography/assets/js/public.js` |
| Admin shell | `LaurenPhotography/admin/index.html`, `assets/js/admin.js` |
| Contracts / leads | `LaurenPhotography/assets/js/contracts.js`, `clients-admin.js` |
| Theme engine | `LaurenPhotography/assets/js/themes.js`, `theme-admin.js` |
| Deploy | same GitHub Pages root layout, `.nojekyll`, `noindex` meta |

## Suggested next tasks for Marty

1. Review pitch at live URL — themes, rates, IG frames, copy
2. Confirm or update contact, packages, and **quote-only** custom work in admin (`Pricing` → hide/delete packages)
3. Production hosting: [docs/PRODUCTION.md](docs/PRODUCTION.md) (Vercel + Supabase on **his** accounts)
4. Replace/redact sample client names on public launch unless approved

## Run locally

```bash
cd d:\Documents\MartinCruzPresents
python -m http.server 8000
```

Public: http://localhost:8000/ · Admin: http://localhost:8000/admin/ (any 4-digit PIN)

## Paste this to start a new agent chat

```
Continue the Martin Cruz Presents pitch site in this folder. Read HANDOFF.md and BRAND_RESEARCH.md first.

Template: forked from LaurenPhotography (same multi-root workspace). Reuse Lauren’s JS patterns when adding features; keep Marty’s dark brand and video/photo/GFX positioning.

Priority: [your task here]
```