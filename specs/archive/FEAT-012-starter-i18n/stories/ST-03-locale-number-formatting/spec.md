---
id: ST-03
type: story
feature: FEAT-012
status: done
approved_by: Jeroen
pr: ""
---

# Story: Locale-aware number formatting over the text input

## Functional
### User story
As a library consumer displaying a decimal- or digit-restricted numeric field to a non-English-speaking user, I want the field's displayed number to use my locale's grouping and decimal-separator convention while the field still validates and stores the canonical value, so that my users read and type numbers the way they expect, with no spurious validation failures.

### Acceptance criteria
- AC1: Given a `fractionDigits`/`totalDigits`-restricted `text` field holding a stored canonical value, when the field is not focused (initial render or after blur), then the displayed value is formatted with `Intl.NumberFormat(locale)` using the active locale tag (defaulting from `StarterLanguagePack.locale`, overridable by a separate setting per OQ7).
  - PROPOSED (adversarial review, finding 2): the formatter must NOT use `Intl.NumberFormat`'s default fraction-digit options. The default `maximumFractionDigits` for the decimal style is 3, and the default `minimumFractionDigits` is 0, so a bare `Intl.NumberFormat(locale).format(Number(value))` silently rounds a stored `1.23456` (valid under `fractionDigits: 5`) to `1.235` and drops trailing zeros (`1234.50` displays as `1,234.5`). Both misrepresent the stored value to the user. AC1 must require the formatter to derive `maximumFractionDigits` from the field's `fractionDigits` restriction (falling back to a value high enough not to truncate, e.g. 20) and set `minimumFractionDigits` so trailing significant zeros survive. Add a test case with `fractionDigits: 5` and a value `1.23456`, and one with a trailing zero (`1234.50`), asserting the displayed string preserves every stored digit.
- AC2: Given the same field, when the user focuses it to edit, then the displayed value switches to the locale's plain (ungrouped) form — the locale's own decimal separator, no grouping separators (e.g. `1234,56` under `nl-NL`, `1234.56` under `en-US`) — per the amended format-on-blur design (finding 5 / OQ8).
- AC3: Given the user types a locale-formatted value and then blurs the field, when the value is parsed, then the parser derives the locale's group and decimal separators via `Intl.NumberFormat(locale).formatToParts(11111.1)` and produces the exact canonical string that `xsd_fractionDigits`/`xsd_totalDigits` validate, with no spurious validation failure.
- AC3a: Given a field is focused and then blurred with no edit at all, when the round trip completes, then the stored value is unchanged, under both `en-US` and `nl-NL` (and any other locale), proving the focused-display and blur-parse steps are self-consistent.
  - `DECIDED (Jeroen)` (adversarial review, finding 1, was a BLOCKER): AC2's original "plain canonical value" (period-decimal, ungrouped) contradicted AC3's locale-aware blur-parser and, read literally, created a silent value-corruption path: focusing then blurring an `nl-NL` field with no edit would parse the period-decimal canonical string `1234.56` under `nl-NL`'s separators (group `.`, decimal `,`), strip the `.` as a group separator, and produce `123456` — which then passes `xsd_fractionDigits` since it no longer contains a decimal point (verified against `validation.ts:117-119`). Resolved at the feature level: OQ8 is amended to mean **locale-decimal, ungrouped** while focused, not literal period-decimal. AC2 is reworded above and AC3a (new) makes the round-trip invariant an explicit, tested requirement. See the feature spec's amended Open question 8.
- AC4: Given `handleChange` fires on every `@input` keystroke exactly as it does today, when the number formatter is added, then the per-keystroke model-write timing and live validation are unchanged; only the displayed string (never the write timing) changes.
- AC5: Given a locale whose group separator is a non-ASCII character (e.g. U+202F or U+00A0), when the parser derives separators via `formatToParts`, then parsing still succeeds (not hardcoded to `,`/`.`).
- AC6: Given two locales with swapped conventions (`en-US`: `1,234.56`; `nl-NL`: `1.234,56`), when the same underlying canonical value is displayed under each, then the displayed strings differ exactly as the locale dictates while the stored/validated value is identical under both.
- AC7: Given a `text` field with no `fractionDigits`/`totalDigits` restriction, when it renders, then this story's formatting does not apply to it (unchanged from today).

### Edge cases
- A value that is incomplete or unparseable while the user is mid-edit (e.g. a trailing separator) is left as the user's raw input until blur; no live reformatting or caret-position math is attempted (the debounced live-reformat alternative was considered and rejected at feature level, OQ8).
- A canonical value that cannot be parsed as a finite number (e.g. empty string) is passed through unformatted rather than producing `NaN`/`Invalid Date`-style text.

### Out of scope
- The new `date` field type (ST-04), though it shares the locale-tag source.
- Chrome strings (ST-01) and validation messages (ST-02).
- Documentation and the Dutch-locale (`nl-NL`) worked example content (ST-05); this story's tests exercise `nl-NL` as a locale tag for correctness, not as the authored Dutch pack object.

## Design reference
`../../prototype.html#number-formatting` — a decimal field (`fractionDigits: 2`) and an integer field rendered under `en-US` (`1,234.56` / `1,500`) and `nl-NL` (`1.234,56` / `1.500`); same underlying value, swapped grouping and decimal separators.

## Architecture reference
- Builds: the locale-aware number formatter/parser util (internal, native `Intl.NumberFormat`, no bundled library per ADR 3) and its wiring into `StarterFormTemplate.vue`'s `#default-input` block for `text` fields governed by `fractionDigits`/`totalDigits`, applying format-on-blur / plain-while-focused per finding 5 / OQ8.
- Reads the locale tag from `StarterLanguagePack.locale` (ST-01's type) by default, overridable by a separate setting (OQ7); no new required setting for the common case.
- No change to `TextInput`'s markup; `sft-input`/`sft-input-suffix` classes are untouched (per the component plan). No change to `packages/core/src/`.
- Dependency: shares the locale-tag source (`StarterLanguagePack.locale`) with ST-04 but is otherwise independent of ST-01/ST-02/ST-04 ("slices 1-3 are all additive and non-overlapping... can proceed in parallel"); can be implemented in parallel with the others once the type shape from ST-01 is agreed.
- Public API surface: none (internal util, no new export). `StarterFormTemplate`'s existing `#default-input` wiring changes internally only.
- Changeset: appends a "locale-aware number formatting" sub-bullet to the shared changeset file ST-01 creates; do not create a second changeset file.
- `specs/components.md`: this story adds no new exported surface; no row update required beyond noting the internal addition if the inventory tracks internals. Documentation and the worked-example demonstration are ST-05's assignment.

## QA plan

### Scope note on cross-story dependency
This story is implemented independently of ST-01 (per the feature architecture's parallel slicing), so `StarterLanguagePack` may not exist yet when this story is tested. The formatter/parser util and its wiring only need a BCP 47 locale tag string, not the pack object. Tests drive the locale tag directly through whatever minimal surface the developer exposes for OQ7 (a locale-tag setting or a prop on the formatter util itself), not through a constructed `StarterLanguagePack`. If the developer lands this after ST-01, the same assertions still hold through `StarterLanguagePack.locale`; no test needs to change shape either way, only the setup line that supplies the tag.

### New fixtures needed
- `packages/starter/src/__tests__/fixtures/metadata.ts`: add `decimalMetadata` (`type: 'text'`, `restriction: { fractionDigits: 2 }`) and `integerMetadata` (`type: 'text'`, `restriction: { totalDigits: 4 }` or similar) alongside the existing `textMetadata`. Reuse `mountInForm` (`fixtures/mountInForm.ts`) exactly as other `StarterFormTemplate.*.test.ts` files do; no new mount helper needed.
- A small locale-tag test fixture (e.g. an array of `[locale, value, expectedDisplay]` tuples for `en-US` and `nl-NL`) local to the new test file(s), not shared, since no other story needs it yet.
- A non-ASCII-group-separator locale fixture for AC5 (e.g. `fr-FR`, which uses U+202F narrow no-break space) confirmed against the actual `Intl.NumberFormat('fr-FR').formatToParts(11111.1)` output in the runtime running the tests (Node's ICU data), not assumed from memory, since the exact code point can vary by ICU version.

### Acceptance criteria to test mapping
- AC1 (format on blur/initial render) → `packages/starter/src/__tests__/numberFormat.logic.test.ts`: mount with `decimalMetadata`, set an initial canonical value (e.g. `'1234.56'`), assert the rendered `value` attribute of the `*-input` element is the locale-formatted string (`'1,234.56'` for `en-US`, `'1.234,56'` for `nl-NL`) before any focus/interaction, and again after blur following an edit.
- AC2 (locale-decimal, ungrouped value while focused) → same file: trigger `focus` on the input, assert the displayed value switches to the locale's decimal-separator form with no grouping separators (`'1234,56'` under `nl-NL`, `'1234.56'` under `en-US`), for both locales.
- AC3 (parse on blur, exact canonical output) → `packages/starter/src/__tests__/numberFormatParser.validation.test.ts`: type a locale-formatted string (e.g. `'1.234,56'` under `nl-NL`), blur, assert the model value (via `mountInForm`'s exposed `values()`) is the exact canonical string (`'1234.56'`) and that `xsd_fractionDigits`/`xsd_totalDigits` validation passes with no error, for both `en-US` and `nl-NL`, both `decimalMetadata` and `integerMetadata`.
- AC3a (focus-then-blur with no edit round-trips unchanged) → same file: mount with a canonical value, trigger `focus` then `blur` with no input event in between, assert the model value is byte-for-byte unchanged, for both `en-US` and `nl-NL`. This is the direct regression test for finding 1's corruption path (a no-edit round trip must never change the stored value).
- AC4 (handleChange timing unchanged) → `packages/starter/src/__tests__/numberFormat.logic.test.ts`: assert `@input` on every keystroke still writes the canonical model value immediately (no debounce) and that live validation (e.g. an invalid partial value mid-typing) still surfaces before blur, matching today's `StarterFormTemplate.validation.test.ts` timing assertions for plain text fields.
- AC5 (non-ASCII separator) → `packages/starter/src/__tests__/numberFormatParser.validation.test.ts`: parse a `fr-FR`-formatted string containing the narrow-no-break-space group separator and assert correct canonical output; a second case feeds `U+00A0` directly to prove the parser is not hardcoded to `,`/`.`/` `.
- AC6 (swapped locale conventions, same canonical value) → `packages/starter/src/__tests__/numberFormat.logic.test.ts`: same model value mounted twice (once per locale setting), assert the two rendered blurred strings differ exactly as `Intl.NumberFormat` dictates, and that `values()` under both is identical.
- AC7 (no restriction, no formatting) → add a case to the same logic test file using the existing `textMetadata` (no `restriction`): assert the displayed value is the raw canonical string unchanged, both focused and blurred, in both locales. This is the regression guard that formatting does not leak onto unrestricted `text` fields.

### Untestable-as-written criteria
None of AC1-AC7 need a rewrite; all are concrete Given/When/Then with an observable DOM/model assertion. The two Edge cases are testable too:
- Incomplete/unparseable mid-edit value (e.g. trailing separator) left as raw input until blur → add a case: type `'1.234,'` under `nl-NL`, blur with input still incomplete per `formatToParts` parsing, assert the util does not throw and either passes the raw string through or produces a sensible canonical attempt (developer must document which; QA plan flags this as needing the developer's implementation notes to state the exact contract, since the story's "left as the user's raw input until blur" line describes the mid-typing display, not the blur-time parse outcome for a still-malformed string). This is a flag for the developer to make explicit in Implementation notes, not a blocking finding.
- Unparseable-to-finite-number canonical value (e.g. `''`) passed through unformatted → add a case: canonical value `''`, assert displayed string is `''`, not `'NaN'`/`'Invalid Date'`, in both focused and blurred states.

### States to assert (feature states policy, this slice)
- Pristine (initial render, blurred, formatted) — AC1.
- Focus (editing, plain canonical) — AC2.
- Invalid (a value that fails `xsd_fractionDigits`/`xsd_totalDigits` after a bad parse, or an unrelated required/pattern failure on the same field) — reuse `sft-input.is-invalid`/`aria-invalid` assertions already present in `StarterFormTemplate.validation.test.ts`'s pattern for `TextInput`; this story adds no new error-state markup (per Architecture reference: "no change to `TextInput`'s markup"), so the test only needs to confirm formatting coexists with an existing invalid state without breaking it (format the value even when invalid, since the restriction rule's own failure is independent of the display layer).
- Valid (opt-in `showValidState`) — reuse the existing `inputFieldState` assertion pattern from `StarterFormTemplate.validState.logic.test.ts` with a `decimalMetadata` field, confirming the `is-valid` class still applies when the formatted value is shown.
- Empty state: not applicable to this slice (no list/array UI here); the "empty canonical value" edge case above covers the field-level empty case instead.
- Loading state: not applicable, this slice has no async affordance.
- Disabled: add one assertion that a disabled restricted field still displays the formatted value (disabled fields are not focusable, so only the blurred/formatted display state is reachable); reuses the existing `disabled` prop pattern from `StarterFormTemplate.disabled.logic.test.ts`.

### Reactivity / render-count
This slice touches `TextInput`'s wiring inside `StarterFormTemplate.vue`'s `#default-input` block, which already has computed-field/render-count coverage in `StarterFormTemplate.analytics.test.ts`. Add one case to that file (or a new `StarterFormTemplate.numberFormat.analytics.test.ts` if the existing file's `it.each` table does not fit): mount a `decimalMetadata` field plus an unrelated sibling text field with `settings: { analytics: true }`, type into the restricted field across several keystrokes, and assert the sibling's render count stays at `1` (no cross-field re-render regression from the new formatting logic) while the restricted field's own render count does not grow unboundedly per keystroke beyond what today's plain-text field already does. This does not touch `DynamicFormItem`/`computedProps` directly (formatting is template-layer only, per Architecture reference), so no `assertNoComputeLoop` concern, but the render-count guard still belongs here because a naively-written `computed()` wrapping the formatter inside the template could reintroduce extra renders.

### Time sensitivity
None. `Intl.NumberFormat`/`formatToParts` on numeric input is locale- and number-dependent only, not clock-dependent; `TZ=Europe/Amsterdam` has no bearing on these tests and no test should assume otherwise.

### Coverage
New code is the formatter/parser util (new file, name per developer, e.g. `numberFormat.ts`) and the modified `#default-input` block. Plan: the util gets full branch coverage through `numberFormatParser.validation.test.ts` (both locales, non-ASCII separator, empty/unparseable edge cases) and the template wiring gets full coverage through `numberFormat.logic.test.ts` plus the analytics addition. No code in this slice is knowingly left uncovered. Run `pnpm -r ci:test:coverage` after adding these files and confirm statement/branch/function coverage is at or above baseline; if the formatter util introduces a defensive branch that is unreachable in practice (e.g. a `formatToParts` shape guard for a locale with no `group`/`decimal` part type), flag it explicitly in Implementation notes rather than leaving silent uncovered lines.

### Regression risk
- Touches `StarterFormTemplate.vue`'s `#default-input` block only (per Architecture reference, the same block already covered by `StarterFormTemplate.validation.test.ts`, `StarterFormTemplate.test.ts`, `StarterFormTemplate.disabled.logic.test.ts`, `StarterFormTemplate.validState.logic.test.ts`, and `StarterFormTemplate.analytics.test.ts`). Re-run all of these after the change; they are the existing regression guard for plain `text`/suffix inputs and must show no change in behavior for fields without `fractionDigits`/`totalDigits` (AC7 is exactly this guarantee, tested explicitly, not just inferred from existing tests passing).
- The suffix-input variant (`sft-input-suffix-row`, lines ~443-459) shares the same `handleChange`/`handleBlur` wiring; add the decimal/integer formatting case to the suffix branch too if a restricted field can carry a `suffix` (check `StarterFieldProperties` for whether `suffix` and `restriction` can coexist; if so, one test case must cover the combination so the suffix label and the formatted value both render correctly).
- Parallel stories ST-01/ST-02/ST-04 touch different blocks of the same file; no file-level conflict expected, but re-run the full `StarterFormTemplate.*.test.ts` suite (not just the new files) before merging, since all stories land in the same file.
- Does not touch `DynamicFormItem`, `computedProps`, or `packages/core/src/` at all (confirmed in Architecture reference), so no core regression surface and no core test suite needs re-running beyond the standard `pnpm ci`.

### Manual verification checklist
- Open the Storybook/docs worked example once ST-05 lands it (not required to block this story's own `adversarial-review`, but flagged here for the verifier): confirm visually, in both light and dark mode, that a decimal field shows grouped/comma-decimal formatting under `nl-NL` and comma-grouped/period-decimal under `en-US` when blurred, and the locale's own ungrouped decimal form (no grouping separator, locale decimal separator) while focused, with the caret staying where expected when clicking mid-value and typing (manual caret-feel check; not automatable with `@vue/test-utils` in a meaningful way since jsdom's caret/selection behavior does not reliably mirror real browser caret math).
- Manually confirm in a real browser (not jsdom) that clicking into a formatted value, editing a middle digit, and blurring produces the expected canonical value with no caret jump artifacts left over from the format-on-blur switch (this is the one interaction jsdom cannot fully substitute for, per CLAUDE.md's general caution about `:style`/visual nuance applying analogously to caret behavior).

## Adversarial review
Reviewed lite (story level); blockers-first. Claims checked against the installed source (`TextInput.vue`, `StarterFormTemplate.vue:441-473`, `packages/core/src/core/validation.ts`), not only reasoned about.

1. **(blocker, RESOLVED by Jeroen) AC2 and AC3 contradicted each other and, read literally, corrupted the stored value silently under a non-ASCII-decimal locale.** AC2 showed the "plain canonical value" (period-decimal, e.g. `1234.56`) while focused; AC3 has the user type a "locale-formatted value" (comma-decimal, e.g. `1.234,56`) and the blur-parser strip locale separators. Combine them under `nl-NL` and a no-edit focus/blur parses the canonical `1234.56` with `group='.'`/`decimal=','`, strips the `.` as grouping, and stores `123456`. Confirmed against `validation.ts:117`: `xsd_fractionDigits` locates the decimal point as a literal `.`, so the canonical form is period-decimal AND a value with no `.` passes `xsd_fractionDigits` (`return true` at line 118-119). The corruption therefore passed validation silently, which is a worse outcome than the spurious-failure risk the feature exists to prevent. `DECIDED (Jeroen)`: adopted the "locale-decimal, ungrouped while focused" design; OQ8 is amended at the feature level (not a silent local override), AC2 is reworded, and AC3a (new) adds the focus/blur round-trip-unchanged requirement as an explicit, tested AC.

2. **(should-fix) AC1 relies on `Intl.NumberFormat`'s default fraction-digit options, which misrepresent the stored value.** The decimal-style default is `maximumFractionDigits: 3`, `minimumFractionDigits: 0`, so `Intl.NumberFormat('en-US').format(1.23456)` is `'1.235'` (a value valid under `fractionDigits: 5` is shown rounded) and `format(1234.5)` drops the trailing zero of a stored `1234.50`. The displayed, blurred value then differs from the stored, validated value, which is exactly the confusion this story is meant to remove. Routed as a PROPOSED edit on AC1 (derive `maximumFractionDigits` from the field's `fractionDigits` restriction, set `minimumFractionDigits` to keep trailing zeros, add `fractionDigits: 5` and trailing-zero test cases). Routed, so does not independently force discussion.

3. **(nit) `integerMetadata` is modelled as `restriction: { totalDigits: 4 }` but `totalDigits` does not mean "integer".** `totalDigits` (`validation.ts:124`, "maximum total significant digits") permits a fractional part (e.g. `12.34` has 4 total digits), so a `totalDigits`-only field can hold decimals, and finding 2's default-rounding concern applies to it too. The "or similar" latitude in the fixture note is fine; just do not assume a `totalDigits` field renders without decimals, and let finding 2's option-deriving cover it. No routing needed.

4. **(nit) The empty-value edge case must guard `Number('') === 0`.** The edge case correctly requires `''` to display as `''`, but `Number('')` is `0`, not `NaN`, so a naive `format(Number(value))` would render `'0'` for an empty field. The edge-case test already pins the `''` -> `''` contract, so this is just a flag for the developer's finite-number guard to test `value === '' || !Number.isFinite(...)`, not `Number.isNaN`. No routing needed.

**Otherwise sound.** AC1-AC7 are concrete and mapped in the QA plan; the `formatToParts(11111.1)` separator-derivation, the non-ASCII separator handling (AC5, with the correct caution to confirm against the runtime's ICU output), the AC7 no-leak regression guard, the analytics/render-count addition, the suffix-branch coverage note, and the ST-01 parallel-slicing dependency note are all present and consistent with the feature architecture. Dependencies are explicit (independent of ST-01/ST-02/ST-04; shares only the locale-tag source with ST-04).

Status: `awaiting-approval` — blocker finding 1 resolved by Jeroen (OQ8 amended at the feature level, AC2/AC3a corrected above); should-fix finding 2 already carried a `PROPOSED` edit; findings 3-4 are nits. No blocker, Open question, or unrouted should-fix remains.

## Implementation notes

Built as designed: `packages/starter/src/numberFormat.ts` (new, internal, not exported from `index.ts`) exports `isLocaleNumberField`, `formatNumberForDisplay`, `formatNumberForFocusDisplay`, `getLocaleSeparators`, and `parseLocaleNumberToCanonical`. Wired into `StarterFormTemplate.vue`'s `#default-input` block, both the plain and `suffix`-row `TextInput` branches. `StarterSettingsProperties` gains `locale?: string` (per OQ7's "overridable by a separate setting"), defaulting from the active pack's `locale`, falling back to `enStarterPack.locale` when no pack and no override are set.

Deviation (elaboration, not a contradiction, flagged here per the gate above step 7): the feature spec's finding-5/OQ8 language ("while the field is focused show the locale's plain... form") is implemented with the focused display tracked as **local component state, kept separate from the model**, not a value recomputed from the model on every render while focused and not written into the model by focusing. Rationale, revised after an earlier version of this mechanism was found to write through on focus: writing the focused display into the model via `handleChange`, even once, leaves the model holding a non-canonical, locale-decimal string for the entire focused window before any edit happens (under a locale whose decimal separator is not `.`, e.g. `nl-NL`), which both triggers a spurious `xsd_totalDigits`/`xsd_fractionDigits`-adjacent failure (the comma counts as an extra character) and silently disables `xsd_fractionDigits` (it finds no literal `.`) for that whole window, on focus alone, with zero typing. The corrected design: a reactive `Map<path, displayString>` (`focusedNumberDisplays`) holds the currently-focused field's display string, read only by `numberDisplayValue`; (1) on `@focus`, the map is seeded from the stored canonical value's plain, locale-decimal form, a display-only write that never calls `handleChange`, so the model is provably untouched by focus alone; (2) on every `@input` keystroke while a field's path is in the map, two things happen together: the map entry is updated to the literal typed string (so an incomplete value stays visible exactly as typed, matching the spec's own edge case: "left as the user's raw input until blur; no live reformatting"), and `handleChange` is called with that same string parsed to canonical, so the model holds the canonical, period-decimal value at every moment after the first keystroke, not only after blur; (3) on `@blur`, the map entry is simply cleared; no further parse or write happens there, since the last keystroke (or the complete absence of one) already left the model in its correct, canonical state. `@input`'s per-keystroke write timing (AC4) is unaffected, only the value written changed from the raw typed text to its canonical parse. This still satisfies AC2 (immediately after focus, with no edit, the display is the plain locale-decimal form), AC3a (a focus-then-blur with no edit round-trips exactly and, critically, never writes to the model or re-triggers validation during the no-edit focused window, verified for both `en-US` and `nl-NL`, decimal and integer fields, including a `totalDigits: 6`/nl-NL boundary case), and the architecture's "model stays canonical" constraint at every moment, not only after blur.

Edge-case contract (QA plan flagged this as needing an explicit statement): a still-incomplete locale string (e.g. a trailing group/decimal separator with no digits after it) goes through the same separator-strip parse as any well-formed value on every keystroke, with no extra validity check. The result may not be a valid canonical number (e.g. `nl-NL`'s `"1.234,"` parses to `"1234."`); this is intentional, not a bug, since the input itself was genuinely incomplete, and the restriction/pattern rules (not this formatter) are what surface that to the user. Tested in `numberFormatParser.validation.test.ts`.

Coverage: `numberFormat.ts` is 100% statement/function/line, 90.32% branch. The uncovered branches are two defensive fallbacks confirmed unreachable against real ICU data (checked against `en-US`, `nl-NL`, `fr-FR`, `fr-CA`, `zh-CN`, `ja-JP`, `ko-KR`, `ar-SA`, `he-IL`, `hi-IN`, `th-TH`): `getLocaleSeparators`'s `?? ','`/`?? '.'` fallback (every tested locale's `Intl.NumberFormat(locale).formatToParts(11111.1)` always yields both a `group` and a `decimal` part) and `parseLocaleNumberToCanonical`'s falsy-`group` guard (no tested locale has an empty group separator at that magnitude). Left uncovered rather than contrived, per the QA plan's own allowance for this exact scenario. Full-suite coverage (`pnpm -r ci:test:coverage`) stayed at 99.71% statements / 94.18% branch / 95.91% functions / 99.71% lines for `packages/starter`, with every other touched file still at or near 100%.

Fixtures: added `decimalMetadata` (`fractionDigits: 2`) and `integerMetadata` (`totalDigits: 4`) to `fixtures/metadata.ts`. Tests: `numberFormat.logic.test.ts` (AC1, AC2, AC4, AC6, AC7, disabled/valid-state coexistence, plus two regression cases added in the verification-fix round: focusing with no edit never writes the model, and focusing a `totalDigits: 6`/`nl-NL` boundary value with no edit stays valid immediately after focus, the direct regression test for the write-through finding), `numberFormatParser.validation.test.ts` (AC3, AC3a, AC5 including both the `fr-FR` narrow-no-break-space and `fr-CA` non-breaking-space group separators derived live from the runtime's own `Intl` data, and both edge cases), `StarterFormTemplate.numberFormat.analytics.test.ts` (render-count guard: a sibling field never re-renders, and the restricted field's post-focus keystroke-to-render ratio matches a plain text field's; the one-time render the `@focus` handler itself causes, by adding the field's path to a shared tracking map, is accepted as a fixed cost, not a per-keystroke regression).

Verification-fix round: the first implementation wrote the focused display into the model via `handleChange` (see the revised deviation note above), which the qa-verifier caught as a model-canonicality violation (focusing alone could flip a valid `totalDigits`/`nl-NL` field invalid, with zero typing). Fixed by moving the focused display into local component state (`focusedNumberDisplays`) that `handleChange` never touches on focus, and moving the canonical parse from a single blur-time write to every keystroke's `@input` write instead, so the model is canonical at every moment, not only after blur. The keystroke-write-timing test (`'writes the ... value to the model on every keystroke'`) was updated from asserting the old raw, locale-formatted write to asserting the canonical parse, since the old assertion encoded the write-through bug.

`specs/components.md` updated for the new `locale` setting and the internal `numberFormat.ts` module. `.changeset/starter-language-packs.md` gained a "Locale-aware number formatting" sub-bullet. `metadata.golden.ts`'s `GoldenSettingsProperties` type-pin fixture updated to include `locale`, required by the existing settings-shape typecheck test.

Lint nit (unrelated to design): `isFiniteNumericString`'s regex changed from a capturing `(\.\d+)?` to a non-capturing `(?:\.\d+)?` group to satisfy `regexp/no-unused-capturing-group`.

Verification: run `pnpm run ci:test`, `pnpm run ci:lint`, `pnpm run ci:typecheck` (not bare `pnpm run ci`, which hits the pnpm builtin `ci` command for `packages/core`/`packages/starter` and silently skips their actual test/lint/typecheck scripts, a pre-existing repo issue, not introduced by this story), then `pnpm -r ci:test:coverage` to confirm coverage. No UI/visual change in this story (internal display-string logic only, no new markup or class), so no screenshots were captured.

## Verification report

### Checks run
- `pnpm run ci:test`: 108 starter test files, 987 tests, all pass. `docs:test` (6 files, 102 tests) also pass.
- `pnpm run ci:lint`, `pnpm run ci:typecheck`: clean, no errors.
- `pnpm -r ci:test:coverage`: `packages/starter` 99.71% stmts / 94.18% branch / 95.91% funcs / 99.71% lines, matching the Implementation notes' figures; no drop from baseline. `numberFormat.ts` 100%/90.32%/100%/100%, uncovered branches are the documented, verified-unreachable `formatToParts` fallback guards.

### Acceptance criteria
| AC | Verdict | Evidence |
| --- | --- | --- |
| AC1 (format on blur/initial, preserves fractionDigits/trailing zeros) | Pass | `numberFormat.logic.test.ts` grouping/en-US/nl-NL/`fractionDigits:5`/trailing-zero cases |
| AC2 (plain locale-decimal while focused) | Pass (display) / **Fail (mechanism)** | Display string is correct, but achieved via a model-mutating `handleChange` write, not a display-only transform; see Compliance finding below |
| AC3 (parse on blur to exact canonical, no spurious failure) | Pass | `numberFormatParser.validation.test.ts` en-US/nl-NL, decimal/integer |
| AC3a (focus-then-blur no-edit round-trips unchanged) | Pass (end value only) | Stored value after round trip is byte-identical; but the test only checks the end state, not validity during the focused window (see below) |
| AC4 (keystroke write timing unchanged) | Pass | `numberFormat.logic.test.ts` keystroke-timing and live-validation-mid-edit cases |
| AC5 (non-ASCII separators) | Pass | `fr-FR`/`fr-CA` cases derived live from runtime ICU data |
| AC6 (swapped locale conventions, same stored value) | Pass | integer/decimal en-US vs nl-NL comparison |
| AC7 (no restriction, no formatting) | Pass | `textMetadata` regression case, focused and blurred |
| Edge cases (incomplete input, empty value) | Pass | both covered in `numberFormatParser.validation.test.ts` |

### Deviation scrutiny (gate finding, blocks pass)
The recorded deviation implements the focus/blur transform as two `handleChange` **writes** into the vee-validate model, not a display-only transform. I verified what the model actually holds while focused: for a locale whose decimal separator isn't `.` (e.g. `nl-NL`), the model holds the non-canonical, comma-decimal string (e.g. `"1234,56"`) for the entire focused duration before any edit, because `handleNumberFocus` calls `fieldContext.handleChange(...)`, which both writes the model and triggers vee-validate's live validation.

I reproduced this concretely: mounting a `fractionDigits`-restricted field with `totalDigits: 6`, initial value `'1234.56'` (valid), locale `nl-NL`, then triggering `focus` with **no typing at all**, produces a validation error ("Price is not valid") that was not present before focus. Cause: `xsd_totalDigits` counts `"1234,56"`.length (7, because the comma is counted as a digit character, the rule only strips a literal `.`), which exceeds `totalDigits: 6`. Separately, `xsd_fractionDigits` on the same comma-decimal string returns a spurious pass (no literal `.` found), so live per-keystroke fraction-digit validation is silently disabled for the whole focused duration under any locale whose decimal separator isn't `.`.

This directly contradicts the feature architecture's explicit constraint ("the model value the rules see is unchanged... this is the main correctness risk of the whole feature") and the changeset's own claim that "a Dutch user typing ... no longer risks a spurious digit-restriction failure" — the user does not even need to type; focusing the field alone can trigger one. A pure display-only transform (computed from `fieldContext.value` plus a local focused-path set, never calling `handleChange` on focus) would have kept the model canonical for the entire no-edit focus window and avoided this.

The QA plan's AC3a test and the "keeps live validation working mid-edit" test do not catch this because both only assert the *end* state (final stored value, or a value the user has already typed); neither asserts validity immediately after focus with no edit, which is exactly the gap the architecture's round-trip language was meant to close.

### Prototype / states
No visual change (confirmed: no new markup/class). N/A per Implementation notes.

### Process compliance
- `specs/components.md`, changeset sub-bullet, and `metadata.golden.ts` updated as described. Changeset's correctness claim is inaccurate given the finding above and should be corrected once fixed.
- No new undocumented exports; `numberFormat.ts` stays internal as specified.
- Test naming follows project convention.

### Verdict: fail
The displayed-value behavior and the blur-time parsing are correct and well tested, but the focus-time implementation mutates the model into a non-canonical, locale-decimal string for the whole focused duration, which demonstrably produces a spurious validation failure (and a separate spurious pass for fractionDigits) on focus alone, with zero edit. This violates the feature architecture's core correctness constraint and the story's own AC3a intent. Needs a fix: make the focused display a display-only transform that does not write through `handleChange` (and therefore does not re-trigger validation) until the user actually edits or blurs, then add a regression test asserting validity is unchanged immediately after focus with no edit, for a boundary-value case under a non-`.`-decimal locale.

## Verification report (attempt 2)

### Checks run
- `pnpm run ci:test`: 108 starter test files, 989 tests, all pass (up from 987; two new regression cases added). `docs:test` 6 files / 102 tests pass.
- `pnpm run ci:lint`, `pnpm run ci:typecheck`: clean.
- `pnpm -r ci:test:coverage`: `packages/starter` 99.71% stmts / 94.2% branch / 95.95% funcs / 99.71% lines. No drop from attempt 1's baseline (99.71/94.18/95.91/99.71); `numberFormat.ts` 100/90.32/100/100, uncovered branches still the two documented, verified-unreachable `formatToParts` fallbacks.

### Blocker from attempt 1: confirmed resolved
Read `numberFormat.ts` and `StarterFormTemplate.vue`'s wiring directly. `handleNumberFocus` only writes `focusedNumberDisplays.set(...)`, a local reactive `Map`; it never calls `fieldContext.handleChange`. `handleNumberOrTextInput` (the `@input` handler) is the only place that calls `handleChange`, writing `parseLocaleNumberToCanonical(raw, locale)` on every keystroke while the path is in the map. `handleNumberBlur` only deletes the map entry. This matches the Implementation notes' description exactly, and is a genuine display-only transform: the model cannot change from focus alone, under any locale.

The new regression tests reproduce the exact attempt-1 failure scenario and assert the fix: `numberFormat.logic.test.ts` "never writes to the model just by focusing, with no edit" (`totalDigits: 6`, nl-NL, value `'1234.56'`, focus with no input, asserts `values().price` unchanged) and "stays valid immediately after focus with no edit, for a totalDigits boundary value under nl-NL" (same setup, runs `validate()`, asserts no `.sft-error`). Both pass, and both assert state immediately after focus, not just end-of-interaction, closing the exact gap attempt 1 flagged in the old tests. No flicker: since focus never triggers `handleChange`, vee-validate's validation pipeline is never invoked by focus alone.

### Acceptance criteria re-check
All AC1-AC7 and both edge cases hold as attempt 1 found, with AC2/AC3a now additionally verified at the mechanism level, not just end-state:
- AC2 (plain locale-decimal while focused): confirmed display-only (`formatNumberForFocusDisplay`, called from `handleNumberFocus`, no model write). Pass.
- AC3a (focus-then-blur, no edit, round-trips unchanged): `numberFormatParser.validation.test.ts`'s dedicated describe block (`en-US`/`nl-NL`, decimal and integer fields) plus the new boundary-value validity test. Pass, now with no intermediate corruption/flicker, not just an unchanged end value.
- AC4 (keystroke write timing unchanged): "writes the canonical value to the model on every keystroke" test updated per the Implementation notes to assert the canonical parse (`'1234.5'` from typed `'1234,5'`), not the old raw write; this is the correct assertion since the write value, not the timing, is what changed. Pass.
- AC1, AC3, AC5, AC6, AC7, edge cases: unchanged from attempt 1's findings, re-run and still passing.

### Process compliance
- `specs/components.md`'s `numberFormat.ts` entry was rewritten to describe the actual `focusedNumberDisplays` map mechanism (seed-on-focus, write-on-input, clear-on-blur) accurately; matches the real code.
- `.changeset/starter-language-packs.md`'s number-formatting bullet is now accurate: "the value your form stores and validates is unchanged" is true under the fixed mechanism.
- Implementation notes document the deviation, its rationale, and the verification-fix round candidly, including the exact bug the previous mechanism had.
- Note (non-blocking): the QA plan's "Regression risk" section calls for one test combining a `suffix` label with a `fractionDigits`/`totalDigits` restriction, since `StarterFieldProperties.suffix` and `restriction` are independent and can coexist on a `text` field. No such combined test exists in `numberFormat.logic.test.ts`/`numberFormatParser.validation.test.ts`. I inspected `StarterFormTemplate.vue:689-733` directly: the suffix-row and plain branches bind `numberDisplayValue(s)`/`handleNumberOrTextInput`/`handleNumberFocus`/`handleNumberBlur` identically, with no divergence, so this is a test-completeness gap rather than a functional defect, and it predates this fix round. Flagging for a follow-up, not blocking this verdict.

### Prototype / states
No visual change, confirmed again. N/A.

### Verdict: pass
The blocking finding from attempt 1 is resolved: the focused display is now a genuine display-only transform, verified both by reading the mechanism and by new regression tests that assert validity and model value immediately after a no-edit focus, under a boundary-value, non-`.`-decimal-locale case. All other ACs and QA-plan items still hold. Coverage has not dropped. Documentation (components.md, changeset, Implementation notes) accurately reflects the real mechanism.

The feature FEAT-012 has other open stories (ST-01, ST-02, ST-04, ST-05 per the feature spec); this is not noted as the feature's last story, so FEAT-012 itself does not move to `done` from this alone.

Reminder for the maintainer: link the PR in this story's `pr` frontmatter field once opened.
