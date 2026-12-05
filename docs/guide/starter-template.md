# The Starter Template

Building your own template (the previous chapters) gives you full control, but you don't have to start there. The starter template, `@bach.software/vue-dynamic-form-starter`, is a complete, ready-made template: hand it to `DynamicForm` and every field, group, array, choice, wizard, and review step in your metadata renders with a finished look. No CSS framework to install, no template to write yourself.

It is an installable dependency, not a scaffold you clone and detach from: you `pnpm add` it and keep it as a package. Everything stays overridable, so you can start with the full default rendering and replace exactly the parts your project needs.

This chapter gets you running; the complete API (every field type, property, slot, and CSS variable) lives in the [Starter Template reference](/reference/starter-form-template).

## Install

```bash
pnpm add @bach.software/vue-dynamic-form-starter @bach.software/vue-dynamic-form vee-validate vue
```

Import the one shipped stylesheet once, for example in your app entry:

```ts
import '@bach.software/vue-dynamic-form-starter/style.css';
```

It is plain CSS with semantic `sft-` prefixed class names; dark mode follows a `.dark` class on `<html>`. Icons are bundled, so there is nothing extra to install.

## Basic usage

Pass the template straight to `DynamicForm`. No wrapper is needed for the default rendering:

```vue
<script lang="ts" setup>
import type { StarterMetadata } from '@bach.software/vue-dynamic-form-starter';
import { DynamicForm, useDynamicForm } from '@bach.software/vue-dynamic-form';
import { StarterFormTemplate } from '@bach.software/vue-dynamic-form-starter';
import '@bach.software/vue-dynamic-form-starter/style.css';

const metadata: StarterMetadata[] = [
  { name: 'firstName', fieldOptions: { label: 'First name' }, placeholder: 'Enter your first name' },
  { name: 'plan', type: 'select', fieldOptions: { label: 'Plan' }, options: [{ key: 'starter', value: 'Starter' }, { key: 'pro', value: 'Pro' }] },
  { name: 'newsletter', type: 'checkbox', fieldOptions: { label: 'Subscribe to the newsletter' }, minOccurs: 0 },
];

const { handleSubmit } = useDynamicForm();
const onSubmit = handleSubmit(values => console.log(values));
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <DynamicForm :metadata="metadata" :template="StarterFormTemplate" />
    <button type="submit">
      Submit
    </button>
  </form>
</template>
```

`StarterMetadata` types your metadata arrays against the built-in catalogue, and `StarterDynamicFormSettings` types the `settings` object the same way.

Every interactive example in this documentation renders through the starter template, so the [Examples](/examples/) section doubles as a tour of what it looks like.

## What you get

- **18 field types**: text inputs (`text`, `email`, `tel`, `url`, `number`, `decimal`), pickers (`select`, `radio`, `date`, `time`, `datetime-local`), richer controls (`checkbox`, `password`, `textarea`, `file`), and the layout types `heading`, `grid`, and `wizardSummaryPage`. The full catalogue, with the exact value each type stores, is in [Starter Field Types](/reference/starter-field-types).
- **Every structural shape**: plain groups (`children`), repeatable fields and sections (`maxOccurs > 1`), single and repeatable choices (`choice`), and multi-step wizards with a stepper, per-step validation, and a review page.
- **Field properties** for your content: `description`, `helpText`, `placeholder`, `suffix`, `options`, and more at the root of a node, plus grouped properties per control (`array`, `choicePicker`, `password`, `number`, `date`, `file`, ...). Chrome strings (wizard buttons, add/remove labels, aria texts) are not per-field properties: they come from the active [language pack](#translating-the-chrome-language-packs), so the template is fully translatable in one place. All properties are listed in [Starter Field Properties](/reference/starter-field-properties).
- **Grid layout**: every container lays its children out in a responsive CSS grid, controlled per field with `columns`, `colSpan`, and `colStart`:

  ```ts
  const metadata = {
    name: 'availability',
    type: 'grid',
    columns: 4,
    children: [
      { name: 'monday', type: 'checkbox', fieldOptions: { label: 'Mon' } },
      { name: 'tuesday', type: 'checkbox', fieldOptions: { label: 'Tue' } },
      { name: 'wednesday', type: 'checkbox', fieldOptions: { label: 'Wed' } },
      { name: 'notes', fieldOptions: { label: 'Notes' }, colSpan: 'full' },
    ],
  };
  ```

  The spanning defaults, responsive per-breakpoint values, and the underlying utility classes are documented under [Layout properties](/reference/starter-field-properties#layout-properties).

- **Settings**: tag labels as required or optional, or mark valid fields with a success border. See [Starter Settings & Theming](/reference/starter-settings-theming).

## Accessibility

Every control the starter template renders meets WCAG 2.2 AA for keyboard and screen-reader use, out of the box, with no setting to turn it off. This is a correctness guarantee, not an opt-in feature:

- **Label, description, and error are all programmatically associated** with their control. A screen reader announces the full context (label, help text, validation error) for every field type: text in all its HTML5 modes, textarea, select, radio group, file upload, checkbox, toggle switch, and password. Grouped controls get the right shape too: the radio group is named as a `radiogroup` by the field label, and the file upload's hidden native input is named by the field label rather than its visible "Choose file" trigger text.
- **Errors and password-strength changes are announced.** A validation error appearing after a blur or a failed submit is read out immediately. Typing a password announces its strength tier once, on blur, rather than interrupting every keystroke.
- **Every control is keyboard-operable.** This includes the password field's show/hide reveal toggle (a normal tab stop, not skipped), the file upload (the hidden native input is a normal tab stop with a visible ring on its trigger, and clearing a chosen file hands focus back to the input instead of dropping it), and the choice-card group, which follows the ARIA APG radio pattern: one Tab stop into the group, then arrow keys move the selection between cards, skipping any disabled card. The radio field gets the same pattern natively from the browser.
- **Focus moves for you.** On wizard step navigation and on a validation failure (a blocked step or a failed submit), focus moves to where the user needs to act next instead of being left stranded. See [Focus Management](/examples/wizard#focus-management) in the wizard example for the full step-change sequence; that page covers the wizard-specific mechanics this section only summarizes.

For a plain, non-wizard form, wire the exported `focusFirstInvalid(containerEl)` helper into your own `onInvalidSubmit` callback so a failed submit still takes the user to the first invalid field:

```ts
import { useDynamicForm } from '@bach.software/vue-dynamic-form';
import { focusFirstInvalid } from '@bach.software/vue-dynamic-form-starter';
import { ref } from 'vue';

const formRoot = ref<HTMLElement>();
const { handleSubmit } = useDynamicForm();

const onSubmit = handleSubmit(
  (values) => { /* ... */ },
  () => focusFirstInvalid(formRoot.value),
);
```

```vue-html
<form ref="formRoot" novalidate @submit.prevent="onSubmit">
```

`focusFirstInvalid` is a no-op when there is nothing invalid inside the container, so it is safe to call unconditionally from the invalid-submit callback.

## Readonly vs disabled

Two states can look similar at a glance (a greyed label, no editable box) but mean different things, and the starter keeps them genuinely separate:

- **Readonly** is for content the reader needs to read and copy: a submitted record, a value the system assigned, a field locked by their role. It stays fully legible, selectable, correctly announced to screen readers, and its value is still part of the submitted form data.
- **Disabled** is for a control that is temporarily unavailable: blocked by a dependency, a permission, or a status. It is greyed out, not focusable, not interactive.

Set [`readonly`](/reference/starter-field-properties#readonly) on a field, or turn it on for the whole form with the [`readonly` setting](/reference/starter-settings-theming#readonly); set [`disabled`](/reference/starter-field-properties#disabled) the same way at field or ancestor level (there is no form-level `disabled` setting). A field can be `readonly`, `disabled`, both, or neither.

### The cascade

Both `readonly` and `disabled` resolve the same way, walked from the field upward:

1. The field's own explicit `true`/`false` wins.
2. Otherwise, the nearest ancestor (a group, array, or choice node) with an explicit value wins, and that value applies to every descendant below it.
3. Otherwise, the form-level `readonly` setting applies (`disabled` has no form-level setting).
4. Otherwise, the field renders editable and enabled.

`undefined` always means "inherit", never "off". This is what lets one `readonly: true` on a section lock every field inside it, while a descendant can still set its own `readonly: false` to opt itself back out, even out of whole-form view mode:

```ts
const metadata: StarterMetadata[] = [
  {
    name: 'employmentDetails',
    type: 'heading',
    readonly: true, // locks every field below...
    children: [
      { name: 'startDate', type: 'date', fieldOptions: { label: 'Start date' } },
      { name: 'notes', fieldOptions: { label: 'Notes' }, readonly: false }, // ...except this one
    ],
  },
];
```

### readonly + disabled: readonly wins

A field that is both `readonly` and `disabled` renders readonly: it stays legible and selectable rather than greyed out. Whatever `skipValidation` resolves to on that field still governs whether its rules actually run, independently of that visual choice.

### Pair it with skipValidation (the whole-form view recipe)

Readonly and disabled are purely presentation: by themselves, neither stops the engine from validating a field. A readonly required field that is empty, or a disabled field a restriction rejects, still blocks submit on a rule the reader cannot see or fix.

Pair the starter's `readonly` with the core's [`skipValidation`](/reference/field-metadata#skipvalidation):

```ts
const settings: StarterDynamicFormSettings = {
  readonly: true,
  skipValidation: true,
};
```

```vue-html
<DynamicForm :metadata :template="StarterFormTemplate" :settings />
```

This is the recipe for a whole-form "view mode" page: every field renders as plain, selectable text, and nothing on the page can fail validation, so the page stays submittable (for example, to move on to the next step of a flow) without touching every field individually. The same pairing works at field or section level too: set both `readonly` and `skipValidation` on one field, or on a group/array/choice node, to lock just that part of the form.

### The misconfiguration guardrail

Because readonly and `skipValidation` are two independent flags, it is possible to leave a field readonly while it still carries validation. In development, the starter warns once per field (`console.warn`, dev builds only) when a field is `readonly`, still has a rule that could fail (`minOccurs >= 1`, a `restriction`, or a `validation` function), and its _effective_ `skipValidation` is not `true`. "Effective" matters here: the check resolves `skipValidation` through the same field → nearest-ancestor → form-level cascade that `readonly` itself uses, not just the field's own property. Checking only the field's own property would misfire on the view-mode recipe above (where the flag is set once, at the form level) and on a section that inherits `skipValidation` from an ancestor rather than carrying it itself.

### Password readonly

A readonly `password` field never prints the stored value, even though readonly content is otherwise meant to be read and copied. It shows a fixed-length run of mask characters instead, so the field keeps its security purpose: the mask length never reveals how long the real password is.

### Dates, times, and date-times: locale-formatted

Readonly `date`, `time`, and `datetime-local` fields show their value through [`formatLocaleDate`](#locale-aware-date-display) under the active pack's locale, instead of the raw stored string: `2026-03-02` reads as "March 2, 2026" under `en-US` or "2 maart 2026" under `nl-NL`, and a `datetime-local`/`time` value keeps its exact stored wall-clock time regardless of the server or browser's own timezone. A value that does not parse (an empty string aside, which still shows the usual placeholder) falls back to printing the raw stored string rather than throwing or showing nothing.

### Containers: groups, arrays, and choices

Readonly containers keep their chrome (heading, divider, count) and drop every add/remove affordance: an array shows each existing occurrence as a read-only row with no Add/Remove button; a single choice shows the selected branch's label in place of the picker cards; a repeatable choice shows each active occurrence the same way arrays do. See [Starter Field Properties → readonly](/reference/starter-field-properties#readonly) for the exact per-type display values.

### See it live

The [Readonly vs Disabled](/examples/readonly-vs-disabled) example shows a whole-form view page, the same record fully editable for contrast, and a mixed edit form with editable, readonly, and disabled fields side by side.

## Make it yours

Three layers of customisation, each documented in the reference:

1. **Retheme with CSS variables.** Colour, corner radius, and typography are all `--sft-*` custom properties; override a handful in your own CSS and the whole template follows, so a brand that wants sharper corners or a different font gets them with no extra work:

   ```css
   :root {
     --sft-accent: #7c3aed;
     --sft-accent-hover: #6d28d9;
     --sft-radius-xl: 4px;
     --sft-font-size-md: 15px;
   }
   ```

   Two tokens drive the keyboard `:focus-visible` ring and exist purely for that purpose: `--sft-focus-visible` (inputs, selects, every button including the password reveal toggle, the toggle switch, and the stepper) and `--sft-focus-visible-choice` (choice cards only, kept separate so it can use a different accent colour from the rest of the form). See [Theming with CSS variables](/reference/starter-settings-theming#theming-with-css-variables).

2. **Override parts of the template.** A thin wrapper component around `StarterFormTemplate` replaces exactly the slots you name (one control, one piece of chrome, or every icon) and keeps the default rendering for everything else. See [The wrapper pattern](/reference/starter-form-template#the-wrapper-pattern).

3. **Add your own field types.** `extendMetadata` layers project-specific field types and properties on top of the catalogue, fully type-checked. The [Extending The Starter Template](/guide/extending-starter) chapter at the end of this guide walks through it with a live demo; the API is documented in [extendMetadata()](/reference/starter-extend-metadata).

## Translating the chrome (language packs)

Every piece of chrome the template renders (wizard buttons and progress text, array add/remove labels, the choice picker's add/limit text, the password toggle's aria labels, the select fallback placeholder, the file-upload button and empty-state texts, the optional tag, and the readonly checkbox's Yes/No labels) is written in English out of the box. A language pack translates all of it with one setting.

A pack covers the template's chrome and nothing else. Your own content (field labels, descriptions, option names) stays exactly as you write it; the [Language Packs example](/examples/language-packs) shows how to translate that side too.

### Selecting a pack

Set `activePack` on `settings` (typed `StarterDynamicFormSettings`). Absent means English; switching the pack re-renders the chrome in place, with no remount and nothing the user typed lost:

```ts
import type { StarterDynamicFormSettings } from '@bach.software/vue-dynamic-form-starter';
import { nlStarterPack } from './nlStarterPack'; // your own pack, see below

const settings: StarterDynamicFormSettings = {
  activePack: nlStarterPack,
};
```

### Changing a single string

A pack is a plain object, so a one-off text for one form is just a spread. This is also how you give one wizard its own submit label:

```ts
import { enStarterPack } from '@bach.software/vue-dynamic-form-starter';

const settings: StarterDynamicFormSettings = {
  activePack: {
    ...enStarterPack,
    wizardTexts: { ...enStarterPack.wizardTexts, submitButtonText: 'Complete registration' },
  },
};
```

Two small rules: a key a pack leaves out falls back to the built-in English text, and `password.strengthLabels` resolves per tier, so a pack that only sets `good` keeps the built-in labels for the other three tiers.

### Authoring a custom pack

A pack follows the `StarterLanguagePack` shape, the same one the shipped `enStarterPack` uses: one group per piece of chrome, plus a `messages` group for the validation texts. Strings keep their `{token}` placeholders:

```ts
import type { StarterLanguagePack } from '@bach.software/vue-dynamic-form-starter';

export const nlStarterPack: StarterLanguagePack = {
  locale: 'nl-NL',
  optionalText: 'Optioneel',
  wizardTexts: { nextButtonText: 'Volgende', stepText: 'Stap {current} van {total}' /* ... */ },
  array: { addButtonText: 'Nog een toevoegen' /* ... */ },
  // ...the other chrome groups
  messages: { required: '{field} is verplicht.' /* ...all 18 rules */ },
};
```

The [Language Packs example](/examples/language-packs#authoring-a-custom-pack) contains the complete Dutch pack, covering every chrome string and every validation message: copy it as the starting point for any language.

### Binding vue-i18n (or any i18n library)

`activePack` also accepts a lookup function `(key: string) => string | undefined`, so if you already use `vue-i18n` you can point the starter at your own `t()` and keep one translation source:

```ts
import { useI18n } from 'vue-i18n';

const { t, te } = useI18n();

const settings: StarterDynamicFormSettings = {
  // Keys are the pack's own dot paths, e.g. 'wizardTexts.nextButtonText'.
  activePack: key => (te(`starter.${key}`) ? t(`starter.${key}`) : undefined),
  locale: 'nl-NL', // a function carries no locale of its own, so set it for number/date formatting
};
```

Return `undefined` for a key you do not translate and the built-in English text is used. `password.strengthLabels` is asked per tier (`password.strengthLabels.weak` and so on) instead of once for the whole object.

### Translated validation messages

Validation messages go through `settings.messages`, and a pack carries its translations under its `messages` group. They are opt-in: spread `starterMessages(...)` into your settings, and nothing changes for a form that does not.

```ts
import { starterMessages } from '@bach.software/vue-dynamic-form-starter';

const settings: StarterDynamicFormSettings = {
  activePack: nlStarterPack,
  messages: { ...starterMessages(nlStarterPack.messages) },
};
```

`starterMessages()` with no argument returns the shipped English set, which reads better than the generic fallback text ("{field} is required." instead of "attendee.fullName is not valid."). Your own entry in `settings.messages` always wins over whatever the spread put there, and selecting a pack never changes validation text on its own. See [Customizing Messages](/guide/validation#customizing-messages) for the message format itself.

### Locale-aware number formatting

A `decimal` field displays and accepts numbers in the active locale's own convention: `1,234.56` under `en-US`, `1.234,56` under `nl-NL`, grouped while blurred and plain while you type. Use it for amounts a person types (money, measurements); pair it with a `fractionDigits`/`totalDigits` restriction for validation (the XSD facets this type is named after). The `number` type stays the browser's native spinner control, and `text` is never formatted, so a digit-restricted ID or account number keeps its exact shape. The locale comes from the active pack's `locale`; set the separate `locale` setting to decouple the two, for example English chrome with Dutch number formatting.

The stored, validated value never changes: only what the user sees in the input does. The display also never hides stored digits: a value with more decimals than `fractionDigits` allows is shown in full next to its validation error, and a value with more significant digits than a float64 holds exactly (IDs, long account numbers) is shown ungrouped rather than with silently altered digits.

A `decimal` field also renders with `inputmode="decimal"`, so phones show a numeric keyboard instead of the full text layout. One caveat: iOS's decimal layout has no minus key, so for a field that must accept negative values, override the field through the `decimal-input` slot and set your own `inputmode`.

### Locale-aware date display

The `date` field type already renders through the same native `<input type="date">` as any other text-mode field; this feature adds no new type, component, or slot. Three things to know about its locale behaviour:

- **The stored value is always canonical.** A native date input's value is `YYYY-MM-DD` (ISO 8601), whatever locale the browser is set to.
- **The editing display follows the browser/OS locale, not the pack.** The native control chooses its own on-screen date format from the user's own browser or operating system; a page cannot override it with the pack's locale tag. This is a limitation of the native control the template builds on, not a setting to flip.
- **Read-only display follows the pack.** The exported `formatLocaleDate(value, locale, options?)` util formats a stored `YYYY-MM-DD` (`date`), `HH:mm`/`HH:mm:ss` (`time`), or `YYYY-MM-DDTHH:mm`/`YYYY-MM-DDTHH:mm:ss` (`datetime-local`) value under a given locale (`Intl.DateTimeFormat` under the hood, built from the value's explicit year/month/day/hour/minute/second parts and anchored to UTC, so the result never shifts by a day or an hour depending on the server or browser's own timezone). A value that does not match any of the three shapes is returned unchanged. Use it anywhere you render a stored value as plain text outside an editing control; the review step of the [Language Packs example](/examples/language-packs#how-it-works) is a worked usage, and the starter's own readonly `date`/`time`/`datetime-local` rendering calls it directly.

A `date` field also accepts an optional `date?: { min?, max? }` group property, forwarded as native `min`/`max` attributes, the same way `number?.min`/`max` already works. Keep in mind: **`xsd_minInclusive`/`xsd_maxInclusive` do not work on a `date` field.** Both rules coerce the value with `Number(...)`, which is always `NaN` for a date string, so a filled `date` field would permanently fail either restriction. Use the native `date?.min`/`max` bound instead for a real constraint; a violation there surfaces through the browser's own validity message, not a pack-translated one.

## Related

- [Starter Template reference](/reference/starter-form-template): the complete API of the package
- [Extending The Starter Template](/guide/extending-starter): adding project-specific field types with a live demo, at the end of this guide
- [Build a Template](/guide/building-templates): writing a template from scratch instead
- [Wizard](/examples/wizard#focus-management): the full focus-management sequence for wizard navigation
- [Language Packs](/examples/language-packs): the live pack-switching demo and the complete Dutch worked example
- [Readonly vs Disabled](/examples/readonly-vs-disabled): view mode, edit mode, and a mixed editable/readonly/disabled form
