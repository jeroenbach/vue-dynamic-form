---
id: FEAT-015
type: feature
status: design
approved_by: ""
epic: ""
---

<!-- epic: optional. Set to the parent EPIC-XXX id when this feature belongs to an
     epic; leave "" for a standalone feature. Features are never nested under the
     epic folder, they only reference it here (flat model). -->


# Feature: Platform-grade field and validation UX

## Context & provenance

This feature is distilled from Google Chrome's Modern Web Guidance for AI agents (`github.com/GoogleChrome/modern-web-guidance-src`), specifically the forms, accessibility, and browser-ui-theming guides. The consolidated findings live in the maintainer's scratchpad at `research-notes/mwg-adoption-findings.md`, section "FE-15 amendments / vue-dynamic-form library requirements" (that file is outside this repository; its content is reproduced as the six requirement groups below so the spec is self-contained). It is not a `research/<slug>/` folder in this repository, so there is no `final-report.md`/`brief.md` to link; this section is the citation.

## Problem & goal

Today, every one of the six behaviors below is either entirely missing from the library or left to whichever template a consumer writes. A schema author using `@bach.software/vue-dynamic-form-starter` (or a hand-written template) has no way to declare the right keyboard, autofill, or validation-timing behavior through metadata: they would have to hand-wire `inputmode`, `autocomplete`, IME-safe Enter handling, and commit-based error timing themselves, in every form, and most never do. The result is forms that mis-trigger the number pad for a text identifier, block password-manager autofill, show a password strength live region but no iOS-zoom-safe input size, pop validation errors before the user has finished typing, or (concretely, in the current starter package) rebuild the checkbox field as a `role="switch"` `<span>` with manual pointer handlers instead of a native `<input type="checkbox">`.

The goal is to bake these platform-grade behaviors into the library itself, once, so every schema and every template built on `DynamicForm` inherits them by default: correct keyboard/autofill attributes per field type, first-class `autocomplete` metadata, a commit-based validation-timing contract (error after blur-of-edited-field or submit, never while still typing, never a pre-emptively disabled submit button), IME-safe Enter handling, native (never rebuilt) controls for checkbox/radio/switch/slider, and dev-mode nudges when a schema picks the wrong control for its option count.

This is for:
- **Schema authors / library consumers**, who get correct mobile keyboards, autofill, and validation timing without writing any of it themselves, and get a dev-mode nudge when their own schema picks the wrong control shape.
- **End users filling in a form built on the library**: specifically mobile users (correct keyboard, no iOS zoom-on-focus), password-manager and autofill users, screen-reader and assistive-tech users (explicit `aria-invalid`/`aria-describedby` lifecycle), and CJK/IME users (Enter during composition must not submit).

## Scope

### In scope

1. **Field-type → attribute mapping.** A single place in the library maps a rendered field type to the correct `type`, `inputmode`, and `enterkeyhint`, and marks identifier-style fields with `autocorrect="off"`, `autocapitalize="none"`, `spellcheck="false"`. Concretely:
   - `TextInput.vue` currently receives `fieldMetadata.type` verbatim as the native `type` attribute (`StarterFormTemplate.vue`, `:type="s.fieldMetadata.type"`) and sets nothing else; `inputmode`/`enterkeyhint`/`autocorrect`/`autocapitalize`/`spellcheck` do not exist anywhere in the codebase today (confirmed by search). This feature adds that mapping for every `StarterValueTypes` text-mode entry (`text`, `email`, `tel`, `url`, `date`, `time`, `datetime-local`, `number`, `password`, `textarea`) and wires it through.
   - Digit-identifier fields (OTP, card number, postal code, PIN) must never render `type="number"`; they render `type="text"` with `inputmode="numeric"`. The library has no such field types today (`number` exists for genuine numeric values, not identifiers); see Open questions for whether this feature adds dedicated identifier types or only the mapping mechanism plus guidance for `extendMetadata` consumers.
   - No value may ever be split across auto-advancing inputs (one logical value, one input) — already true everywhere in the codebase; this is a constraint to preserve, not a gap to fix.
   - Paste must never be blocked and `autocomplete="off"` must never be force-set on an auth field — already true (no paste-blocking code and no `autocomplete` attribute of any kind exists yet); becomes an explicit rule once `autocomplete` wiring (point 2) lands.
   - Every text-entry input gets `font-size: max(1rem, 1em)`. Today `style.scss` instead uses `font-size: inherit` scoped to a `@media (max-width: 768px)` block on `.sft-input`/`.sft-textarea`/`.sft-select` to keep mobile inputs at the page's ~16px and avoid iOS zoom-on-focus (already functionally solves the zoom problem below the breakpoint). Whether to replace that media-query technique with the unconditional `max(1rem, 1em)` technique, or keep it since it already works, is an open question.
2. **First-class `autocomplete` token support.** No `autocomplete` concept exists anywhere in `FieldMetadata`, `StarterFieldProperties`, or any rendered input today. This feature adds it as metadata, forwards it to the rendered input, and:
   - Hard-requires it (fails fast in dev, e.g. a `console.warn`/`throw` following the existing dev-mode-warning convention in `DynamicFormItemChoice.vue`/`DynamicFormItemWizard.vue`) for the `password` field type and for whatever credit-card-style field type this feature introduces or targets (see Open questions: none exists today).
   - Must be able to express `autocomplete="username"` on a sign-in email field, and the `current-password` vs `new-password` distinction, both schema-authored (the library supports the token; it does not infer "this form is a sign-in form").
3. **Validation timing contract.** Today's defaults (`DynamicFormSettings`, `packages/core/src/types/DynamicFormSettings.ts` + `DynamicFormItem.vue`) are `validateOnValueUpdate: true`, `validateWhenInError: true`, `validateOnBlur` unset (false), `validateOnValueUpdateAfterSubmit` unset (false). With `validateOnValueUpdate: true`, a field's `errorMessage` can populate on every keystroke, before the field is ever blurred or the form ever submitted — this is the opposite of "error appears only after commit." This feature defines and implements the commit-based contract:
   - An error appears only after commit: blur of an edited field, or a submit attempt.
   - It clears on input the instant the value becomes valid (already consistent with vee-validate's reactivity once committed).
   - A failed submit moves focus to the first invalid field. The starter package already ships `focusFirstInvalid(containerEl)` (exported) and uses it inside `FormWizard`'s blocked-`next()` path; this feature is about making every form (wizard or not) call it from `onInvalidSubmit`, and documenting that as the pattern, not building a new mechanism.
   - `aria-invalid` is explicitly `"false"` initially and only flips to `"true"` after interaction — the current `:aria-invalid="!!errorMessage"` wiring on `TextInput`/`SelectInput`/etc. already produces `aria-invalid="false"` pre-interaction (confirmed), so this falls into place automatically once the timing contract above is fixed; no separate change needed.
   - While invalid, the error element is already referenced from the field's `aria-describedby` (built by `FEAT-011`); no further change needed there beyond keeping it correct under the new timing.
   - Errors are visible text, never color alone — already true (`ErrorMessage.vue` renders text with `role="alert"`); no change needed.
   - The submit button is never disabled by form validity before submission; disabling is allowed only after a valid submission (to block double-posts). This directly conflicts with several existing patterns found in the docs examples (`docs/examples/checkout.md`, `docs/examples/wizard.md`, `docs/examples/workout-plan.md`, `docs/examples/run-of-show.md`, `docs/examples/inbox-rules.md`, all of which gate a submit button on `!canSubmit`/`meta.valid`/`hasStepErrors`) and inside `FormWizard.vue` itself (`:disabled="hasStepErrors"` on the final submit `AppButton`). See Open questions: how far this feature's scope reaches into fixing those existing examples versus just fixing the library-level default and documenting the new pattern going forward.
4. **IME-safe Enter.** No Enter-to-submit handling exists in the library today (confirmed by search); the only existing `keydown.enter` handlers are activation handlers for non-text controls (`ToggleSwitch.vue`, `ChoiceCard.vue`), where IME composition cannot occur. This feature adds a shared, exported guard (an `isComposingEvent(event)`-style helper, mirroring the existing `focus.ts` internal-helpers convention) that any future Enter-to-submit or Enter-to-advance handling in the library must use (`event.isComposing || event.keyCode === 229`), and hardens the two existing handlers defensively even though they are not currently reachable mid-composition. A lint rule enforcing the pattern for any future `.key === 'Enter'` handler is a candidate enforcement mechanism (see `specs/coding-standards/` conventions); whether to add one now or defer it is an architecture-level call.
5. **Native controls, never rebuilt.** Checkbox: the `checkbox` field type renders through `ToggleSwitch.vue`, which is a `<span role="switch">` with manual `@click`/`@keydown.space`/`@keydown.enter` handlers and no real `<input>` underneath — a direct violation of this requirement today. Radio (`RadioGroup.vue`) and file (`FileInput.vue`) already use real native inputs with the visually-hidden clip-path technique and `accent-color`-driven styling, and are compliant as-is. No `slider`/range field type exists in the library today, so there is nothing to fix for "slider"; whether this feature adds one is an open question (leaning no — net-new scope, not a gap). This feature's concrete work here is replacing `ToggleSwitch.vue`'s div-with-handlers with a real `<input type="checkbox" role="switch">` (or equivalent native-input pattern), restyled with `appearance: none`, `accent-color`, and the same visually-hidden clip-path technique `RadioGroup`/`FileInput` already use, preserving the current track/thumb visual.
6. **Dev-mode schema warnings for control-by-option-count.** New: a static `select` field with fewer than 6 options suggests radios; a `radio` field with more than 5 options suggests a select. No such check exists today. Implemented as a dev-only `console.warn` (the established pattern: `import.meta.env.DEV`, see `DynamicFormItemChoice.vue`/`DynamicFormItemWizard.vue`/`StarterIcon.vue`), most naturally in the starter package since `select` vs `radio` is a template-chrome decision driven by `fieldMetadata.type`, not an engine-level concept.

### Out of scope (explicit)

- **New first-class field types for OTP / credit-card-number / postal-code / PIN.** The requirement that digit identifiers never render `type="number"` applies whenever such a field exists; whether the library ships these as built-in `StarterValueTypes` entries, or only ships the mapping mechanism plus documented guidance for a consumer who adds their own via `extendMetadata`, is an open question, not assumed here.
- **A `slider`/range field type.** None exists today; adding one is net-new scope for a future feature, not a gap this feature needs to close.
- **Retrofitting the disabled-until-valid submit buttons already shipped in the worked docs examples** (`checkout.md`, `wizard.md`, `workout-plan.md`, `run-of-show.md`, `inbox-rules.md`) to the new "never pre-disabled" pattern, beyond what's needed to keep the library's own default/guidance internally consistent. See Open questions.
- **Automatic detection of "this is a sign-in form."** The library supports the `autocomplete` tokens; inferring page/form purpose is not in scope.
- **Changes to the `xsd_*` validation rule set** or any new validation semantics. This feature is about input attributes, autofill, timing, and control markup, not new restriction/validation rules.
- **Formal cross-device manual QA** (a real-device pass across iOS/Android/screen readers). Automated checks (axe, Playwright, the existing Vitest conventions) are the bar, consistent with `FEAT-011`.
- **The `packages/core` validation rule engine beyond the timing-contract settings** (`validateOnValueUpdate`/`validateOnBlur`/`validateWhenInError`/`validateOnValueUpdateAfterSubmit`) and the IME-safe Enter helper. No other engine behavior changes.

## Functional overview

A schema author declares a field as today (`{ name, type, ... }`), and now additionally can declare `autocomplete` and relies on the library to do the rest:

- The rendered input gets the right native `type`, `inputmode`, and `enterkeyhint` for its field type, with identifier-style fields excluded from autocorrect/autocapitalize/spelling. Digit identifiers never trigger the number-only numpad-replacing-everything-else browser behavior of `type="number"`.
- Password and credit-card-style fields fail fast in dev if `autocomplete` is missing; a sign-in email field can declare `autocomplete="username"`, and password fields can distinguish `current-password` from `new-password`.
- While filling in a field, no error appears until the user leaves it (blur) or attempts to submit; once an error is showing, it clears the instant the value becomes valid again. A failed submit attempt focuses the first invalid field. The submit button is always clickable before the first submit attempt (never gated on form validity); it may become disabled only after a successful submission, to prevent a double-post.
- Pressing Enter while composing text in a CJK/IME input never submits the form or advances a step mid-composition, now and for any future Enter-handling the library adds.
- Checkbox and switch fields are real `<input type="checkbox">` elements under the hood, styled to look like a toggle switch, keyboard- and password-manager- and assistive-tech-compatible exactly like any native checkbox, not a div with hand-rolled key handlers. Radio and file fields already work this way.
- A schema author who models a 10-option field as radios, or a 3-option field as a `select`, gets a one-time dev-mode console warning nudging them toward the other control — never a runtime error, never a change to rendered output.

## Design (feature level)

This feature has a visual surface: the restyled native checkbox/switch control (point 5) is a markup and interaction-model change to an existing visible component (`ToggleSwitch.vue`), even though the goal is a pixel-faithful or near-faithful match to its current look. The design phase applies; it is NOT skipped. The ui-designer should prototype:
- The restyled checkbox/switch control in both the `checkbox` (plain) and `switch`-look contexts, light and dark mode, all states (checked/unchecked, focus-visible, disabled, invalid), matching `FEAT-011`'s established focus-ring and contrast tokens.
- Any visible change to validation-error timing (none expected visually — same `ErrorMessage.vue`, same `aria-invalid` styling — but confirm no new state is introduced).
- Whether the `font-size: max(1rem, 1em)` change (if adopted over the current media-query `inherit` approach) has any visible layout effect above the 768px breakpoint, where it currently does nothing.

## Architecture (feature level)

Filled by architect. Key decisions flagged for that phase by this spec (see Open questions): where the field-type → attribute mapping and the `autocomplete` metadata property live (core, generic and reusable by any template author, vs. starter-only); the changeset bump type for the `validateOnValueUpdate` default-behavior change if it changes; the exact shape of the IME-safe Enter helper and whether a lint rule ships with it; the native-checkbox markup pattern for `ToggleSwitch.vue`.

## Adversarial review

Filled by adversarial-reviewer at feature level. Findings and resolutions.

## Constraints & assumptions

- Only `packages/core` (the engine) and `packages/starter` (the only shipped template) exist in this monorepo today; there is no `packages/element-plus` or similar to also consider.
- `aria-invalid` initial-false and the error's `aria-describedby` wiring are already correct given current markup (`FEAT-011`); this feature must not regress them while changing validation timing.
- `focusFirstInvalid`, the visually-hidden clip-path technique (`RadioGroup`/`FileInput`), and the `import.meta.env.DEV`-gated `console.warn` convention are existing, reusable patterns this feature should follow rather than inventing new ones.
- The existing `@media (max-width: 768px) { font-size: inherit }` iOS-zoom mitigation in `style.scss` already solves the zoom problem for inputs below that breakpoint; this feature must decide whether to keep it or replace it with the unconditional `max(1rem, 1em)` form, not assume one or the other.

## Open questions

1. **Where does the field-type → attribute mapping live?** As a core-exported utility any template author can reuse (consistent with "implemented once in the library so every schema inherits it"), or as starter-package-internal logic (since the engine renders no DOM itself and currently has zero template-agnostic concepts like `inputmode`)? This also decides whether it's a `packages/core` or `packages/starter` changeset.
2. **Does `autocomplete` belong on the generic, core-level `FieldMetadata`** (so any template, not just the starter chrome, gets it passed through) **or on `StarterFieldProperties`** (starter-only, like `placeholder`/`options` today)? The former is a `packages/core` public-API addition (changeset-relevant); the latter stays contained to the starter package.
3. **Should this feature add dedicated identifier field types** (e.g. `otp`, `creditCardNumber`, `postalCode`, `pin`) to `StarterValueTypes` so the "never `type="number"` for digit identifiers" rule has somewhere concrete to apply, or does it only ship the mapping mechanism plus documented guidance for a consumer adding their own via `extendMetadata`? Scoped out above pending this decision.
4. **How far does the submit-button-never-pre-disabled requirement reach into the existing docs examples?** `FormWizard.vue`'s own final-step submit button is `:disabled="hasStepErrors"` (errors surfaced by prior page-level commits, not raw keystrokes — a narrower violation than a naive "disable on `meta.valid`", but still a violation of the letter of the rule), and five separate docs examples gate their submit button on aggregate validity. Does this feature (a) fix only the library's own default behavior/guidance and leave the existing docs examples as a documented follow-up, (b) fix `FormWizard.vue` itself since it ships inside the published starter package, or (c) retrofit all five docs examples too?
5. **What is the changeset bump type for the validation-timing default change?** If `validateOnValueUpdate`'s effective default behavior changes (or a new settings combination becomes the documented recommended default) to satisfy the commit-based contract, is that a `minor` (additive, old behavior stays available via settings) or a `major` (default behavior for existing consumers changes) per `CLAUDE.md`'s bump-type rules? This needs the architect's compatibility analysis.
6. **Does the IME-safe Enter guard ship with an enforcing ESLint rule**, or only as a shared helper plus the two hardened call sites, with the rule deferred to a future standards-pack change?
7. **Is a `slider`/range field type in scope at all**, even just to establish the pattern for a future type, or fully deferred (current recommendation: fully deferred, nothing exists to fix)?

## Stories

Filled by scrum-master AFTER approval. Links to story folders with implementation order and dependency notes.
