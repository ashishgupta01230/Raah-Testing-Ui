---
name: add-app-page
description: Add a new page/route to the admin or member app in this Nx monorepo (public-site, admin, member), following the base-href/route-prefix and shared-layout conventions. Use when asked to add a page, screen, or menu item to the admin portal or member portal.
---

# Add a page to `admin` or `member`

This repo has three separate Angular apps sharing one origin (`public-site`, `admin`, `member`). `admin`/`member` are always built with `--base-href=/admin/` or `--base-href=/member/`, so every route inside them must be **relative to that app's own root** — never include the literal `admin/`/`member/` segment, or the URL doubles up (`/admin/admin/...`) and 404s.

## Steps (example: adding an "Invoices" page to `admin`)

1. **Add the route constant** in `libs/constants/src/lib/app-routes.const.ts`, following the existing full-segment convention:
   ```ts
   export const ADMIN_ROUTES = {
     ...
     INVOICES: 'admin/invoices',
   } as const;
   ```

2. **Create the page component** under `apps/admin/src/app/pages/invoices/` (`.ts` + `.html` + `.scss`), standalone, `ChangeDetectionStrategy.OnPush`, matching the style of sibling pages in that folder (e.g. `apps/admin/src/app/pages/reports/`).

3. **Register the route** in `apps/admin/src/app/app.routes.ts`. Note the file already imports `stripAppRoutePrefix as stripPrefix` from `@org/shared-utils` — use it, don't hardcode the path:
   ```ts
   {
     path: stripPrefix(ADMIN_ROUTES.INVOICES),
     loadComponent: () => import('./pages/invoices/invoices').then((m) => m.InvoicesComponent),
   },
   ```
   Add it inside the existing `AdminLayoutComponent` children array (the one guarded by `canActivate: [authGuard, roleGuard(['admin'])]`) — don't create a new top-level route block.

4. **Add it to the menu** — sidebar labels are NOT inside the shared `AppSidebarComponent`; they live in `libs/layout/src/lib/admin-layout/admin-layout.ts`'s `navItems` array:
   ```ts
   { label: 'Invoices', path: `/${stripAppRoutePrefix(ADMIN_ROUTES.INVOICES)}` },
   ```
   (Do the equivalent in `member-layout.ts` if the page is for the member app instead — same pattern, `MEMBER_ROUTES`, `member-layout.ts`'s `navItems`.)

5. **Verify**: `npx nx lint admin && MSYS_NO_PATHCONV=1 npx nx build admin --base-href=/admin/` (drop the `MSYS_NO_PATHCONV=1` prefix outside Git Bash on Windows), then smoke-test via `npm run start:single` and hit `http://localhost:4200/admin/invoices` — confirm it's not `/admin/admin/invoices`.

## For `public-site` pages
`public-site` has no base-href prefix (stays `/`) and no auth guard. Add the route constant to `PUBLIC_ROUTES` instead, create the page under `apps/public-site/src/app/pages/`, and register it directly in `apps/public-site/src/app/app.routes.ts` under the `PublicLayoutComponent` children — no `stripAppRoutePrefix` needed there.

## Common mistakes this skill prevents
- Forgetting `stripAppRoutePrefix` and using the raw `ADMIN_ROUTES`/`MEMBER_ROUTES` value (which still has the `admin/`/`member/` prefix baked in) → double-prefixed URL.
- Adding a new sidebar/header component instead of adding an entry to the existing shared `AppSidebarComponent`'s `navItems` input.
- Adding a login-adjacent page to `admin`/`member` instead of `public-site` (there is exactly one login page, on `public-site`).
