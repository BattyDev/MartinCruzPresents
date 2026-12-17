# Production handoff (Marty owns hosting)

Cody keeps **GitHub Pages** for the pitch demo only (`battydev.com/MartinCruzPresents/`). When Marty is ready, move the site and data to his accounts.

## Recommended free stack (2025–2026)

| Piece | Service | Why |
| --- | --- | --- |
| Static site | [Vercel](https://vercel.com) | Free hobby tier, custom domain, preview deploys |
| Database + auth | [Supabase](https://supabase.com) free tier | Postgres, row-level security, storage for galleries |
| Email (later) | Resend or Supabase Edge + provider | Contract sends beyond browser demo |

## Supabase on this machine

The CLI runs via `npx supabase` (global `supabase` was not on PATH). Login is **not** done in the agent environment:

```powershell
npx supabase login
npx supabase projects list
npx supabase projects create martincruz-presents --org-id <your-org-uuid>
```

Then in the repo (future):

```powershell
npx supabase init
npx supabase link --project-ref <ref>
```

Tables to add later: `clients`, `inquiries`, `packages`, `contracts`, `contract_events` — mirror the shape in `data/defaults.json` today.

**Transfer to Marty:** invite his account to the Supabase org, transfer Vercel project, point domain DNS to Vercel, rotate API keys.

## What stays demo-only until then

- `localStorage` in `assets/js/store.js` (`mcp-demo-state-v2`)
- Simulated email / signing timelines
- `noindex` on HTML pages

## Cody action needed

1. Run `npx supabase login` once in your terminal.
2. Tell the agent (or Marty) when a project is created — we can scaffold SQL + env templates without wiring production yet.