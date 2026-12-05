# Demo plan: FEAT-012 — Internationalization for the starter template

Transient file; deleted when the demo closes. Scope: the uncommitted change set (all of FEAT-012; the branch's one commit `f11fcdc` is unrelated spec-plugin adoption and is excluded).

Restoration snapshot: `demo-snapshot-status.txt` + `demo-snapshot-diff.txt` in the first session's scratchpad (`/private/tmp/claude-502/-Users-jeroenbach-Source-dynamic-form-worktrees-dynamic-form-worktree-2/47517987-cee3-476b-af58-863ae61bf035/scratchpad`), taken 2026-12-01 before any demo activity. The 13 findings fixes made after that snapshot are expected discrepancies: they are real work, part of the change set under review.

## Coverage ledger (updated after the findings fixes)

| Change                                                                                           | Covered by                                                                       |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `languagePack.ts` (`StarterLanguagePack`, `enStarterPack`, `resolvePackText`, `starterMessages`)  | Step 1, parts A–C                                                                |
| `StarterFormTemplate.vue` (all chrome strings resolved from the active pack, pack-only now)       | Step 1, part A                                                                   |
| `metadata.ts` (`activePack` + `locale` settings, `date?: { min, max }` group; per-field chrome string props removed per finding 6) | Step 1, parts A, C, D                           |
| `numberFormat.ts` (locale display/parse, blur-format focus-plain; now `decimal`-type driven)      | Step 1, part C                                                                   |
| `NumberInput.vue` (new internal component) + `decimal` type in `metadata.ts` + `decimal-input` slot in `StarterFormTemplate.vue` | Step 1, part C (behaviour) + part E (`/reference/starter-field-types#decimal`) |
| `dateDisplay.ts` (`formatLocaleDate`)                                                             | Step 1, part D (review-step date row)                                            |
| `index.ts` new exports                                                                            | Step 1 (exercised via the example page); code review for the export list itself  |
| Docs example page `examples/language-packs.md` + `FormExamplePackSwitch.vue` + `nlStarterPack.ts` | Step 1, parts A–D                                                                |
| `docs/examples/index.md` + `docs/.vitepress/config.ts` (sidebar regrouped: starter template group, finding 11; guide order, finding 8) | Step 1, part A + E                          |
| `docs/guide/starter-template.md` "Translating the chrome" section (simplified, finding 5; message-set section moved here, finding 9) | Step 1, part E (browse)                      |
| `docs/guide/validation.md` (translated-messages section moved out, finding 9)                     | Step 1, part E (browse)                                                          |
| `docs/reference/starter-settings-theming.md` (`activePack`, `locale`; fuller intro, finding 10)   | Step 1, part E (browse)                                                          |
| `docs/reference/starter-field-properties.md` (`date` group; chrome string props removed)          | Step 1, part E (browse)                                                          |
| Storybook `StarterForm.examples.ts` / `StarterForm.stories.ts` (variations, finding 13)           | Not re-demoed in browser: maintainer opted for docs-page demo; covered by review |
| Dark mode for everything above                                                                    | Step 1, part F                                                                   |
| `packages/starter/README.md`                                                                      | Not browser-demonstrable: npm tarball prose, covered by code review              |
| All `__tests__/` files (starter + docs), fixtures, golden metadata, `publicApiSurface.test.ts`    | Not browser-demonstrable: covered by CI (`pnpm run ci`, `pnpm docs:test`)        |
| `.changeset/starter-language-packs.md`                                                            | Not browser-demonstrable: release prose, code review                             |
| `specs/` moves (FEAT-012 → archive) + `specs/components.md`                                       | Not browser-demonstrable: process artifacts, code review                         |
| `docs/.vitepress/theme/index.ts` (component registration)                                         | Implicitly proven by Step 1 rendering the example component                      |

## Environment plan

- One environment: the VitePress docs dev server (`pnpm docs:dev`).
- Pre-req done for the re-demo: `pnpm build` (core + starter) ran 2026-12-04 before starting the server, so the linked `dist/` is fresh.
- No demo rigs needed: every behaviour is reachable through normal use of the example page.
- Shutdown: stop the docs dev server after the step is confirmed.

## Step 1 (re-demo after findings fixes) — the Language Packs example page + docs prose

**Status: handed over to maintainer, 2026-12-04. Server at http://localhost:5173/. Packages rebuilt first. Resumed later the same day after a session restart: the bulk of FEAT-012 is now committed (`b6a5a3d`); the remaining uncommitted slice is the finding-14 dark-mode fix plus the `decimal` field type rework (locale number formatting moved from "`text` + digit restriction" to an explicit `decimal` type rendered by the new internal `NumberInput.vue`; `text` is never formatted anymore). Part C and E below updated to cover it. Still awaiting the single step confirmation.**

**Demonstrates:** the entire FEAT-012 surface after the 13 findings fixes: one-setting language switch for all starter chrome, the example translating its own consumer content too (finding 12), opt-in translated validation messages, locale number formatting, locale date display on the review step, and the reworked documentation.

**Changed since the first walkthrough:** chrome texts are pack-only (per-field chrome string props and the `activePack` template prop are gone), the example now translates field labels / descriptions / step names itself so nothing reads half-translated, the precedence live demo was removed from the page (finding 4), the review/success screens' texts are the example's own content rather than pack-driven (finding 3), and the docs prose/sidebar were restructured (findings 5, 7–11).

**Your actions (browser only), expected results inline:**

**A. Live pack switch, now the whole form**
1. Open `http://localhost:5173/examples/language-packs`. Check the Examples sidebar on the way: the starter template now has its own group holding this page (finding 11).
2. The form renders the conference-registration wizard, fully English: chrome and labels.
3. Type something into "Full name", then switch the toggle to **Nederlands**.
   - Everything switches at once with no remount (your typed name survives): chrome (buttons, step text, optional tag) from the pack, and labels/descriptions/step names from the example's own dictionary via refs + `computedProps` (finding 12 resolved: no half-translated look).

**B. Translated validation messages (opt-in)**
4. On Dutch: clear "Full name", click the continue button. Validation messages and the step-error banner are Dutch. Switch back to English: the same errors re-render in English.

**C. Locale-aware number formatting (now the `decimal` field type)**
5. On English, type `1234.56` into the price-per-ticket field (now `type: 'decimal'`), blur: displays `1,234.56`; the form-values JSON below keeps canonical `1234.56`. New since the handover: formatting is opted into by the `decimal` type, not by a digit restriction on `text`; a digit-restricted `text` field (IDs, account numbers) is never formatted.
6. Switch to Nederlands: blurred display becomes `1.234,56`; focus shows plain `1234,56`; blur without editing leaves the stored value unchanged.
7. Optionally retype as `1234,56` on Dutch: accepted, same canonical stored value.

**D. Date field, wizard walk, review + success**
8. Pick an arrival date: the native picker is constrained to 2026 via the new `date` group property.
9. Fill required fields, walk the wizard; exercise the array step (add/remove, empty state) and the choice step (add a VIP ticket, see the limit-reached text) in the active language.
10. On the review step with Dutch active: the arrival-date row shows `15 januari 2026`-style formatting via the exported `formatLocaleDate`; switching to English reformats it. The review rows' labels are the example's own translated content.
11. Submit: the success screen renders with the example's own texts (view/hide JSON etc.), translated by the example, not by the pack (finding 3's agreed design).

**E. Documentation pages (browse)**
12. `/guide/starter-template`: the "Translating the chrome (language packs)" section, now simplified (finding 5), with the `vue-i18n` `t()` binding example, shortened pack source (finding 7), and the translated-message-sets content moved here (finding 9). Check the guide sidebar order: this page now sits after Validation (finding 8).
13. `/guide/validation`: the translated-messages section is gone from here (moved, finding 9).
14. `/reference/starter-settings-theming`: `activePack` + `locale` documented, intro example now shows all settings (finding 10). `/reference/starter-field-properties`: the `date` group property; the per-field chrome string props are gone (finding 6).
15. `/reference/starter-field-types`: the new `decimal` section (type table now lists 18 types; `decimal` named after `xs:decimal`, with the `number`-vs-`decimal`-vs-`text` guidance).

**F. Dark mode**
15. Flip the docs theme toggle on the example page: the live demo and all chrome states render correctly in dark mode.

**Confirmation:** one confirmation for the whole step; flag anything off and it gets investigated before the demo closes.

## Rig log

(none applied; none in the first walkthrough either)

## Findings (from maintainer, re-demo walkthrough, 2026-12-04)

14. Dark mode: inputs look too white and the focus ring looks designed for a white background. Investigated and confirmed: `:root.dark` never overrides `--sft-input-border` (stays gray-200 `#e5e7eb`, ~13.8:1 against the dark card; normal is ~1.2–2.6:1) nor `--sft-focus-ring` (stays sky-200 `#b8e6fe`, a subtle 1.2:1 tint on white that becomes a ~12:1 pastel halo on dark). Pre-existing gap (style.scss untouched on this branch; the comment at the token even records "the source has no dark variant"), surfaced by the new example page. The danger ring and `--sft-focus-visible` already flip to dark shades, so the pattern exists; these two tokens were missed. Proposed: add dark overrides (`--sft-input-border: #314158`, `--sft-focus-ring: #024a70`), optionally `color-scheme: dark` for portable native date-picker icons. Status: fix applied at the maintainer's request (the three `:root.dark` additions in `packages/starter/src/style.scss`), packages rebuilt, verified live (resting border `#314158`, focus ring `#024a70`, `color-scheme: dark`). Not a demo rig: a real fix, part of the uncommitted work. Awaiting maintainer's visual confirmation; changeset entry still to be added once confirmed.

## Findings (from maintainer, first walkthrough, 2026-12-01)

Status: all 13 findings addressed (plus agreed design changes: per-field chrome string props removed from StarterFieldProperties, activePack prop removed from StarterFormTemplate, chrome texts now pack-only, example fully translates consumer content via ref labels + computedProps). All checks green: pnpm run ci, coverage (core 98.47%, starter 99.72% stmts), docs:test, docs:build. **Re-demo in progress (this step).**

Note for the maintainer: packages/starter/src/__tests__/metadata.golden.ts was updated to the new shape at 17:02 without me touching it; assumed to be the maintainer's own edit (it was exactly correct and is kept).

1. Example page "How It Works": says "metadata and settings together" but the snippet region only contains the metadata.
2. Example page: "The Dutch pack above" should be "below" (source follows the sentence).
3. Remove ReviewGroup/SubmissionSuccess from the translation story and docs; components stay exported.
4. Precedence live example questioned; candidate for removal (move to Storybook).
5. guide/starter-template: prose too internal (engine/template resolution talk); simplify; add a vue-i18n `t()` binding example.
6. Open question: drop per-field chrome strings from fieldMetadata in favour of pack-only? (maintainer asked for opinion)
7. Full nlStarterPack source written out in both guide and example page; too long, shorten.
8. Sidebar: move "The Starter Template" guide page after Validation.
9. Move "Translated message sets" out of guide/validation.md into the starter pages.
10. reference/starter-settings-theming: intro example shows 2 of 5 properties; extend.
11. Examples sidebar: give the starter template its own group (next to Features / Full Examples); move Language Packs there.
12. Example looks half-translated (chrome Dutch, labels English) — reads as a mistake; decide approach.
13. No Storybook additions; use Storybook for variations not worth docs space.
