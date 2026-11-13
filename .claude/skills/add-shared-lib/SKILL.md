---
name: add-shared-lib
description: Add a new shared Nx library to this Angular monorepo (ui, layout, auth, guards, interceptors, form-controls, api-services, shared-models, shared-utils, pipes, directives, constants) with correct module-boundary tags and import path. Use when asked to add a new shared library, component library, or utility package to the workspace.
---

# Add a new shared library

Existing libs (all under `libs/`, all imported as `@org/<name>`): `ui`, `layout`, `auth`, `guards`, `interceptors`, `form-controls`, `api-services`, `shared-models`, `shared-utils`, `pipes`, `directives`, `constants`. Read the relevant one's `src/index.ts` before adding anything similar — don't duplicate what already exists there (e.g. env config belongs in `@org/constants`'s `environment.const.ts`, not a new lib; a generic HTTP wrapper belongs in `@org/api-services`, not a new lib per feature).

## Generating a new lib
```bash
npx nx g @nx/angular:library libs/<name> --standalone=true --style=scss --unitTestRunner=none --importPath=@org/<name>
```
(`nx.json`'s `generators` defaults already set `linter: eslint`, `style: scss`, `unitTestRunner: none` — the flags above are just being explicit.)

## Required: module-boundary tag
Every lib **must** be tagged `"tags": ["scope:shared"]` in its `project.json`, or `@nx/enforce-module-boundaries` (configured in root `eslint.config.mjs`) fails lint for anything that imports it. Apps are tagged `scope:public-site` / `scope:admin` / `scope:member` and can only depend on `scope:shared` libs — never on each other.

## Required: selector prefix
Each lib's generated `eslint.config.mjs` sets `@angular-eslint/component-selector` / `directive-selector` to `prefix: 'app'` (not the Nx default `'lib'`) — this repo's convention across every lib. If the generator scaffolds `prefix: 'lib'` in the new lib's `eslint.config.mjs`, change both occurrences to `'app'` before adding real components, matching every other lib.

## Exports
Rewrite the generated `src/index.ts` as a barrel — `export * from './lib/<file>';` per public symbol/component, no default placeholder export left in.

## After adding
```bash
npx nx run-many -t lint
npx nx run-many -t build
```
Both must stay green. If the new lib is consumed by `admin`/`member`, also re-verify with `npm run start:single` per the `iis-deploy` skill's smoke-test step — a shared-lib change can affect all three apps at once.
