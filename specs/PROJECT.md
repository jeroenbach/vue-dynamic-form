# Project profile

## Identity

vue-dynamic-form is a schema-driven dynamic form library for Vue 3 + TypeScript, inspired by XSD and built on vee-validate. A typed `FieldMetadata` tree describes structure, validation, and dynamic behaviour; the `DynamicForm` engine renders it through a user-written `DynamicFormTemplate` component that owns all layout and styling via named slots. The pnpm monorepo publishes two npm packages: `@bach.software/vue-dynamic-form` (`packages/core`, the engine) and `@bach.software/vue-dynamic-form-starter` (`packages/starter`, a portable, Tailwind-free starter form template). A Storybook playground (`playgrounds/storybook`) and a VitePress docs site (`docs/`, published at [vue-dynamic-form.bach.software](https://vue-dynamic-form.bach.software)) complete the repo; neither is published to npm and both sit outside the pnpm workspace.

A "user" for vertical slicing is, in order of importance: a **library consumer** (a Vue developer wiring metadata and the engine into their app), a **template author** (building a `DynamicFormTemplate`-based component against the slot contract), a **docs reader** on the VitePress site, and ultimately the **end user filling in a form** built with the library. Many features have no UI at all (engine, type-level API, validation); those skip the design phase, and architecture carries the extra weight: public API impact, backwards compatibility, and the changeset bump type.

## Technology packs

- vue
  - Deviation from FE-04/FE-05: ignored for layout and test placement. This library keeps its own layout (`src/components|composables|core|examples` per package, tests in `__tests__/` subdirectories named `*.test.ts`), not the pack's app layout with co-located `*.tests.ts`.
  - Deviation from FE-07: ignored for the naming pattern. `data-testid` values derive from metadata field paths (camelCase segments, e.g. `contactMethod-input`), and the starter exposes a `dataTestid` prop instead of `baseDataTestid`. The attribute name and the select-by-testid rule still apply.
  - Deviation from FE-13: ignored for co-located stories. Storybook (`playgrounds/storybook`) is an engine test-case playground; stories live there grouped by scenario, not as per-component `*.stories.ts` next to the source.
  - Deviation from FE-14: ignored. No automated visual regression / reg-suit; Playwright screenshots attached to PRs plus review stand in for it.
  - Deviation from FE-24/FE-29: ignored for the token and scheme rules in `packages/starter/src/style.scss`. The starter's CSS deliberately uses raw values matching Tailwind v4 computed output, kebab-case `sft-*` class names (published CSS API, renames are breaking), and `.dark`-class scheme forks following the VitePress toggle. The motion rules (FE-25) and the rest of FE-24 still apply.
- npm-library

The project's `CLAUDE.md` adds conventions on top (camelCase everywhere in Vue, no `:style` bindings without maintainer approval, comment style); where it goes further than a pack, `CLAUDE.md` binds. `specs/enforcement.md` records which standards are enforced mechanically.

## Commands

All commands run from the repo root unless stated otherwise. Before running any of them, verify `node_modules` is actually installed (`ls node_modules | head`); if missing, run `pnpm install` first.

- Install: `pnpm install` (also installs the `docs/` and `playgrounds/storybook/` sub-projects)
- Full check (test + lint + typecheck): `pnpm run ci` (use the `run` prefix; bare `pnpm ci` has been shadowed by pnpm builtins in practice). Scoped variants: `pnpm run ci:test`, `pnpm run ci:lint`, `pnpm run ci:typecheck`
- Single test file: `cd packages/core && npx vitest run src/components/__tests__/DynamicForm.test.ts`
- Coverage: `pnpm -r ci:test:coverage` (the script sets the required `TZ=Europe/Amsterdam`)
- Docs unit tests: `pnpm docs:test` (separate minimal vitest setup, not reached by `pnpm -r` because `docs/` is outside the workspace)
- Build: `pnpm build`; watch rebuild of core: `pnpm build:watch`
- Dev: `pnpm dev` (core watch build + Storybook), `pnpm storybook`, `pnpm docs:dev`
- Docs site build check: `pnpm docs:build`
- Changeset: `pnpm changeset`

## Quality gates

A story is done only when all of these hold:

- `pnpm run ci` passes with zero errors (tests, lint, typecheck).
- Coverage does not drop against the baseline: `pnpm -r ci:test:coverage` (codecov tracks this on every PR).
- Every functional change has accompanying tests exercising the new or fixed behaviour.
- A pure docs module change under `docs/.vitepress/theme/components/` also passes `pnpm docs:test` (run separately; not covered by the workspace commands).
- Public-surface changes are documented in the VitePress docs (see Documentation) and reflected in `specs/components.md`.
- A changeset exists when `packages/core/src/` or `packages/starter/src/` changed (see Release & changelog).
- Visual/UI changes have a Playwright screenshot attached to the PR or commit.
- If `docs/` content changed, `pnpm docs:build` compiles cleanly.

When a gate fails, fix and re-run only that gate (scoped first, then the full step once to confirm), not the whole list.

## Testing

- Tests live in `__tests__/` subdirectories next to the source they test. Naming: `*.test.ts` (general), `*.logic.test.ts` (logic/behaviour), `*.validation.test.ts` (validation), `*.analytics.test.ts` (render-count / reactivity).
- Framework: vitest + `@vue/test-utils`. The setup file `packages/core/src/tests/test-setup.ts` calls `enableAutoUnmount(afterEach)`.
- Time-sensitive tests require `TZ=Europe/Amsterdam`, set in the CI scripts (not in `vitest.config`); keep that in mind when running vitest directly.
- The `analytics` setting on `DynamicFormSettings` enables hidden DOM elements (`data-testid="<path>-analytics-render-count"`) for render-count assertions.
- `docs/` has its own minimal vitest setup scoped to pure, framework-free `.ts` modules (no `jsdom`, no `@vue/test-utils`); its coverage is not tracked by codecov.

## Public surface & compatibility

The public surface is everything a consumer of the two published packages can observe:

- Exports of `@bach.software/vue-dynamic-form` (from `packages/core/src/index.ts`, plus the `./examples` subpath) and of `@bach.software/vue-dynamic-form-starter`.
- `FieldMetadata` properties, `DynamicFormSettings`, the slot contract (slot names and slot props) of `DynamicFormTemplate`, the registered `xsd_*` validation rules, and any behaviour a consumer can observe.

Compatibility promise: semver, enforced through changesets bump types (see Release & changelog). Breaking changes need a major bump and deliberate consideration.

The living inventory is `specs/components.md`: consulted before proposing anything new, updated by the developer on every public-surface change.

Domain fidelity constraint: occurrence semantics (`minOccurs`/`maxOccurs`/`choice`) must match the W3C XSD specification exactly (e.g. a child's `maxOccurs` is a per-iteration batch size, not an independent per-branch cap); ordering concerns are UI-only and never change validation outcomes.

## Release & changelog

Releases use [Changesets](https://github.com/changesets/changesets) (`.changeset/config.json`, `access: public`, GitHub Actions `release.yml`).

- A changeset is required when `packages/core/src/` or `packages/starter/src/` changed. Skip it for changes only touching `docs/`, `playgrounds/`, root config, or CI workflows.
- Bump types: **patch** = bug fix or internal change with no API impact; **minor** = backwards-compatible new feature or export; **major** = breaking change (removed/renamed export, changed signature, behaviour change consumers relied on).
- Changesets lead with the business purpose, not the mechanism: they become the CHANGELOG entries a consumer skims. One changeset per cohesive user-facing capability (sub-bullets for distinct sub-capabilities), not one per commit or per branch; never merge unrelated changes into one entry.
- The generated `.changeset/*.md` file is committed with the branch.
- **The Changesets release PR (version bump + CHANGELOG) must be merged, never squash-merged.** Squashing it has broken npm publishing before. Regular PRs may be squashed or merged freely.

## Documentation

Public-surface and behaviour changes must be reflected in the VitePress docs (`docs/`):

- Update the matching `docs/reference/*` page for any export, `FieldMetadata` property, setting, slot prop, validation rule, or observable behaviour change.
- Add or adjust a `docs/guide/*` or `docs/examples/*` section when the change is about behaviour rather than just a signature.
- Only the prose pages count as documentation; example code under `docs/.vitepress/` does not.
- The architect plans the documentation impact, the developer does it, the qa-verifier and final-reviewer check it.

Docs quirk: the docs demos consume the packages via `link:*` pointing at `dist/`; rebuild core and then starter before judging docs behaviour, and restart the VitePress preview afterwards.

## Design & manual verification

The visual surface lives in three places: the VitePress docs site (guide/examples pages and their live demos), the Storybook playground (`playgrounds/storybook`), and the starter template's own rendered output (`packages/starter`).

- The docs site's light and dark color modes must both work for anything shown there.
- The starter template is Tailwind-free by design but must visually match the Tailwind-based docs styling (computed values parity) and inherit the host page's font.
- Manual verification: run `pnpm docs:dev` or `pnpm storybook` and exercise the affected forms by hand. For screenshots use Playwright (Chromium pre-installed at `/opt/pw-browsers/chromium` in cloud sessions; the `playwright` package is under `playgrounds/storybook/node_modules/playwright`; launch with `args: ['--no-proxy-server']` for localhost).
- Cloudflare Pages builds a preview per PR (URL posted by the `cloudflare-workers-and-pages` bot); verify it before merging when `docs/` changed.

## Domain references

- **W3C XML Schema (XSD) Part 1: Structures** — settles occurrence and composition semantics (`minOccurs`, `maxOccurs`, `choice`, batching) that the metadata model mirrors; https://www.w3.org/TR/xmlschema11-1/ (datatypes/facets: https://www.w3.org/TR/xmlschema11-2/).
- **vee-validate v4 docs** — settles form/field registration, validation timing, `useForm`/`useField` semantics the engine builds on; https://vee-validate.logaretm.com/v4/ (check against the installed version in `pnpm-lock.yaml`).
- **Vue 3 docs** — reactivity, provide/inject, slots; https://vuejs.org/.
- **Changesets docs** — release mechanics; https://github.com/changesets/changesets.

## Git & delivery

- Default branch `main`; work lands via PRs. Regular PRs: squash or merge is a style choice. The Changesets release PR must be merged, never squashed (see Release & changelog).
- **Interactive sessions (the maintainer's local machine): never touch git state.** No commits, no pushes, no staging (`git add`); the maintainer stages and commits themselves to keep the working-tree overview. Read-only git commands are fine. Implement and verify all approved stories in dependency order in one run, leaving everything uncommitted.
- **Autonomous sessions** (`CLAUDE_CODE_REMOTE=true`, CI, or explicitly asked to finish end-to-end): follow the full pre-push workflow (checks, coverage, screenshots, changeset, PR), commit per story as checkpoints, and squash the finished feature into one commit on the PR branch (the default; confirmed by the maintainer).
- Commit messages: no hard line breaks mid-sentence (one continuous line per paragraph/bullet); lead with the business purpose before any API detail. For spec work, pull the purpose from the feature's `Problem & goal` or the story's `User story` section; if it can't be inferred with confidence, ask the maintainer rather than guessing.
- Never reference specs, features, stories, or process artifacts (FEAT-xxx, ST-xx, AC, ADR, QA plan) in code comments or test names.
- CI: GitHub Actions (`quality-assurance.yml`, `release.yml`, `claude.yml`); codecov tracks coverage on every PR; Cloudflare Pages deploys a docs preview per PR and production on merge to `main`.
