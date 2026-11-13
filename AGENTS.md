<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

# Project-specific guidelines (this workspace)

This is a 3-app Angular monorepo: `public-site` (public, no auth), `admin` (JWT + role `admin`), `member` (JWT + roles `member`/`admin`). Read `README.md` first — it documents local dev, single-port mode, IIS deployment, environment config, and the unified login flow in detail. The rules below are the load-bearing conventions that aren't obvious from the code alone; violating them re-introduces bugs that were already found and fixed once.

## Unified login — do not re-add per-app login pages
- There is exactly **one** login page: `apps/public-site/src/app/pages/auth/login`. `admin` and `member` have no login/forgot/reset-password pages of their own — do not recreate them there.
- `admin`/`member` guards (`@org/guards` → `authGuard`, `roleGuard`) redirect unauthenticated users with a **hard** `window.location.href` to `LOGIN_ROUTE` (default `'/'`), never an in-app `Router` navigation — login lives in a different Angular bundle, so `router.navigate(...)` cannot reach it.
- Session (`AuthService`, `localStorage`) is shared across apps only because they share one browser **origin**. If you ever split apps across different domains, you must override `LOGIN_ROUTE`/`UNAUTHORIZED_ROUTE`/`DEFAULT_AUTHENTICATED_ROUTE` (from `@org/guards`) with absolute URLs and replace the `localStorage` session with something cross-origin (cookie/SSO) — see README § "Alternative: separate hostnames/ports per app".
- Mock role assignment lives in `libs/auth/src/lib/auth.service.ts` — email containing `admin` signs in as role `admin`, everything else as `member`. Keep this if extending the mock; don't reintroduce the old bug where every login was hardcoded to `role: ['member']` (which silently broke `roleGuard(['admin'])`).

## Route prefix / base-href — the double-prefix trap
- `admin` and `member` are always built with `--base-href=/admin/` / `--base-href=/member/` (single-port dev server and IIS sub-applications both rely on this). Because of that, **every route path and every `routerLink`/`window.location.href` inside those two apps must be relative to the app's own root — never include the literal `admin/` or `member/` prefix**, or the browser URL doubles up (`/admin/admin/dashboard`) and 404s.
- `ADMIN_ROUTES`/`MEMBER_ROUTES` in `@org/constants` store full segments (e.g. `'admin/dashboard'`) for readability elsewhere. Whenever you consume them inside the `admin` or `member` app (routes, sidebar links, quick-links, redirects), strip the prefix first with `stripAppRoutePrefix` from `@org/shared-utils`. Grep for `stripAppRoutePrefix` usage before adding a new nav link/route to copy the existing pattern.
- `public-site` has no such prefix (`base-href` stays `/`) — its routes use `PUBLIC_ROUTES`/`AUTH_ROUTES` directly.

## Shared layout — don't duplicate sidebar/header per app
- `AppSidebarComponent` and `AppHeaderComponent` (`@org/layout`) are the **one** sidebar/header used by both `admin-layout` and `member-layout`. Menu **labels** differ per app via each layout component's own `navItems` array (`admin-layout.ts` / `member-layout.ts`) — do not fork the sidebar/header component itself to change labels; add/edit the `navItems` array in the relevant `*-layout.ts` instead.

## Module boundaries
- Every app is tagged `scope:<app-name>`; every lib is tagged `scope:shared`. `eslint.config.mjs`'s `@nx/enforce-module-boundaries` only allows `scope:shared → scope:shared` and `scope:<app> → scope:shared` — apps cannot import from each other, and a new lib needs a `scope:shared` tag in its `project.json` or lint will fail.

## Environment / API config — one source of truth
- Per-environment `apiUrl` values live in exactly one place: `libs/constants/src/lib/environment.const.ts` (`DEV_ENVIRONMENT` / `STAGING_ENVIRONMENT` / `PRODUCTION_ENVIRONMENT`). Each app's `src/environments/environment*.ts` is a one-line re-export from there — **edit the value in `environment.const.ts`, not in `apps/*/src/environments/`**, unless one specific app genuinely needs to diverge (then give only that app's file a literal object instead of a re-export).
- All real HTTP calls should go through `ApiService` (`@org/api-services`) so they pick up `API_BASE_URL` automatically — don't hardcode a host in a component or service.

## API responses are already unwrapped — don't re-unwrap `.data`
- The backend wraps every response as `{ data, errorCode, ... }`. `toastInterceptor` (`libs/interceptors/src/lib/toast.interceptor.ts`, registered globally in each app's `app.config.ts`) already rewrites the response body to just `body['data']` before it reaches any service/component code. So by the time your `.subscribe()`/`.pipe()` runs, the response **is** the inner payload already — typing a call as `Observable<T>` and reading fields directly off it is correct. Manually unwrapping `.data` again (e.g. `response?.data?.foo`) silently reads `undefined` instead of throwing, so this bug is easy to introduce and easy to miss without an actual browser test — a raw `curl`/Postman call against the API will show the wrapped shape and can mislead you into "fixing" something that isn't broken client-side.

## Before finishing any change here
- Run `npx nx run-many -t lint` and `npx nx run-many -t build` (the latter needs `MSYS_NO_PATHCONV=1` prefix in Git Bash on Windows if passing `--base-href`, otherwise MSYS mangles the path into a Windows filesystem path).
- If you touched routing/guards/layout, do a real smoke test — build with the correct `--base-href` per app and hit deep routes (`/admin/dashboard`, `/member/dashboard`, `/login?returnUrl=...`) through `npm run start:single`, not just `nx serve` on one app in isolation (that config lacks the `base-href` and the other two apps to redirect to/from).
- `npm run start:single` builds with the `production` configuration (minified, no sourcemaps) — fine for a routing/deployment smoke test, useless for debugging in Chrome DevTools. If the user needs to set breakpoints or read a stack trace across all three apps together, use `npm run start:single:dev` instead (development configuration, `sourceMap: true`); for single-app debugging, `nx serve <app>` already has sourcemaps by default.
