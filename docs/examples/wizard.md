# Wizard

Split a long form into ordered steps. Steps validate as the user moves through them, a stepper tracks progress and lets you jump to any step, and a final review page recaps every answer with edit links before submit.

## What It Demonstrates

- The [`wizard`](/reference/field-metadata#wizard) metadata property: the marked node's `children` become the steps, in declaration order
- A non-linear wizard (`allowForwardJump`): `next()` and stepper jumps surface each step's errors but never block, so the user can move freely and fix things in any order
- A stepper that reflects the current step, jumps to any step, forward or back, and turns a step red when it has validation errors
- A final step whose submit button is disabled while any step still has errors, with a message pointing at the red steps
- A [`wizardSummaryPage`](/reference/field-metadata#wizard) step that reviews the collected values with per-section edit links
- A custom label on the final step's submit button, set by spreading the English [language pack](/guide/starter-template#changing-a-single-string) with one changed string
- Focus moving automatically: to the new step on navigation, to the first invalid field on a blocked step, and to the first invalid field on a failed final submit

## Example

<FormExampleWizard />

## How It Works

Mark a node with `wizard`. Its `children` become the steps, each one a heading group with its own fields. This example passes `wizard: { allowForwardJump: true }` so the user can move through the steps freely; the last step is a `wizardSummaryPage` that shows a read-only recap:

<<< @/.vitepress/theme/components/FormExampleWizard.vue#metadata{ts} [FormExampleWizard.vue]

The submit button's label is this form's own ("Complete registration" instead of the default "Submit"), set through the settings by spreading the English language pack with one changed string:

<<< @/.vitepress/theme/components/FormExampleWizard.vue#submit-label{ts} [FormExampleWizard.vue]

The engine hands the template all step state and navigation (`currentStepIndex`, `pages`, `isFirst`, `isLast`, `next()`, `prev()`, `gotoStep()`) as slot props on the `-wizard` / `-wizard-page` slot family. The docs template forwards these to its `FormWizard` and `Stepper` components, so the wizard chrome lives entirely in template code, not in the library. See [Wizard container and page slots](/reference/dynamic-form-template#wizard-container-and-page-slots) for the full slot contract.

::: warning Pages must stay mounted
Wizard page slots gate visibility with `v-show`, never `v-if`. Every page stays mounted at all times so its fields keep their values and validation when the user navigates away. A `v-if` would clear that page's data (unless `keepValuesOnUnmount` is set) and, regardless of that setting, deregister its fields from vee-validate, so a later submit could send the page's data unvalidated even when its values survived. Because `keepValuesOnUnmount` preserves only the values and not the field registration, `v-show` is still required for any page that has fields.
:::

### Linear vs non-linear

The example above is non-linear because it sets `allowForwardJump`. Without it, `wizard: true` gives a linear wizard: `next()` blocks on an invalid step, and the stepper only jumps backward to already-visited steps, so the user must complete each step in order before moving on.

```ts
const registration = {
  name: 'registration',
  wizard: true, // linear: next() blocks, stepper is backward-only
  children: [/* ... */],
};
```

`allowForwardJump` makes forward movement non-blocking: both `next()` and forward jumps from the stepper surface the current step's errors but let the user continue anyway. Validation still fires so errors stay visible; to move without validating at all, add `validateOnJump: false` for a silent jump.

## Showing Step Errors

A non-linear wizard lets the user walk past invalid steps, so the stepper doubles as the error overview: a step whose fields have validation errors turns red, and the final step's submit button is disabled (with a message) until every error is fixed.

The engine does not track per-step validity; the template derives it. Each page in the `pages` slot prop carries its `path`, and vee-validate exposes all current errors keyed by field path via `useFormErrors()`, so the template marks a step as erroneous when any error path falls at or under the page's path (the exported `isPathInSection` helper does that matching, the same one `validateSection` uses internally):

<<< @/../packages/starter/src/StarterFormTemplate.vue#wizard-step-errors{ts} [StarterFormTemplate.vue]

Errors only exist once a field has been validated, so steps turn red exactly as validation surfaces them: when `next()` or a forward jump validates the page being left, or when a submit attempt validates the whole form. A not-yet-visited step is never falsely red, and a red step clears as soon as its fields are fixed, re-enabling the submit button.

## The Review Page

The final step is a `wizardSummaryPage`. A `computedProps` function feeds its `wizardSummary.groups`, and the template renders one review group per section with an edit link that calls `gotoStep()`:

<<< @/.vitepress/theme/components/FormExampleWizard.vue#summary-information{ts} [FormExampleWizard.vue]

## Handling Submit

The final step's button is a native `type="submit"` control, so the wrapping form forwards its submit event to your own `handleSubmit` from [`useDynamicForm`](/reference/use-validate-partial-form). The `onInvalid` callback calls `focusFirstInvalid()`, so a failed submit takes the user straight to the first invalid field (see [Focus Management](#focus-management) below):

<<< @/.vitepress/theme/components/FormExampleWizard.vue#submit{ts} [FormExampleWizard.vue]

For a production-scale wizard that layers conditional fields, dynamic options, repeatable steps, and a choice-based branch on top of these basics, see the [Client Onboarding Wizard](/examples/client-onboarding).

## Focus Management

The starter template's `FormWizard` moves keyboard focus for you, so a screen-reader or keyboard-only user is never left stranded after navigating:

- **On a successful step change**, focus moves to the new page's container, which carries an accessible name tied to its step title. A screen reader announces which step the user landed on before reaching the first field.
- **On a blocked `next()`** (the step the user tried to leave has validation errors), focus moves to the first invalid field on the current page instead, taking the user straight to what needs fixing.
- **On a failed final submit**, the wizard cannot see the consumer's own submit handler (its last-step button is a plain `type="submit"`, left to whatever `<form>` wraps the template), so this case is wired the same way a non-wizard form would be: by calling the exported `focusFirstInvalid()` helper from the `onInvalid` callback, shown above under [Handling Submit](#handling-submit).

None of this needs any extra metadata or settings; it is on by default for every wizard the starter template renders.

## Related Source

- [FormExampleWizard.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/FormExampleWizard.vue)
- [StarterFormTemplate.vue](https://github.com/jeroenbach/dynamic-form/blob/main/packages/starter/src/StarterFormTemplate.vue)
- [FormWizard.vue](https://github.com/jeroenbach/dynamic-form/blob/main/packages/starter/src/FormWizard.vue)
- [Stepper.vue](https://github.com/jeroenbach/dynamic-form/blob/main/packages/starter/src/Stepper.vue)
