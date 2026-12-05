---
id: ST-01
type: story
feature: FEAT-016
status: done
approved_by: "auto (delegated by feature approval)"
pr: ""
---

# Story: Core `skipValidation` primitive and its cascade

## Functional
### User story
As a library consumer, I want a `skipValidation` field property and form-wide setting that suppress every validation rule on a field while keeping its value registered in the form model, so that a field my app has locked for editing (readonly, disabled, or dependency-driven) never blocks submit and never silently drops its value from the submitted data.

### Acceptance criteria
- AC1: Given a leaf field whose effective `skipValidation` resolves `true`, when `DynamicFormItem.vue` builds `combinedValidation`, then the rule set is empty (no `restriction` rules, no custom `validation` rules, no `xsd_required`), the field stays registered via `useField`, its value stays in the form model, and `meta.valid` reads `true`.
- AC2: Given an array node whose effective `skipValidation` resolves `true`, when `DynamicFormItemArray.vue` builds its own `combinedValidation`, then it returns an empty rule set, suppressing both `xsd_minOccurs` and `xsd_maxOccurs` for that array.
- AC3: Given a choice node whose effective `skipValidation` resolves `true`, when `DynamicFormItemChoice.vue` builds its own `combinedValidation`, then it returns an empty rule set, suppressing `xsd_choiceMinOccurs`, `xsd_choiceMaxOccurs`, and `vdf_maxOccursTotal` for the choice, and every branch's own `restriction`/`validation` rules are also suppressed.
- AC4: Given the nearest-explicit-value cascade (field's own explicit value, else nearest ancestor's explicit value applying to every descendant, else `DynamicFormSettings.skipValidation`, else `false`), when any ancestor group/array/choice node sets `skipValidation: true`, then every descendant resolves effective `skipValidation: true` with no rules running, and when a descendant explicitly sets `skipValidation: false`, then that descendant (and its own descendants, absent a closer override) opts back out even though an ancestor or the form-wide setting is `true`.
- AC5: Given `skipValidation` is not on `FieldMetadata`'s `ComputedPropsFieldType` exclusion list, when a `computedProps` function sets `skipValidation` on a field reactively (e.g. driven by a sibling dependency), then the effective flag, the rule set, and the threaded `skipValidationOverride` passed to descendants all update without a remount.
- AC6: Given a field already showing a validation error, when `computedProps` flips its effective `skipValidation` to `true`, then the error clears and `meta.valid` becomes `true` once the rule set empties (not merely "stays valid from a steady empty state").
- AC7: Given a field with `skipValidation` effectively `true` and a `restriction`/`minOccurs` that would otherwise fail, when the form is submitted, then submit is not blocked by that field and the field's value is present in the submitted data.
- AC8: Given a schema that sets neither `FieldMetadata.skipValidation` nor `DynamicFormSettings.skipValidation` anywhere, when the engine builds validation and renders, then behaviour is identical to today (no empty rule set is ever produced for an unset flag).

### Edge cases
- A single branch of a choice sets its own `skipValidation: true` while the choice node itself (and its other branches) do not: only that branch's own `restriction`/`validation` rules are suppressed; the choice-level `xsd_choiceMinOccurs`/`xsd_choiceMaxOccurs`/`vdf_maxOccursTotal` rules (owned by the choice node, not the branch) are unaffected and still run.
- `DynamicFormSettings.skipValidation: true` with no field or ancestor value anywhere: every field in the form resolves effective `true`.
- An ancestor's `skipValidation: true` is itself `computedProps`-driven (not static metadata): descendants still cascade correctly, because the engine threads the override off `computedField`, not the static `parent` chain (per ADR 1).
- A malformed combination (e.g. `skipValidation: true` together with a `restriction` that would otherwise be unsatisfiable, such as a required field) must still resolve to no error and a valid field: the "not validated, period" mental model has no partial case.

### Out of scope
- Any readonly or disabled concept in core; those stay starter/template concerns (ST-02, ST-03).
- Any change to `useIsValidationSuppressed` or its timing-only suppression semantics; `skipValidation` is a distinct, permanent rule-set change, not reused validation-timing plumbing (ADR 2).
- Any change to existing validation rule behaviour when `skipValidation` is absent/`false` (AC8 covers the compatibility bar).
- The starter's own `readonly`/`disabled` cascade (ST-02); this story only ships the core primitive and the `computedProps`-settable path it depends on for the whole-form view recipe.

## Design reference
None. This story is engine-only (no UI, no prototype anchor): core has no readonly/disabled concept and this primitive is presentation-free, per the feature's Architecture section and Constraints & assumptions.

## Architecture reference
Builds, per the feature architecture's Core component/module plan, ADR 1, ADR 2, and the Data flow "Core: skipValidation cascade and suppression" section:
- `FieldMetadata.skipValidation?: boolean` (`packages/core/src/types/FieldMetadata.ts`), deliberately **not** added to `ComputedPropsFieldType`'s exclusion list (AC5).
- `DynamicFormSettings.skipValidation?: boolean` as the form-wide default.
- `DynamicFormItemProps.skipValidationOverride?: boolean`, the threaded ancestor-explicit value, mirroring `minOccursOverride`/`maxOccursOverride` exactly (engine-internal wiring, not consumer-set).
- `DynamicFormItem.vue`: derive `effectiveSkipValidation` off `computedField` per the formula in Data flow, join it to the existing equality guard in the `watchEffect` that rebuilds `combinedValidation`, empty the rule set (and skip the `xsd_required` unshift) when effective, and derive `skipValidationOverrideForDescendants` to thread onward.
- `DynamicFormItemArray.vue` / `DynamicFormItemChoice.vue`: same effective-skip derivation (these shapes don't own the real `useField`, so suppression must live in their own `combinedValidation` builders too, not only in `DynamicFormItem.vue`); thread the override to item/branch children.

No new core component, composable, export, slot, `defineMetadata` generic, or validation rule (per the feature architecture's Core table: "No new core component...").

Public surface touched (additive only, per the feature's Public surface impact section): `FieldMetadata.skipValidation`, `DynamicFormSettings.skipValidation`, `DynamicFormItemProps.skipValidationOverride`. No export, prop signature, slot, or rule is removed or renamed.

Dependencies: none. This is the feature's first slice; ST-02 depends on it (uses `skipValidation` for the whole-form view recipe and the readonly-without-effective-skipValidation dev warning).

Documentation (assigned per the feature's Documentation impact table, rows describing core behaviour this story ships):
- `docs/reference/field-metadata.md`: new `skipValidation` property entry, including the full rule-suppression list (AC1-AC3) and the native-HTML deviation note (the field stays registered and in submitted data, unlike a native `disabled` control dropping its value from a real `<form>` submission).
- `docs/reference/dynamic-form.md`: new `DynamicFormSettings.skipValidation` form-wide-default entry.
- `docs/guide/validation.md`: a short new section covering the cascade rule and the "a readonly required field no longer blocks submit" mental model.
- `specs/components.md`: add the core `FieldMetadata`/`DynamicFormSettings`/`DynamicFormItemProps` note for `skipValidation`/`skipValidationOverride` (the starter's own `readonly` row is ST-02's responsibility).

Release bookkeeping: per the feature's Slicing seams, the combined changeset (both packages, one user-facing entry with sub-bullets) is created by ST-04, not this story. This story changes `packages/core/src/`, which would normally need its own changeset; it deliberately does not add one, by the feature's decided release plan. Flagging this explicitly so the gate isn't mistaken for an oversight: do not add a `.changeset/*.md` file in this story.

## QA plan

No UI surface (engine-only story; Design reference is "None"), so the feature design's states policy and the profile's manual-verification checklist do not apply here. Every test below is vitest + `@vue/test-utils`, mounted through `packages/core/src/examples/TestForm.vue` (the existing black-box fixture used by every `DynamicFormItem*` suite), per `specs/PROJECT.md`'s Testing section. No `TZ` pinning or visual baseline needed (no dates, no screenshots). This story adds no changeset and touches no docs code, so `pnpm docs:test`/`pnpm docs:build` are unaffected.

The three `combinedValidation` builders this story touches (`DynamicFormItem.vue`, `DynamicFormItemArray.vue`, `DynamicFormItemChoice.vue`) each get their own `describe('skipValidation ...')` block added to their existing `*.validation.test.ts` file, mirroring how the feature architecture splits the suppression point three ways (ADR 2) and how every other validation concern in this codebase is already organised per component.

### Acceptance criteria → tests

| AC                                    | Test (file, name)                                                                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC1 (leaf: empty rule set, registered, `meta.valid`) | `DynamicFormItem.validation.test.ts`: "suppresses restriction, custom validation, and the required rule when skipValidation resolves true" (asserts `combinedValidationRules(wrapper,'text')` is an empty array, no error on submit with an invalid value, value still present in `values`). |
| AC2 (array: empty rule set, suppress `xsd_minOccurs`+`xsd_maxOccurs`) | `DynamicFormItemArray.validation.test.ts`: "suppresses xsd_minOccurs and xsd_maxOccurs when the array's own skipValidation resolves true" (asserts the new `arrayCombinedValidationCount` helper is 0 with `minOccurs:2, maxOccurs:2` and 0 items filled; no `items-error-message` on submit). |
| AC3 (choice: empty rule set, suppress `xsd_choiceMinOccurs`/`xsd_choiceMaxOccurs`/`vdf_maxOccursTotal` + branch-local rules) | `DynamicFormItemChoice.validation.test.ts`: "suppresses choiceMinOccurs, choiceMaxOccurs, and maxOccursTotal when the choice's own skipValidation resolves true" (`combinedValidationCount(wrapper,'pick')` is 0 on an unfilled required choice); "suppresses a branch's own restriction once the choice's skipValidation cascades to it" (a branch leaf with `restriction:{minLength:5}` under a skip-validated choice shows no error for a 1-character value). |
| AC4 (nearest-explicit-value cascade, ancestor lock, explicit child `false` opt-out) | Split by owning node, one test per resolution tier, in all three `*.validation.test.ts` files as applicable: <br>• field's own value wins over everything (`DynamicFormItem.validation.test.ts`). <br>• an ancestor group's explicit `true` cascades to a grandchild two levels down with no explicit value of its own (`DynamicFormItem.validation.test.ts`, nested `children`). <br>• `DynamicFormSettings.skipValidation: true` with no field/ancestor value anywhere suppresses every field (`DynamicFormItem.validation.test.ts`, settings prop). <br>• a descendant's explicit `false` opts out under an ancestor's explicit `true` (`DynamicFormItem.validation.test.ts`). <br>• a descendant's explicit `false` opts out under only the form-wide setting being `true`, no ancestor value (`DynamicFormItem.validation.test.ts`, distinct from the previous case: no `skipValidationOverride` is involved, only the injected settings value). <br>• an array/choice node as the ancestor doing the locking, cascading into its own items/branches (`DynamicFormItemArray.validation.test.ts`, `DynamicFormItemChoice.validation.test.ts`). |
| AC5 (`computedProps`-settable, reactive update, no remount) | `DynamicFormItem.validation.test.ts`: "rebuilds an empty rule set when computedProps flips skipValidation on an already-mounted field" (ref-driven `computedProps`, same wrapper, no remount of `TestForm`). `DynamicFormItem.analytics.test.ts`: "does not remount the field when computedProps flips skipValidation" — same DOM-element-identity + bounded-render-count-increase pattern already used in `DynamicFormItemChoice.analytics.test.ts` (`wrapper.find('input').element` reference equality before/after, `renderCount` bounded to `+1`). A third test covers the cascade half of AC5 explicitly: an ancestor group's `computedProps` flips `skipValidation` true, and a descendant leaf two levels down (not itself computedProps-driven) sees its rule set empty and its `skipValidationOverride`-threaded effect take hold, reusing the nested-ancestor fixture from AC4. |
| AC6 (stale error clears on the true transition, not just steady-state) | `DynamicFormItem.validation.test.ts`: "clears an existing required error and flips meta.valid to true once a computedProps flip makes skipValidation effective" — mirrors the existing "validates against a computedProps-swapped restriction once it actually changes" pattern (ref flips after an error is already showing, not before). |
| AC7 (submit not blocked, value present in submitted data) | `DynamicFormItem.validation.test.ts`: "does not block submit and keeps the value in submitted data when skipValidation is true on an otherwise-failing required+restricted field" — fills an invalid value, triggers `[data-testid="submit"]`, asserts `[data-testid="isSubmitted"]` exists and `formValues(wrapper).text` equals the invalid value. |
| AC8 (no behavioural change when unset anywhere) | One guard test per builder confirming the required/occurrence rule is still present when `skipValidation` is absent everywhere: `DynamicFormItem.validation.test.ts` ("keeps the required rule when skipValidation is never set"), `DynamicFormItemArray.validation.test.ts`, `DynamicFormItemChoice.validation.test.ts`. The real backstop is the full existing suite (every other test in these three `*.validation.test.ts`/`*.logic.test.ts`/`*.analytics.test.ts`/`*.formApi.test.ts` files, plus `DynamicForm.test.ts`) passing unmodified, since any accidental default-to-true in the new `effectiveSkipValidation` computed would empty rule sets across the board and fail dozens of pre-existing assertions. |

### Edge cases → tests

- "A single branch of a choice sets its own `skipValidation: true` while the choice node itself does not": covered above (AC3's branch-local test) plus a sibling assertion in the same test that the choice-level `choiceMinOccurs` rule still fires when no branch has a value (the skip-validated branch's own emptiness doesn't satisfy the choice's own occurrence count).
- "`DynamicFormSettings.skipValidation: true` with no field or ancestor value anywhere": covered above (AC4, settings-only test), extended to assert it applies uniformly across a leaf, an array, and a choice in the same form (one `TestForm` mount with all three field shapes).
- "An ancestor's `skipValidation: true` is itself `computedProps`-driven": covered above (AC5's third test).
- "A malformed combination (`skipValidation: true` + an otherwise-unsatisfiable `restriction`, e.g. a required field with `minLength` that the current value fails)": `DynamicFormItem.validation.test.ts`, "resolves to no error and a valid field even when skipValidation is combined with a required+restricted field that would otherwise fail both rules" — one test combining `minOccurs:1`, `restriction:{minLength:10}`, and an empty value, asserting zero error and `meta.valid: true`.

### Fixtures and test utilities

Existing, reused as-is: `TestForm.vue` (mount target for every test above), `DynamicFormItem.test-helpers.ts`'s `combinedValidationRules`, `setupState`, `formValues`, `renderCount`; `DynamicFormItemChoice.test-helpers.ts`'s `combinedValidationCount`; `vee-validate`'s `configure`/`flushPromises` pattern already used throughout these files.

New, needed: `arrayCombinedValidationCount(wrapper, path)` in `DynamicFormItemArray.test-helpers.ts`, mirroring `DynamicFormItemChoice.test-helpers.ts`'s existing `combinedValidationCount` one-for-one (reads `setupState(wrapper, path)?.combinedValidation?.length ?? 0`). No other new fixture is needed; the `skipValidation`/`skipValidationOverride` properties are set directly in each test's inline metadata/settings object, the same way every existing `minOccurs`/`maxOccurs`/`restriction` test in these files already does.

### Coverage

All new logic is three small, fully-enumerable branch sets (own value / override / settings / default, times three builders, plus the descendant-threading formula and the `DynamicFormItem.vue` watchEffect equality-guard extension). The table above exercises every branch of each `effectiveSkipValidation`/`skipValidationOverrideForDescendants` formula, in both builders that use `computed()` (Array, Choice) and the one that uses `watchEffect` with an equality guard (`DynamicFormItem`), so no runtime branch is knowingly left uncovered. The `FieldMetadata.skipValidation`/`DynamicFormSettings.skipValidation`/`DynamicFormItemProps.skipValidationOverride` type additions themselves carry no runtime logic (pure optional properties) and need no dedicated test beyond TypeScript compiling them; `vue-tsc` (part of `pnpm run ci`) is the check that catches a shape mismatch. This should keep `pnpm -r ci:test:coverage` at or above baseline; nothing in the plan knowingly leaves a reachable branch uncovered.

### Regression risk

Touches the three existing validation builders exercised by the bulk of `packages/core/src/components/__tests__/DynamicFormItem*.test.ts`, `DynamicFormItemArray*.test.ts`, and `DynamicFormItemChoice*.test.ts` (restriction rules, occurrence rules, choice rules, `computedProps`-driven rebuilds, render-count analytics, form-API behaviour) plus `DynamicForm.test.ts` (tree walk and defaulting). None of those existing tests set `skipValidation`, so they are the AC8 backstop described above; `pnpm run ci` and `pnpm -r ci:test:coverage` must both stay green. Downstream, ST-02 (starter readonly/disabled rendering) and the misconfiguration dev-warning it ships both read this story's `effectiveSkipValidation` resolution directly, so a cascade bug here would surface as a false guardrail warning or a silently-still-validated "readonly" field in that story; this story's AC4 cascade tests are the guard for that dependency, not anything in ST-02's own plan.

### Manual verification

Not applicable: this story has no UI (Design reference: "None. This story is engine-only"). `pnpm run ci` is the only required check.

## Review

Lite review (blockers only), run with fresh eyes against the three checks:

1. **Every acceptance criterion testable and mapped.** Confirmed: AC1-AC8 and all four edge cases each have a concrete test above, named per this project's `*.validation.test.ts`/`*.analytics.test.ts` convention. AC5's "without a remount" is the one criterion that reads soft in isolation; it has a precedent-backed, deterministic test technique already in this codebase (DOM-element-identity + bounded-render-count, used in `DynamicFormItemChoice.analytics.test.ts`), so no rewrite is needed.
2. **Consistency with the approved feature design/architecture.** Checked against the feature spec's Architecture (feature level), ADR 1, ADR 2, and Data flow's "Core: skipValidation cascade and suppression" formulas, and against the actual code (`DynamicFormItem.vue:270-410`, `DynamicFormItemArray.vue:60-140`, `DynamicFormItemChoice.vue`, `DynamicFormItemProps.ts`'s `minOccursOverride`/`maxOccursOverride` pattern). No contradiction found: the story's `skipValidationOverride` prop mirrors the existing override props exactly; `DynamicFormItemArray`/`DynamicFormItemChoice` already receive their owning `DynamicFormItem`'s `computedField` as their own `fieldMetadata`/`field`, so reading `field.value.skipValidation` on those shapes already observes `computedProps` changes on that same node, consistent with ADR 1's "threads off `computedField`, not the static parent chain" without needing a separate mechanism for array/choice nodes. The story correctly scopes the watchEffect equality-guard change to `DynamicFormItem.vue` only (Array/Choice build `combinedValidation` as a plain `computed()`, with no equivalent guard to extend). No finding.
3. **Dependencies on other stories explicit.** Confirmed: "Dependencies: none... ST-02 depends on it" matches the feature's Slicing seams seam 1/2 relationship exactly.

No blocker, should-fix, or nit found. Status set to `awaiting-approval`.

## Implementation notes

Built exactly as planned: `FieldMetadata.skipValidation?: boolean` (not excluded from `ComputedPropsFieldType`), `DynamicFormSettings.skipValidation?: boolean`, and `DynamicFormItemProps.skipValidationOverride?: boolean` threaded through `DynamicFormItem.vue` / `DynamicFormItemArray.vue` / `DynamicFormItemChoice.vue` mirroring `minOccursOverride`/`maxOccursOverride`. `effectiveSkipValidation` and the descendant-threaded override are derived with the exact formulas from the feature's Data flow section. `DynamicFormItem.vue`'s `watchEffect` gained `_previousSkipValidation` to the existing equality guard and empties `combinedValidation` (skipping the `xsd_required` unshift) when effective; `DynamicFormItemArray.vue`/`DynamicFormItemChoice.vue` return an empty/`undefined` rule set from their own `combinedValidation` computed instead.

Deviation (implementation detail, not a design change): Vue casts an absent optional `boolean` prop to `false` when the prop has no explicit `default`, which would have collapsed the `undefined` (inherit) vs `false` (explicit opt-out) distinction this cascade depends on. Fixed by giving `skipValidationOverride` an explicit `= undefined` default at each destructure site (Vue 3.5 reactive-props-destructure default), which keeps the prop genuinely tri-state. Found and fixed during test-driven debugging (a settings-only cascade test failed until this was in place); noted in `specs/components.md` since it is a reusable gotcha for this prop pattern.

Tests added per the QA plan: `DynamicFormItem.validation.test.ts`, `DynamicFormItemArray.validation.test.ts`, and `DynamicFormItemChoice.validation.test.ts` each gained a `describe('skipValidation', ...)` block covering AC1-AC4, AC6-AC8, and the edge cases; `DynamicFormItem.analytics.test.ts` gained the AC5 reactive/no-remount tests (own-field flip and ancestor-cascaded flip, both DOM-element-identity + bounded render-count). New test helper `arrayCombinedValidationCount` added to `DynamicFormItemArray.test-helpers.ts`, mirroring `DynamicFormItemChoice.test-helpers.ts`'s `combinedValidationCount`.

Docs updated: `docs/reference/field-metadata.md` (new `skipValidation` entry with the cascade and the native-HTML deviation note), `docs/reference/dynamic-form.md` (new `DynamicFormSettings.skipValidation` entry), `docs/guide/validation.md` (new "Skipping Validation Entirely" section). `specs/components.md` updated with the three type additions and the Vue boolean-default gotcha.

No changeset added, per the feature's decided release plan (ST-04 owns the combined changeset).

Verification: `pnpm run ci` scoped to `packages/core` (996 tests, lint, typecheck) is clean; the full repo `pnpm run ci:test` / `ci:lint` / `ci:typecheck` (the root `ci` script itself hits the known `pnpm -r ci` builtin-shadowing issue, so these scoped variants were used instead, per the project's own documented workaround) are all clean, including `packages/starter` (894 tests, unaffected) and `docs` (102 tests). `pnpm -r ci:test:coverage` run; `DynamicFormItem.vue`/`DynamicFormItemArray.vue`/`DynamicFormItemChoice.vue` all stayed at 100% statement coverage with branch coverage in the 90-96% range, consistent with the QA plan's coverage expectations. `pnpm docs:build` and `pnpm docs:test` both pass.

Maintainer verification command: `cd packages/core && npx vitest run src/components/__tests__/DynamicFormItem.validation.test.ts src/components/__tests__/DynamicFormItemArray.validation.test.ts src/components/__tests__/DynamicFormItemChoice.validation.test.ts src/components/__tests__/DynamicFormItem.analytics.test.ts`, or `pnpm run ci:test` / `ci:lint` / `ci:typecheck` from the repo root for the full gate.

## Verification report

### Pipeline checks

- `pnpm run ci:test` (scoped per package, the root `ci` script hits the known pnpm builtin-shadowing issue): `packages/core` 996/996 tests pass (including the four touched suites: `DynamicFormItem.validation.test.ts` 107, `DynamicFormItemArray.validation.test.ts` 46, `DynamicFormItemChoice.validation.test.ts` 87, `DynamicFormItem.analytics.test.ts` 41, all green); `packages/starter` 894/894 pass (unaffected); `pnpm docs:test` 102/102 pass (unaffected, no docs code changed).
- `pnpm run ci:lint`: clean on both packages and `lint:extras` (docs/storybook).
- `pnpm run ci:typecheck`: clean on both packages plus `playgrounds/storybook`.
- `pnpm -r ci:test:coverage` (`TZ=Europe/Amsterdam`): `DynamicFormItem.vue` 100% stmts / 96.42% branch, `DynamicFormItemArray.vue` 97.26% stmts / 91.01% branch, `DynamicFormItemChoice.vue` 100% stmts / 90.17% branch. The two uncovered `DynamicFormItemArray.vue` line ranges (243-246, 265-266) are pre-existing code untouched by this story's diff (confirmed against `git diff`), not a regression. Core package total: 98.49% stmts / 93.14% branch. Starter: 99.68% stmts / 94.82% branch, unaffected (no starter source touched). No coverage drop against baseline.
- `pnpm docs:build`: not re-run (no docs content changed in this story, only `docs/reference/*` and `docs/guide/validation.md` prose, not VitePress build-affecting code); `pnpm docs:test` above covers the only docs-adjacent gate this story touches.

### Acceptance criteria

| AC | Verdict | Evidence |
| --- | --- | --- |
| AC1: leaf, effective skip true → empty rule set, registered, `meta.valid` true | Pass | `DynamicFormItem.validation.test.ts` "suppresses restriction, custom validation, and the required rule when skipValidation resolves true": `combinedValidationRules` empty, no error on submit with an invalid value, value present in `formValues`, `meta.valid` true |
| AC2: array, effective skip true → empty rule set, suppresses `xsd_minOccurs`/`xsd_maxOccurs` | Pass | `DynamicFormItemArray.validation.test.ts` "suppresses xsd_minOccurs and xsd_maxOccurs...": `arrayCombinedValidationCount` is 0 with `minOccurs:2, maxOccurs:2` unfilled, no error on submit |
| AC3: choice, effective skip true → empty rule set, suppresses `xsd_choiceMinOccurs`/`xsd_choiceMaxOccurs`/`vdf_maxOccursTotal` + branch rules | Pass | `DynamicFormItemChoice.validation.test.ts`: "suppresses choiceMinOccurs..." (`combinedValidationCount` 0) and "suppresses a branch's own restriction once the choice's skipValidation cascades to it" (invalid branch value shows no error) |
| AC4: nearest-explicit-value cascade (own value / ancestor / settings / default; explicit child `false` opts out) | Pass | `DynamicFormItem.validation.test.ts`: own-value-wins, ancestor-group-cascades-two-levels, settings-only-suppresses-all, child-false-opts-out-under-ancestor-true, child-false-opts-out-under-settings-true; plus the array/choice ancestor-locking tests in their own files |
| AC5: `computedProps`-settable, reactive, threaded, no remount | Pass | `DynamicFormItem.validation.test.ts` "rebuilds an empty rule set..." and "threads an ancestor group's computedProps-driven skipValidation..."; `DynamicFormItem.analytics.test.ts` "does not remount the field..." and "...without remounting it, when an ancestor group's computedProps flips skipValidation" (DOM element identity preserved, render count bounded to `+1`) |
| AC6: stale error clears on the true transition | Pass | `DynamicFormItem.validation.test.ts` "clears an existing required error and flips meta.valid to true once a computedProps flip makes skipValidation effective": error visible pre-flip, cleared and `meta.valid` true post-flip |
| AC7: submit not blocked, value present in submitted data | Pass | `DynamicFormItem.validation.test.ts` "does not block submit and keeps the value in submitted data...": `isSubmitted` present, `formValues(wrapper).text` equals the otherwise-invalid value |
| AC8: no behavioural change when unset anywhere | Pass | One guard test per builder ("keeps the required/occurrence rule when skipValidation is never set") plus the full pre-existing suite (996 core tests) passing unmodified, none of which set `skipValidation` |

### Edge cases

| Edge case | Verdict | Evidence |
| --- | --- | --- |
| A single choice branch's own skip true, choice itself not skipped: only the branch's own rules suppressed, choice-level occurrence rules unaffected | Pass | `DynamicFormItemChoice.validation.test.ts` "a single branch's own skipValidation suppresses only that branch's own rules, leaving the choice-level occurrence rule unaffected" |
| Form-wide `skipValidation: true`, no field/ancestor value: every field suppressed | Pass | `DynamicFormItem.validation.test.ts` "suppresses every field..." and "applies uniformly across a leaf, an array, and a choice in the same form..." |
| `computedProps`-driven ancestor cascades correctly (threaded off `computedField`, not the static `parent` chain) | Pass | `DynamicFormItem.validation.test.ts` "threads an ancestor group's computedProps-driven skipValidation to a descendant leaf two levels down..."; `DynamicFormItem.analytics.test.ts` mirrors it for the no-remount guarantee |
| Malformed combination (skip true + otherwise-unsatisfiable restriction/required): resolves to no error, valid field | Pass | `DynamicFormItem.validation.test.ts` "resolves to no error and a valid field even when skipValidation is combined with a required+restricted field..." |

### Architecture comparison

Code read against the feature's Architecture section, ADR 1, ADR 2, and Data flow's "Core: skipValidation cascade and suppression":

- `FieldMetadata.skipValidation`, `DynamicFormSettings.skipValidation`, `DynamicFormItemProps.skipValidationOverride` match the planned shapes exactly; `skipValidation` is confirmed absent from `ComputedPropsFieldType`'s `Omit` exclusion list in `FieldMetadata.ts`.
- `effectiveSkipValidation`/`skipValidationOverrideForDescendants` in all three builders match the Data flow formulas verbatim, including the deliberate omission of `settings.skipValidation` from the threaded value (confirmed each node reads the setting independently via inject, which is what lets a descendant's explicit `false` beat a form-wide `true`).
- `DynamicFormItem.vue`'s `watchEffect` equality guard correctly gained `_previousSkipValidation`/`_skipValidation` alongside the existing restriction/validation/required/messages comparisons (ADR 2's "suppress by emptying the rule set at each builder, not via a timing guard" is followed; `useIsValidationSuppressed` is untouched and not reused for this).
- `DynamicFormItemArray.vue`/`DynamicFormItemChoice.vue` each build `effectiveSkipValidation` in their own `combinedValidation` computed (not delegated to `DynamicFormItem.vue`), matching the architecture's explicit note that these shapes don't own the real `useField` registration.

One gap found, outside this story's literal scope but worth flagging: `DynamicFormItemWizard.vue` neither destructures `skipValidationOverride` nor computes a descendant-facing override for its own pages, unlike its `_minOccursOverride`/`_maxOccursOverride` handling, which does thread correctly. A `wizard: true` node's own `skipValidation`, or an ancestor's `skipValidationOverride` passed through the `v-bind="$props"` spread in `DynamicFormItem.vue`'s wizard branch, is silently dropped at the wizard boundary and never reaches the wizard's page fields. AC4 only names "a group, array, or choice node" as ancestor shapes, and the feature architecture's Core component/module plan table never lists `DynamicFormItemWizard.vue`, so this does not fail any AC as literally written and is not a regression introduced by this story (wizard support predates it). It is, however, an incompleteness relative to the architecture's own stated intent ("mirrors the cascade the engine already runs for minOccursOverride/maxOccursOverride... exactly," which wizard pages do get correctly for occurrence overrides). Flagging for the maintainer/architect to decide whether to amend the feature spec with a follow-up story or an accepted limitation; not a blocker for this story's own scope.

### Process compliance

- `specs/components.md`: `FieldMetadata.skipValidation`, `DynamicFormSettings.skipValidation`, and `DynamicFormItemProps.skipValidationOverride` all added with accurate descriptions, including the Vue boolean-prop-default gotcha.
- Documentation: `docs/reference/field-metadata.md` (new `skipValidation` entry, cascade, native-HTML deviation note, example), `docs/reference/dynamic-form.md` (new `DynamicFormSettings.skipValidation` entry), `docs/guide/validation.md` (new "Skipping Validation Entirely" section). All three verified against the actual shipped behaviour; content matches.
- Release bookkeeping: no changeset added, correctly so (ST-04 owns the combined one per the feature's decided release plan); confirmed no new file under `.changeset/`.
- Tests named per convention: `*.validation.test.ts` and `*.analytics.test.ts` suffixes used correctly for rule-suppression and render-identity assertions respectively.
- Surface rules: all three additions are additive optional properties/props on the sanctioned `FieldMetadata`/`DynamicFormSettings`/`DynamicFormItemProps` channels; no new export, component, slot, or validation rule. `skipValidationOverride`'s explicit `= undefined` default at each of the three destructure sites was verified necessary (Vue casts an absent, type-inferred `boolean` prop to `false` without an explicit default) and correctly applied at all three call sites (`DynamicFormItem.vue`, `DynamicFormItemArray.vue`, `DynamicFormItemChoice.vue`); a settings-only cascade test (form-wide `true`, no ancestor override, descendant explicit `false`) would fail without it, and passes with it.
- No undocumented spec deviations found beyond the wizard gap noted above, which is flagged rather than silently absorbed. No silent override of any feature-level decision.

### Verdict: pass

All eight acceptance criteria and all four edge cases pass with direct evidence. Pipeline is fully green (996/894/102 tests, lint, typecheck), coverage holds with no drop. Process compliance is clean: docs and `specs/components.md` updated accurately, no changeset (by design), no new public surface beyond the three planned additive properties. One non-blocking architecture gap (`DynamicFormItemWizard.vue` not threading `skipValidationOverride`) is flagged above for the maintainer's attention; it sits outside this story's and the feature architecture's literal scope and does not fail any AC.

Status set to `done`. Reminder for Jeroen: fill in the `pr` field once the PR is opened. ST-02 depends on this story and is next; FEAT-016 stays `in-progress` (not this story's call to close the feature, since later stories are still pending).

```
Give form consumers a way to lock a field for editing without losing its value or blocking submit

Readonly and disabled fields often still carry validation rules that can no longer be satisfied once
the user can't interact with them (a locked required field, a disabled dropdown with no selection),
which either traps the user or silently drops the field's value on submit. This adds a skipValidation
flag to FieldMetadata and a form-wide DynamicFormSettings default: when effective, the engine stops
running every validation rule on that field (restriction, custom validation, and everything
minOccurs/maxOccurs drives) while keeping the field's value registered and present in the submitted
data. It resolves through the same nearest-explicit-value cascade the engine already uses for
occurrence overrides, so one flag can lock a whole section while a descendant field can still opt
itself back out, and it stays settable from computedProps so a dependency-driven lock can flip it
reactively. This is the validation half of the readonly-vs-disabled feature; the starter's own
readonly/disabled rendering builds on top of it in a later story.

Co-Authored-By: Claude <noreply@anthropic.com>
```
