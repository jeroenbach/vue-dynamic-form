---
id: ST-03
type: story
feature: FEAT-016
status: done
approved_by: "auto (delegated by feature approval)"
pr: ""
---

# Story: Starter readonly `date`/`time`/`datetime-local` locale formatting

## Decided without the maintainer (research)

Settled from research during story prep, not reviewed by the maintainer. Override any of these freely.

- Review finding 1 → the FEAT-012 hard dependency is now met (FEAT-012 merged and archived, ST-02 shipped); blocker lifted, story unparked

## Functional
### User story
As an end user reviewing a form built with the starter, I want a readonly `date`, `time`, or `datetime-local` value shown in my active language pack's locale format rather than its raw stored string, so a view page reads naturally instead of showing an ISO-ish code, while the displayed value never shifts away from what was actually stored.

### Acceptance criteria
- AC1: Given FEAT-012 has merged and exports `formatLocaleDate` plus the locale/language-pack setting it reads, when a readonly `date` field renders, then its value is formatted through that util under the active pack's locale, unchanged from FEAT-012's own `date` behaviour.
- AC2: Given `formatLocaleDate` is extended to also accept `time` and `datetime-local` values, when a readonly `time` or `datetime-local` field renders, then the displayed value preserves the stored wall-clock time: the stored components are parsed explicitly and formatted as UTC (the same technique FEAT-012 uses for `date`, restated per finding 9), so the displayed value is identical regardless of the process's local timezone (verified by a test that does not rely on `TZ=Europe/Amsterdam` alone, per the feature's "FEAT-012 soft dependency" section and finding 9's timezone hazard).
- AC3: Given this extension is a coordinated addition to FEAT-012's own exported `formatLocaleDate` surface (not a local fork), when it ships, then it is reflected in FEAT-012's own spec/docs and `specs/components.md`, coordinated with FEAT-012's owners/spec rather than silently diverging; this story's own call site in `readonlyDisplay.ts` adapts to whatever parameter shape FEAT-012's shipped `formatLocaleDate` actually takes (per finding 4), not the feature's illustrative `(fieldMetadata, value, locale, pack)` shape.
- AC4: Given a stored `date`/`time`/`datetime-local` value that does not parse, when it renders readonly, then the raw stored string is printed as a fallback, never a thrown error or a blank value.
- AC5: Given ST-02's `readonlyDisplay.ts` already has a `text`-equivalent fallback path for every type including the date-ish ones (its out-of-scope note), when this story ships, then the date-ish branch is wired to the locale-formatted path instead, with no behaviour change to any non-date type.
- AC6: Given readonly `checkbox` currently falls back to hardcoded English "Yes"/"No" (ST-02's AC9), when FEAT-012's `StarterLanguagePack` is available, then this story also wires the checkbox Yes/No labels through the pack's boolean-label key(s) (per finding 3), removing the hardcoded fallback. This is the one piece of this story's scope that is not about date/time formatting; it rides along because this is the first story that actually has a real pack to wire against.

### Edge cases
- `time` value with no date component (`HH:mm`): does not parse via a naive `new Date(...)` construction; must be handled via explicit part parsing, not assumed to behave like `date`.
- A `datetime-local` value at a wall-clock time that would shift to a different calendar day under a naive local-timezone interpretation (e.g. very early morning in a negative-UTC-offset timezone): the UTC-wall-clock-parts technique must keep the displayed date and time exactly as stored.
- FEAT-012 ships with a different locale-setting shape than this feature's illustrative `(fieldMetadata, value, locale, pack)` call: adapt the call site, do not add a second locale mechanism.

### Out of scope
- Any change to the editing control for `date`/`time`/`datetime-local` (unaffected; this story is read-only display only, per the feature's existing `date` precedent in FEAT-012 ST-04).
- Extending `formatLocaleDate` for any value shape beyond `time`/`datetime-local` (e.g. date ranges).
- The "Readonly vs disabled" guide section and the view/edit/mixed example page: ST-04 writes these; this story updates the date/time-specific paragraphs within that guide once ST-04 has written it with the raw-string-fallback description (see Architecture reference below), swapping in the locale-formatted behaviour.

## Design reference
`../../prototype.html`: `readonly-date`, `readonly-time`, `readonly-datetime`. No delta beyond the feature-level design: the prototype already shows locale-formatted sample values for these anchors; this story is the only one that makes that rendering real rather than illustrative.

## Architecture reference
Builds, per the feature architecture's "FEAT-012 soft dependency" section and finding 4/finding 9's resolutions:
- Extends FEAT-012's exported `formatLocaleDate` to cover `time`/`datetime-local` (a coordinated addition to FEAT-012's own exported surface, landed in FEAT-012's own spec/docs/`specs/components.md`, not a local fork, per AC3).
- Wires the date-ish branch of `readonlyDisplay.ts` (already structured by ST-02 to isolate this swap) to call the real util.
- Wires readonly `checkbox`'s Yes/No labels through `StarterLanguagePack`'s boolean-label key(s) (AC6), removing ST-02's temporary English fallback (addresses the gap flagged in ST-02's Architecture reference).

**Hard dependency, not a soft one for this story specifically: FEAT-012 must be merged (its `formatLocaleDate` util, locale setting, and `StarterLanguagePack` must exist and be importable) before this story can be implemented as specified.** Per the feature's own Slicing-seams guidance: if FEAT-012 is not yet merged when this story is reached, park it at `awaiting-discussion` rather than inventing `formatLocaleDate` or `StarterLanguagePack` locally; ST-02's raw-string fallback (for dates) and hardcoded English fallback (for checkbox) already ship a graceful degradation in the meantime, so parking this story does not block the rest of the feature. Do not implement a local fork of either util under time pressure; that is an explicit anti-goal (finding 4, finding 3).

Dependency: depends on ST-02 (the non-date `readonlyDisplay.ts` module structure and the `checkbox` fallback it ships) and on FEAT-012 (external feature, status `in-progress` as of this split) for `formatLocaleDate` (date/time/datetime-local) and `StarterLanguagePack` (checkbox boolean labels). ST-04 depends on this story only for the date-demo portion of its example page, and can use ST-02's raw-string fallback there until this story lands.

Public surface touched: none beyond what FEAT-012 itself adds to its own surface (coordinated there, per AC3); this story adds no new `StarterFieldProperties`/`StarterSettingsProperties` member and no new starter export.

Documentation: amends the date/time/datetime-local paragraphs of the "Readonly vs disabled" guide section in `docs/guide/starter-template.md` once ST-04 has written it with the raw-string-fallback description, swapping in the locale-formatted behaviour and noting the wall-clock/UTC technique. No new reference page for this slice alone; FEAT-012's own docs/`specs/components.md` entry is updated as part of AC3's coordinated extension (FEAT-012's own responsibility, not duplicated here).

Release bookkeeping: none in this story. The combined changeset is ST-04's; if this story is parked and ships later than ST-04, note the date/time formatting and checkbox-pack wiring as a follow-up sub-bullet appended to the existing changeset file rather than a new one.

## QA plan

**Dependency check performed before planning.** FEAT-012 has not merged. Verified directly: `specs/FEAT-012-starter-i18n/spec.md` frontmatter is `status: in-progress`; all five of its stories are only `approved` (none `done`/implemented); `formatLocaleDate` and `StarterLanguagePack` do not exist anywhere in `packages/starter/src` (grepped, zero matches). ST-02 of this feature has also not shipped yet: `readonlyDisplay.ts` does not exist in `packages/starter/src`, and no `readonly`-related fixture exists in `packages/starter/src/__tests__/fixtures/`. The plan below is therefore written ahead, against the story's own specified shape, so it is ready the moment both dependencies land; exact file/import paths will need a one-time adjustment to whatever ST-02's module and FEAT-012's exported signature actually turn out to be (per AC3), not reinvented from scratch.

Existing conventions used: `packages/starter/src/__tests__/fixtures/mountInForm.ts` (`mountInForm({ metadata, settings, initialValues })`, settings flow into `s.settings` the way a shipped `StarterSettingsProperties.activePack`/locale field would) and `packages/starter/src/__tests__/fixtures/metadata.ts` (per-type metadata fixtures, e.g. `checkboxMetadata`). New fixtures needed once dependencies land: `dateReadonlyMetadata`/`timeReadonlyMetadata`/`datetimeLocalReadonlyMetadata` (readonly `date`/`time`/`datetime-local` fields with a known stored value) and a minimal pack double (either FEAT-012's real `enStarterPack`/a hand-built `StarterLanguagePack`-shaped object) for the checkbox and locale-formatting cases, following the `checkboxMetadata` precedent.

### Acceptance criterion to test mapping

| AC  | Test                                                                                                                                                                                                                                                                                                             | File                                                                              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| AC1 | Readonly `date` renders through the real imported `formatLocaleDate`, not a local copy: mount a readonly `date` field with a known stored `YYYY-MM-DD` value and an active pack/locale, assert the displayed text equals calling the real `formatLocaleDate` directly with the same inputs (not a hand-derived expected string), so the test fails if the call site ever forks the logic                                                                                                                                                                                                              | `readonlyDisplay.logic.test.ts` (extend, ST-02's module; exact file name follows whatever ST-02 ships) |
| AC2 | `time` and `datetime-local` readonly values preserve the stored wall clock. Two cases per type: (a) a value chosen so a naive local-timezone parse would already shift it under the CI `TZ=Europe/Amsterdam` offset (e.g. `00:15`), asserting the output's hour/minute/day match the stored value exactly, not an offset-shifted one; (b) the expected string for every case is computed independently via explicit UTC construction (`Date.UTC(...)` from the parsed parts) rather than by trusting the implementation's own output under the ambient TZ, so the test does not rely on `TZ=Europe/Amsterdam` alone to catch a wrong-offset bug (mirrors FEAT-012 ST-04 AC5's own test note: "not by changing TZ mid-test"). Separate case for bare `time` (`HH:mm`, no date component) proving it is parsed via explicit parts, not `new Date('HH:mm')` | `readonlyDisplay.logic.test.ts` (extend) |
| AC3 | The call-site half (no local fork): a test imports `formatLocaleDate` from the package's real public entry point and asserts `readonlyDisplay.ts` calls that same imported binding (spy on the module import, assert it is invoked rather than reimplemented inline). The coordination half (FEAT-012 spec/docs/`specs/components.md` updated) is not code behaviour and is not unit-testable; see "Untestable criteria" below | `readonlyDisplay.logic.test.ts` (extend); manual/process checklist item 3 below |
| AC4 | An unparseable `date`/`time`/`datetime-local` value (one case per type, e.g. `'not-a-date'`) renders the raw stored string verbatim, throws nothing, and is not treated as empty (`isEmpty` false, no `—` placeholder) | `readonlyDisplay.logic.test.ts` (extend) |
| AC5 | Regression guard: ST-02's full non-date-type assertions in `readonlyDisplay.logic.test.ts`/the readonly-rendering suite stay green unmodified (run the full suite, not just new cases). New case: a parseable date-ish value now renders the locale-formatted string, not the raw stored passthrough ST-02 shipped as a placeholder | `readonlyDisplay.logic.test.ts` (extend, no edits to ST-02's existing cases) |
| AC6 | Readonly `checkbox` renders the pack's boolean-label key(s) when a pack is active (extend ST-02's hardcoded-fallback cases with a pack-present case); a second case confirms precedence still favours an explicit per-field override over the pack, matching the feature's `??` precedence philosophy | `StarterFormTemplate.checkbox.logic.test.ts` (extend, file already exists from ST-02) |

### Edge cases to tests
- `time` with no date component: covered in the AC2 row (explicit-parts parsing, not `new Date('HH:mm')`).
- `datetime-local` value whose wall clock would cross a calendar day boundary under a naive local-timezone interpretation: the AC2 row's case (a) value is deliberately chosen to exercise this under the CI timezone itself, and the independently-computed expected value (case b) proves the result is correct by construction, not by coincidence of Amsterdam's own offset.
- FEAT-012 ships a different locale-setting shape than the feature's illustrative `(fieldMetadata, value, locale, pack)` call: not a separate test, but a standing instruction to the developer (restated here so it is not lost): adapt the call site to the shipped signature, never add a second locale mechanism. `publicApiSurface.test.ts` (existing file) should be checked for whether it needs no change here, since this story adds no new starter export.

### States from the feature's states policy applicable to this slice
- **Error.** The unparseable-value fallback (AC4) is this slice's error-equivalent state; covered above. No new `.sft-error` markup is introduced.
- **Empty.** Unaffected: an empty `date`/`time`/`datetime-local` value already renders the `—` placeholder via ST-02's generic empty check, upstream of this slice's branch; no new test needed, confirmed by reading ST-02's architecture (the date-ish branch only swaps the non-empty formatting call).
- **Loading / pristine / invalid / valid / disabled.** Not applicable: this slice touches only read-only display text, no input control, no async operation.

### Stack-specific regression classes
- **Reactivity.** Per the FEAT-012 architecture, chrome strings re-resolve for free because the template reads `s.settings` reactively and passes resolved values as plain reactive props; `resolvePackText`/the date util are pure functions of already-tracked sources and add no new reactive source. This slice's call site must follow the same shape. One test: with an active pack set reactively through `settings`, flip the pack (or the locale override) after mount and assert the readonly date text updates without remounting the field, closing the loop that a frozen-at-mount read would miss.
- **Async cancellation.** Not applicable: `Intl.DateTimeFormat`/the wall-clock parsing are synchronous; no async operation is introduced.
- **State migrations.** Not applicable: no persisted schema or stored-value shape changes.

### Coverage
New code in this story's own scope is the call-site wiring in `readonlyDisplay.ts` (the date-ish branch swapped to call the real util, per AC5) and the checkbox pack-label wiring (AC6); both are fully exercised by the table above, with no knowingly uncovered branch. The actual `time`/`datetime-local` UTC-parsing logic inside `formatLocaleDate` itself is FEAT-012's exported surface (per AC3); its own unit coverage is FEAT-012's responsibility (extending FEAT-012 ST-04's `dateDisplay.logic.test.ts`-style file), not duplicated here, but this story's AC2 cases exercise it end to end through the call site regardless. Run `pnpm -r ci:test:coverage` after implementation and confirm statement/branch/function coverage does not regress against the pre-story baseline.

### Environment quirks
- `pnpm -r ci:test:coverage` sets `TZ=Europe/Amsterdam`; AC2's tests must not rely on that alone (see the mapping row above) because Amsterdam's offset is never negative, so a day-boundary-crossing bug class could in principle go undetected by a test that only trusts the ambient TZ's own arithmetic rather than an independently computed expected value.
- No visual baseline/container requirement: this slice adds no new markup (text-only change inside `.sft-readonly-value`), so no Playwright screenshot is owed beyond whatever ST-04 (docs guide/example) already needs for the page as a whole.

### Regression risk
- `readonlyDisplay.ts` is shared by every readonly field type (ST-02); a mistake in the date-ish branch dispatch could regress non-date types. Guarded by re-running ST-02's full suite unmodified (AC5's row).
- `StarterFormTemplate.checkbox.logic.test.ts`'s existing hardcoded-fallback case (ST-02's AC9) must keep passing for the pack-absent path; only a pack-present case is added, nothing existing is edited.
- FEAT-012 ST-04's own `date` read-only display behaviour must stay unchanged (AC1): guarded by FEAT-012's own `dateDisplay.logic.test.ts`-equivalent suite, not retested here beyond the delegation check.
- ST-04 (this feature's docs/example story) depends on this story's date-demo paragraphs; if this story stays parked, ST-04 continues using ST-02's raw-string fallback, per the feature's slicing seams, so parking this story does not block ST-04.

### Untestable criteria and rewrite proposal
- **AC3, as worded, conflates a testable code requirement with a non-code coordination requirement.** The "adapts to whatever parameter shape FEAT-012's shipped `formatLocaleDate` actually takes" half is testable (the delegation test in the AC3 row). The "reflected in FEAT-012's own spec/docs and `specs/components.md`, coordinated with FEAT-012's owners/spec" half is a documentation/process outcome, not runtime behaviour; no unit test can observe it. `PROPOSED (lite review)`: keep AC3's wording as-is (it is accurate, not wrong), but split its verification in this QA plan as done above: a code test for the delegation half, and manual/process checklist item 3 below for the coordination half, so neither half is silently dropped by assuming the other covers it.

### Manual verification checklist
1. In a real browser (Storybook or docs demo), render readonly `date`, `time`, and `datetime-local` fields under both the English pack and the Dutch worked example, in light and dark mode, and confirm the displayed text is locale-correct and matches the stored value's wall clock exactly (no day/hour shift).
2. In the same demo, toggle the active pack live and confirm the readonly checkbox Yes/No label and the date-ish readonly text both update without a page reload, matching the feature's live-switch promise.
3. Confirm FEAT-012's own spec (`specs/FEAT-012-starter-i18n/spec.md` and the relevant story under its `stories/`), its docs, and `specs/components.md` have actually been updated to document the `time`/`datetime-local` extension to `formatLocaleDate` and the new `StarterLanguagePack` boolean-label key(s), per AC3's coordination requirement. This is a process check, not a browser check.

## Review

Lite review (blockers only), checked against the live source and the approved feature spec, not only reasoned about.

1. **(blocker, resolved) FEAT-012's hard dependency was unmet at prep time.** It has since been met, re-checked directly against the live repo during story prep:
   `DECIDED (research)`: the blocker is lifted; the story proceeds against the shipped shapes below.
   Why: FEAT-012 is merged and archived (`specs/archive/FEAT-012-starter-i18n/`); ST-02 of this feature is `done` and its artifacts exist. The one-time adjustment the QA plan reserved for "whatever actually ships" resolves to:
   - `formatLocaleDate(value: string, locale: string, options?: Intl.DateTimeFormatOptions)` in `packages/starter/src/dateDisplay.ts`, exported from the package root; date-only (`YYYY-MM-DD`), returns the raw string on no match, formats via UTC-constructed parts with a cached `Intl.DateTimeFormat`. The `time`/`datetime-local` extension goes here, following the same explicit-parts/UTC technique.
   - Locale resolution: `resolvePackLocale(settings)` from `packages/starter/src/languagePack.ts` (active pack's `locale`, overridable by `settings.locale`, default `'en-US'`); the readonly call sites thread this through rather than adding a second locale mechanism.
   - `formatReadonlyValue(fieldMetadata, value, pack?)` in `packages/starter/src/readonlyDisplay.ts` already reserves the `pack?: ReadonlyDisplayPack` swap point for the checkbox labels (AC6); every template call site currently omits it. `StarterLanguagePack` has no boolean-label key yet, so AC6 adds one (nested group object, matching the pack's existing `password.strengthLabels`-style shape), which is the coordinated FEAT-012 surface extension AC3 governs.
   - QA-plan file names all resolved as predicted: `readonlyDisplay.logic.test.ts`, `StarterFormTemplate.checkbox.logic.test.ts`, and FEAT-012's `dateDisplay.logic.test.ts` all exist.
   Sources: live repo state (`specs/archive/FEAT-012-starter-i18n/spec.md`, `packages/starter/src/dateDisplay.ts`, `packages/starter/src/languagePack.ts`, `packages/starter/src/readonlyDisplay.ts`, `packages/starter/src/index.ts`, `packages/starter/src/__tests__/`).

2. **(should-fix, resolved) AC3 is partially untestable as a single criterion** (the code-delegation half is testable, the spec-coordination half is not). `PROPOSED (lite review)`: resolved in the QA plan's "Untestable criteria and rewrite proposal" above by splitting the verification into a code test and a manual/process checklist item, without changing AC3's wording (it is accurate, just two-part).

3. **Consistency with the approved feature design/architecture: no issue found.** AC2 correctly restates finding 9's resolution (parse wall-clock parts, format as UTC, not a naive local-timezone `Date` construction). AC3 correctly restates finding 4's resolution (adapt to FEAT-012's shipped signature, no local fork). AC6 correctly implements finding 3's `DECIDED (maintainer)` (checkbox labels sourced from the pack). Nothing in this story contradicts a `DECIDED` entry or overrides the feature spec locally.

4. **Dependencies on other stories: already explicit, no issue found.** The story's own Architecture reference states the ST-02 dependency and the FEAT-012 hard dependency explicitly, and names the downstream effect on ST-04 (which can use ST-02's fallback until this story lands). No change needed.

**Status history.** First set to `awaiting-discussion` when finding 1 was an unresolved blocker (unmet external dependency). On the later `/spec:continue` pass the dependency re-check found FEAT-012 merged and ST-02 shipped (finding 1, resolved above); with nothing left open the mechanical rule yields `awaiting-approval`, and the story gate was crossed under the feature approval's delegation (`approved_by: auto (delegated by feature approval)`).

## Implementation notes

Resumed from a previously interrupted implementation pass; the working tree already carried most of this story's code and tests. Reviewed the existing diff against the live source and the QA plan, found it correct and complete against the shipped FEAT-012 shapes, and finished the remaining gaps rather than redoing the work.

- `packages/starter/src/dateDisplay.ts`: `formatLocaleDate(value, locale, options?)` extended with `DATE_TIME_PATTERN` (`YYYY-MM-DDTHH:mm`, optional `:ss`) and `TIME_PATTERN` (`HH:mm`, optional `:ss`) branches alongside the existing date branch, each parsing explicit parts and anchoring to `Date.UTC(...)` before formatting (defaults `{ dateStyle: 'long', timeStyle: 'short' }` for datetime-local, `{ timeStyle: 'short' }` for time), matching the date branch's existing technique. A value matching none of the three shapes still returns unchanged (AC2, AC4).
- `packages/starter/src/readonlyDisplay.ts`: the date-ish branch (`date`/`time`/`datetime-local`) now calls the real imported `formatLocaleDate` with `pack?.locale ?? 'en-US'`; no local fork. `ReadonlyDisplayPack` gained `locale?`, `checkboxTrueLabel?`, `checkboxFalseLabel?` as the one swap point every call site threads through (AC1, AC3, AC5).
- `packages/starter/src/StarterFormTemplate.vue`: new `readonlyPack(s)` helper builds a `ReadonlyDisplayPack` from `resolvePackLocale(s.settings)` (the same locale resolution `numberLocale` already uses, no second locale mechanism) and the active pack's `checkbox.trueLabel`/`checkbox.falseLabel` via `packText`, with the English defaults as the final fallback. Every `formatReadonlyValue` call site (the two `FormField` slots, the checkbox slot, and the scalar choice-array-item branch) now threads it, so a readonly date-ish value and a readonly checkbox stay reactive to pack/locale changes (settings read through `s.settings`, no frozen-at-mount value).
- `packages/starter/src/languagePack.ts`: `StarterLanguagePack` gained a `checkbox?: { trueLabel?, falseLabel? }` group (matching the existing `password.strengthLabels`-style shape); `enStarterPack.checkbox` ships `{ trueLabel: 'Yes', falseLabel: 'No' }`. Removes ST-02's hardcoded English fallback at the call site, while `formatReadonlyValue` itself still has an English fallback for a caller that supplies no pack at all (AC6).
- Coordinated the extension into FEAT-012's own archived spec and its ST-04 story spec (both amended with a short note pointing back at this story), per AC3's non-code coordination half; `specs/components.md`'s starter row documents the `time`/`datetime-local` extension and the `checkbox.trueLabel`/`checkbox.falseLabel` pack keys.
- Docs: `docs/guide/starter-template.md`'s "Dates, times, and date-times" section and the locale-aware date display reference paragraph rewritten to describe the locale-formatted behaviour (dropping the "raw string today" framing); the chrome-translation intro sentence now lists the readonly checkbox Yes/No labels; `docs/examples/readonly-vs-disabled.md` and its demo component's inline comment updated to match; `docs/reference/starter-field-properties.md`'s readonly paragraph updated. `docs/.vitepress/theme/components/nlStarterPack.ts` gained the Dutch `checkbox: { trueLabel: 'Ja', falseLabel: 'Nee' }` entry so the worked example stays complete.
- Tests follow the QA plan's mapping: `dateDisplay.logic.test.ts` and `readonlyDisplay.logic.test.ts` gained `time`/`datetime-local` cases including an independently-computed (`Date.UTC`-derived, not trusting the ambient `TZ=Europe/Amsterdam`) expectation for a `00:15` wall-clock value, a bare-`HH:mm` explicit-parts case, and the unparseable-value fallback; `readonlyDisplay.logic.test.ts` also asserts the call site delegates to the real imported `formatLocaleDate` (spy-based) rather than reimplementing it. `StarterFormTemplate.readonly.logic.test.ts` gained per-type date/time/datetime-local rendering cases plus a live pack-switch reactivity case (flips `settings.activePack` after mount, asserts the readonly date text re-formats without remounting). `StarterFormTemplate.checkbox.logic.test.ts` gained pack-present, pack-absent-fallback, and lookup-function-pack cases for the checkbox labels. `languagePack.test.ts` asserts `enStarterPack.checkbox` matches the shipped defaults.
- No new changeset: appended a follow-up sub-bullet to the existing `.changeset/readonly-vs-disabled-field-states.md` describing the date/time/datetime-local locale formatting and the checkbox pack-label wiring, framed by business purpose (a view page reading naturally instead of showing an ISO-ish code).
- No deviation from the story's architecture reference or public-surface scope: no new starter export, no new `StarterFieldProperties`/`StarterSettingsProperties` member.

### Checks run
- `pnpm run ci:lint`: clean.
- `pnpm run ci:typecheck`: clean.
- `TZ=Europe/Amsterdam pnpm run ci:test`: core 1009/1009, starter 1137/1137, docs 108/108, all passing.
- `pnpm -r ci:test:coverage`: starter 99.76% stmts / 95.36% branch / 95.57% funcs / 99.76% lines; `dateDisplay.ts`, `readonlyDisplay.ts`, and `languagePack.ts` all 100/100/100/100. Core 98.49% stmts / 93.14% branch / 98.37% funcs / 98.49% lines (untouched by this story). No regression against the project's baseline.
- `pnpm build` (core, starter) then `npx vitepress build` inside `docs/`: both succeed, confirming the `link:*`-consumed `dist/` reflects this story's exports and the VitePress site compiles.
- No visual/UI markup changed (text-only swap inside the existing `.sft-readonly-value`), so no new screenshot is owed beyond what ST-04's guide/example page already needs.

## Verification report

### Checks run (re-verified independently, not taken on the developer's word)
- `pnpm run ci:test` (the full `pnpm run ci` script itself hits the pnpm builtin `ci` install command when nested recursively under `-r`, a known pre-existing repo quirk, not caused by this story; ran the scoped `ci:test`/`ci:lint`/`ci:typecheck` variants instead, matching what the full script's constituent parts would run): core 1009/1009, starter 1137/1137, docs 108/108, all passing.
- `pnpm run ci:lint`: clean (core, starter, docs/.vitepress, docs/guide, playgrounds/storybook).
- `pnpm run ci:typecheck`: clean (core, starter, playgrounds/storybook).
- `pnpm -r ci:test:coverage`: core 98.49/93.13/98.37/98.49 (stmt/branch/func/line), starter 99.76/95.36/95.57/99.76. `dateDisplay.ts`, `languagePack.ts`, `readonlyDisplay.ts` all 100/100/100/100. Matches the developer's reported numbers exactly; no regression.
- `pnpm docs:test`: 108/108 passing (pure docs modules, including `nlStarterPack.test.ts`).
- `pnpm docs:build`: vitepress build succeeds.
- `pnpm build` (core, starter): both build cleanly.

### Acceptance criteria
| AC  | Verdict | Evidence |
| --- | ------- | -------- |
| AC1 | Pass | `readonlyDisplay.ts`'s date-ish branch calls the real imported `formatLocaleDate`; `readonlyDisplay.logic.test.ts` ("formats a stored date through the real formatLocaleDate under the given locale", "delegates to the real formatLocaleDate rather than reimplementing the formatting locally" via `vi.spyOn`). `date` behaviour unchanged from FEAT-012 (existing date test cases untouched). |
| AC2 | Pass | `dateDisplay.ts` adds `DATE_TIME_PATTERN`/`TIME_PATTERN`, parsing explicit parts and anchoring to `Date.UTC(...)`. Tests in `dateDisplay.logic.test.ts` and `readonlyDisplay.logic.test.ts` use a `00:15` wall-clock value and compute the expected string independently via `Date.UTC`/`timeZone: 'UTC'`, not by trusting the implementation under the ambient `TZ=Europe/Amsterdam`. Bare `HH:mm` (no date part) is proven to need explicit-parts parsing via `Number.isNaN(new Date('00:15').getTime())`. |
| AC3 | Pass (split per QA plan) | Code half: `readonlyDisplay.logic.test.ts`'s spy-based delegation test. Process half: `specs/archive/FEAT-012-starter-i18n/spec.md` and its `ST-04-date-field-type/spec.md` both carry an "Amendment (coordinated extension from FEAT-016 ST-03)" note describing the `time`/`datetime-local` extension; `specs/components.md`'s starter row documents both the `formatLocaleDate` extension and the new `checkbox.trueLabel`/`falseLabel` pack keys. Confirmed by direct inspection, not assumed. |
| AC4 | Pass | `it.each` cases for unparseable `date`/`time`/`datetime-local` values in both `dateDisplay.logic.test.ts` and `readonlyDisplay.logic.test.ts` assert the raw string is returned unchanged, `isEmpty: false`, no throw. |
| AC5 | Pass | ST-02's full non-date-type suite ran unmodified and green (33 tests in `readonlyDisplay.logic.test.ts`, 29 in `StarterFormTemplate.readonly.logic.test.ts`). New per-type date/time/datetime-local rendering cases confirm the locale-formatted path replaced the raw passthrough. |
| AC6 | Pass, with one QA-plan gap noted | `StarterFormTemplate.checkbox.logic.test.ts` adds pack-present, pack-absent-fallback (unmodified from ST-02), and lookup-function-pack cases. `enStarterPack.checkbox` and `nlStarterPack`'s Dutch counterpart both ship. **Gap**: the QA plan's AC6 test-mapping row also promised "a second case confirms precedence still favours an explicit per-field override over the pack," but no such per-field override property exists anywhere in `StarterFieldProperties` (confirmed by grep) and none was introduced by this story (consistent with the story's own "no new `StarterFieldProperties` member" claim) — so there is nothing for that case to exercise. This looks like a QA-plan carry-over from the general cascade philosophy rather than a real missing capability; it does not block AC6's actual requirement (pack-sourced labels, hardcoded fallback removed), which is met and tested. |

### Edge cases and reactivity regression
- Bare `time` (no date component): covered (AC2 row).
- `datetime-local` wall-clock day-boundary case: `00:15` cases in both test files compute the expected value via `Date.UTC`, independent of the implementation and of the ambient `TZ`, satisfying the "not by changing TZ mid-test" requirement.
- Reactivity: `StarterFormTemplate.readonly.logic.test.ts`'s "readonly date text updates live when the active pack/locale changes" test flips a `reactive` `settings.activePack` after mount and confirms the readonly date re-formats (`en-US` → `nl-NL`) without remounting, closing the "frozen-at-mount" regression class named in the QA plan.

### Prototype comparison
No visual delta: this story is a text-only swap inside the existing `.sft-readonly-value` chrome shipped by ST-02/sibling stories; `readonly-date`/`readonly-time`/`readonly-datetime` in the prototype already showed locale-formatted sample values illustratively, and this story makes that real. No new markup, no new CSS class, both color modes unaffected (no mode-specific code touched). No screenshot owed per the story's own "no visual baseline" note; confirmed no `:style`/new class additions in the diff.

### Compliance findings
- `specs/components.md` updated for the starter row (formatLocaleDate's time/datetime-local extension, `ReadonlyDisplayPack.locale`, `StarterLanguagePack.checkbox`). Verified by direct inspection.
- Documentation: `docs/guide/starter-template.md` ("Dates, times, and date-times" section rewritten from "raw string today" to locale-formatted behaviour; language-pack intro mentions the checkbox labels; the date reference paragraph extended to time/datetime-local), `docs/reference/starter-field-properties.md` (readonly paragraph updated), `docs/examples/readonly-vs-disabled.md` and its demo component's inline comment, `docs/.vitepress/theme/components/nlStarterPack.ts` (Dutch checkbox labels added for the worked example). All verified present and accurate against the actual code.
- Release bookkeeping: no new changeset; a follow-up sub-bullet was appended to the existing `.changeset/readonly-vs-disabled-field-states.md`, leading with business purpose ("a view page reads like a document... instead of showing an ISO-ish code"), matching the story's Architecture reference instruction.
- No spec/story/process references found in any changed code or test file (grepped for `FEAT-`, `ST-`, `AC[0-9]`, `ADR`, `QA plan`: zero matches).
- No new starter export, no new `StarterFieldProperties`/`StarterSettingsProperties` member: confirmed by reading the diff and `publicApiSurface.test.ts` passing unmodified.
- Public surface rule compliance: the only new surface is FEAT-012's own exported `formatLocaleDate` signature widening and `StarterLanguagePack.checkbox`, both coordinated extensions documented at FEAT-012's own spec per AC3, not a silent local fork.
- No silent deviation from the feature/story architecture found: call-site wiring, cascade reuse (`numberLocale`/`resolvePackLocale`), and pack-threading at every call site (two `FormField` slots, the checkbox slot, the scalar choice-array-item branch) all match the Implementation notes exactly.

### Overall verdict: Pass

This story's own scope (date/time/datetime-local locale formatting wired to FEAT-012's real `formatLocaleDate`, and readonly checkbox labels wired to `StarterLanguagePack`) is fully implemented, tested, documented, and coordinated per AC3. The one QA-plan gap (AC6's untested "explicit per-field override" case, for which no such override property exists) does not represent missing functionality and does not block the pass.

This is the last open story of FEAT-016 per its spec's story list; with ST-03 now `done`, the feature itself can move to `done` once the maintainer confirms no other story remains open.
