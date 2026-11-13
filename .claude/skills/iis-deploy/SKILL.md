---
name: iis-deploy
description: Build and deploy this Nx monorepo's 3 Angular apps (public-site, admin, member) to IIS, or run the equivalent single-port local preview. Use when asked to deploy to IIS, prepare a production build, or run all 3 apps behind one URL locally.
---

# Deploy to IIS / single-port preview

Full details are in `README.md` under "🌐 Production Deployment to IIS" — this skill is the condensed action checklist.

## Why sub-paths, not separate domains
Login is unified: only `public-site` has a login page (`/login`). `admin`/`member` redirect unauthenticated users there with a **hard** `window.location.href` (not in-app routing) and share the session via `localStorage`, which only works if all three apps share one browser **origin**. So the default, supported deployment shape is: one domain, `public-site` at `/`, `admin` at `/admin`, `member` at `/member`.

## Local single-port preview (fastest way to sanity-check before deploying)
```bash
npm run start:single
```
This runs `npm run build:single` (builds `public-site` at `/`, `admin` at `/admin/`, `member` at `/member/` via `--base-href`) then serves all three from one Node static server on port 4200 (`scripts/serve-single.mjs`), with SPA fallback per app. Check `http://localhost:4200/login`, `/admin`, `/member`.

## Production build for IIS
```bash
npx nx build public-site
npx nx build admin --base-href=/admin/
npx nx build member --base-href=/member/
```
(On Windows in Git Bash, prefix each with `MSYS_NO_PATHCONV=1` or the `/admin/` argument gets mangled into a filesystem path — not needed in PowerShell/cmd.) Output: `dist/apps/<app>/browser/` — each folder already contains its own `web.config` (SPA rewrite rule, MIME types, compression; copied automatically from `apps/<app>/public/web.config` at build time).

## IIS setup (one-time)
1. Install the **URL Rewrite Module** (required for the SPA fallback rule) — https://www.iis.net/downloads/microsoft/url-rewrite
2. One IIS site for `public-site` at the domain root → physical path `dist\apps\public-site\browser`.
3. Under that same site, **Add Application** → path `/admin` → physical path `dist\apps\admin\browser`, and another → path `/member` → physical path `dist\apps\member\browser`. Each Application's own app pool, set to **"No Managed Code"**.
4. Verify: browse to `/login`, sign in (`admin@example.com` + any 6+ char password → role `admin`; anything else → role `member`), confirm redirect to `/admin` or `/member`, and that a deep link (`/admin/reports`) loads correctly when signed in / bounces to `/login?returnUrl=...` when signed out.

## If you must split apps across different domains
Not wired up by default — see README § "Alternative: separate hostnames/ports per app" for what has to change (`LOGIN_ROUTE`/`UNAUTHORIZED_ROUTE`/`DEFAULT_AUTHENTICATED_ROUTE` tokens from `@org/guards`, plus replacing the `localStorage` session with a cross-origin mechanism). Don't attempt this without reading that section first — it's a bigger change than a deployment config tweak.

## Updating an already-deployed app
1. Rebuild with the **same** `--base-href` used originally.
2. Stop the app pool, replace the physical path's contents with the new `browser` folder, restart the app pool.
