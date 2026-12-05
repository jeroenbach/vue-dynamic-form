# FieldMetadata

`FieldMetadata` is the type of each object in the array you pass to `DynamicForm`. Every property is optional unless noted.

Use `GetMetadataType` to get a fully typed alias for your specific template configuration. See [defineMetadata()](/reference/define-metadata#getmetadatatype).

## Core Identity

### `name`

Type: `string`

The key for this field in the form values object. Combined with parent names it builds the full dot-notated path.

```ts
{ name: 'email'; }
// → values.email

// Inside a parent named 'contact':
// → values.contact.email
```

If `name` is omitted, the field gets an auto-generated key of `field-${index}` (based on its position in the parent collection) in the form output.

### `type`

Type: `string` (constrained to your declared types + `'default'`)

Determines which slot in your `DynamicFormTemplate` handles this field. If no named slot matches, the library falls back to `#default` and `#default-input`.

```ts
const field = { name: 'country', type: 'select' };
```

### `path`

Type: `string`

Override the automatically derived path. Useful when the form value structure doesn't match how the fields are visually grouped — for example, when fields are rendered inside a parent group but need their values stored at the root, or vice versa.

```ts
// Fields are grouped visually under 'address' but the API shape is flat
const addressGroup = {
  name: 'address',
  children: [
    { name: 'street', type: 'text', path: 'street' }, // → values.street
    { name: 'city', type: 'text', path: 'city' }, // → values.city
    // without path: would be values.address.street, values.address.city
  ],
};

// Field rendered at root level but value stored nested to match API shape
const field = { name: 'id', type: 'text', path: 'user.id' };
// → values.user.id  (not values.id)
```

## Occurrence and Requirement

### `minOccurs`

Type: `number` | Default: `1`

Minimum number of times this field must be filled in.

| Value   | Effect                                        |
| ------- | --------------------------------------------- |
| `0`     | Field is optional                             |
| `1`     | Field is required (default)                   |
| `N > 1` | Array must have at least N filled occurrences |

```ts
const nickname = { name: 'nickname', minOccurs: 0 }; // optional
const email = { name: 'email', minOccurs: 1 }; // required (default)
const contacts = { name: 'contacts', minOccurs: 2, maxOccurs: 5 }; // at least 2 required
```

For group fields (fields with `children`), setting `minOccurs: 0` makes the entire group optional: as long as none of the children have a value, all children are treated as optional regardless of their own `minOccurs`. Once any child receives a value, each child reverts to its own `minOccurs`. This lets users leave an entire section blank, but enforces required fields the moment they start filling it in.

### `maxOccurs`

Type: `number` | Default: `1`

Maximum number of times this field can be filled in.

| Value   | Effect                                          |
| ------- | ----------------------------------------------- |
| `0`     | Field is disabled (and so are all its children) |
| `1`     | Field appears once (default)                    |
| `N > 1` | Field becomes a repeatable array                |

```ts
const phoneNumbers = { name: 'phoneNumbers', maxOccurs: 3 }; // up to 3 entries
const readOnly = { name: 'readOnly', maxOccurs: 0 }; // disabled
```

Loading or programmatically setting data that already holds more items than `maxOccurs` now also fails `xsd_maxOccurs` validation, not only the "Add" affordance: see the [Validation Rules reference](/reference/validation-rules).

**On a branch inside a `choice`, `maxOccurs` is a batch size, not an independent total.** Following XSD semantics, it is the number of items that branch consumes one choice slot with: a choice with `maxOccurs: 5` containing a branch with `maxOccurs: 2` allows up to 10 items of that branch, with every 2 items consuming 1 of the 5 shared slots. `xsd_choiceMinOccurs` counts in these slot units too, not in raw items. To cap a branch's raw item count use [`maxOccursTotal`](#maxoccurstotal).

### `autoAddMinOccurs`

Type: `boolean` | Default: `true`

When `true` (default), array fields automatically add empty placeholder items on first render until the count reaches `minOccurs`. Set to `false` to start with an empty array and let the user add items manually.

```ts
const contacts = { name: 'contacts', minOccurs: 2, maxOccurs: 5, autoAddMinOccurs: false };
// Array starts empty — user must click "Add" to begin
```

::: tip
Setting `autoAddMinOccurs: false` also enables the remove button down to 0 items, since the automatic floor no longer applies.
:::

### `maxOccursTotal`

Type: `number` | Default: none

For a branch inside a `choice` only. A non-XSD opt-in that caps the branch's **raw item count** across the whole choice, because the branch's own `maxOccurs` is a batch size, not a ceiling (see [`maxOccurs`](#maxoccurs)). Use it to enforce "at most 3 of this kind":

```ts
const crmExportBranch = {
  name: 'crmExport',
  maxOccurs: 1,
  maxOccursTotal: 3,
  fieldOptions: { label: 'CRM export' },
};
```

- `canAddChoiceOccurrence` turns `false` for the branch once the cap is reached, regardless of how much of the choice's shared budget remains. Works the same in automatic and explicit mode.
- It can only tighten the branch's declared `maxOccurs`, never widen it: a `maxOccursTotal` above the branch's own `maxOccurs` has no effect.
- The cap is not structural-only: a branch loaded or set programmatically with more raw items than its `maxOccursTotal` also fails the `vdf_maxOccursTotal` validation rule. Its message is a single choice-level aggregate that names no branch and, when several branches breach at once, reports only the first offending branch's cap in declaration order. See the [Validation Rules reference](/reference/validation-rules) for message customization.

## Validation

### `restriction`

Type: `object`

XSD-inspired data constraints. Each property generates a corresponding vee-validate rule automatically.

| Property         | Type                                    | Generates rule                             |
| ---------------- | --------------------------------------- | ------------------------------------------ |
| `minLength`      | `number`                                | `xsd_minLength`                            |
| `maxLength`      | `number`                                | `xsd_maxLength`                            |
| `length`         | `number`                                | `xsd_length` (exact length)                |
| `pattern`        | `string`                                | `xsd_pattern` (regex)                      |
| `minInclusive`   | `number`                                | `xsd_minInclusive` (value ≥ min)           |
| `maxInclusive`   | `number`                                | `xsd_maxInclusive` (value ≤ max)           |
| `minExclusive`   | `number`                                | `xsd_minExclusive` (value > min)           |
| `maxExclusive`   | `number`                                | `xsd_maxExclusive` (value < max)           |
| `enumeration`    | `unknown[]`                             | `xsd_enumeration` (value in list)          |
| `whiteSpace`     | `'preserve' \| 'replace' \| 'collapse'` | `xsd_whiteSpace`                           |
| `fractionDigits` | `number`                                | `xsd_fractionDigits` (max decimal places)  |
| `totalDigits`    | `number`                                | `xsd_totalDigits` (max significant digits) |

```ts
const field = {
  name: 'postcode',
  type: 'text',
  restriction: {
    minLength: 4,
    maxLength: 10,
    pattern: '^[A-Z0-9 ]+$',
  },
};
```

### `validation`

Type: `RuleExpression<unknown>` (vee-validate rule expression)

Custom vee-validate validation rules applied in addition to `restriction`. Supports the pipe syntax:

```ts
{ validation: 'xsd_minLength:3|xsd_maxLength:50'; }
```

Or a function:

```ts
{ validation: value => value !== 'forbidden' || 'This value is not allowed'; }
```

### `skipValidation`

Type: `boolean` | Default: `false` (absent)

When effectively `true`, the engine runs no validation rule on this field at all: no `restriction` rules, no custom `validation` rules, and nothing `minOccurs`/`maxOccurs` drives (`xsd_required`, `xsd_minOccurs`/`xsd_maxOccurs` on an array, `xsd_choiceMinOccurs`/`xsd_choiceMaxOccurs`/`vdf_maxOccursTotal` on a choice, and a choice branch's own `restriction`/`validation`). The mental model is "this field is not validated, period."

The field stays registered with vee-validate: its value stays in the form model and in the submitted data. This is a deliberate deviation from native HTML, where a `disabled` control's value is dropped from a real `<form>` submission; `skipValidation` never drops the value, it only stops validating it.

Resolves per field through a nearest-explicit-value cascade:

1. This field's own explicit `true`/`false` wins.
2. Otherwise, the nearest ancestor (a group, array, or choice node) with an explicit value wins, and that value applies to every descendant below it.
3. Otherwise, the form-wide [`DynamicFormSettings.skipValidation`](/reference/dynamic-form#skipvalidation) applies.
4. Otherwise, the default: validation runs.

`undefined` always means "inherit", never "off": an explicit `false` on a descendant opts it back out even under an ancestor's or the form-wide `true`.

```ts
// A whole section locked by an ancestor; one field opts back out.
const section = {
  name: 'shippingAddress',
  skipValidation: true, // every descendant below is unvalidated...
  children: [
    { name: 'street', type: 'text', minOccurs: 1 },
    { name: 'country', type: 'text', minOccurs: 1, skipValidation: false }, // ...except this one
  ],
};
```

Settable from `computedProps` (not excluded from `ComputedPropsFieldType`), so a dependency-driven change (e.g. a field becoming readonly or disabled in your template) can flip it reactively together with any presentation state you track yourself. The engine itself has no readonly/disabled concept; this is the one presentation-free primitive it offers so validation stays correct for a field your template has locked.

### `fieldOptions`

Type: `Partial<FieldOptions>` (vee-validate)

Options passed directly to vee-validate's `useField()`.

| Property                | Type                    | Description                                                                           |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------- |
| `label`                 | `string \| Ref<string>` | Display name used in error messages and slot props. Pass a `Ref` for a dynamic label. |
| `validateOnValueUpdate` | `boolean`               | Overrides `settings.validateOnValueUpdate` for this specific field.                   |

```ts
const field = {
  name: 'email',
  fieldOptions: {
    label: 'Email address',
    validateOnValueUpdate: false, // override global setting for this field
  },
};
```

## Structure

### `children`

Type: `FieldMetadata[]`

Makes this field a parent/group. Its `name` becomes a path segment and its children are rendered inside it.

```ts
const group = {
  name: 'address',
  fieldOptions: { label: 'Address' },
  children: [
    { name: 'street', type: 'text', fieldOptions: { label: 'Street' } },
    { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
  ],
};
```

When `minOccurs: 0` is set on the parent, all child requirements are suspended until at least one child has a value.

### `choice`

Type: `FieldMetadata[]`

Makes this field a choice container. Only one branch from the array should be filled in at a time. Once a branch receives a value, all siblings are disabled.

```ts
const choiceField = {
  name: 'contact',
  fieldOptions: { label: 'Preferred contact' },
  minOccurs: 1,
  choice: [
    { name: 'email', type: 'text', fieldOptions: { label: 'Email' } },
    { name: 'phone', type: 'text', fieldOptions: { label: 'Phone' } },
  ],
};
```

Combine `choice` with `maxOccurs > 1` to allow multiple independent choices (each picks its own branch).
Combine `choice` with group branches (using `children`) for complex branching forms.

### `explicitChoiceSelection`

Type: `boolean` | Default: `false` (absent)

Opts a `choice` field into selection-first rendering: no branch renders until the template calls `addChoiceOccurrence(branchKey)`, instead of the default automatic mode where every branch renders and siblings disable once one holds a value. Works for both `maxOccurs: 1` (pick exactly one branch) and `maxOccurs > 1` (add several occurrences, each one of several branches). The picker primitives (`addChoiceOccurrence`, `removeChoiceOccurrence`, `canAddChoiceOccurrence`, `activeChoiceOccurrences`, `usedChoiceOccurrences`) arrive as slot props on the `-choice` (`maxOccurs: 1`) and `-choice-array` (`maxOccurs > 1`) slots; see [Choice-Only Props](/reference/dynamic-form-template#choice-only-props). `branchKey` is always the branch's `name`, never its position. See [Select first, then fill in](/examples/choices#select-first-then-fill-in) in the Choice Fields example for the full pattern.

Picking a branch satisfies the choice's `xsd_choiceMinOccurs` rule immediately; the required fields inside the branch still enforce their own values separately.

**Switching branches clears the old branch.** Selecting a different branch sets the previous branch's data to `undefined`. Those `undefined` placeholders can linger in the raw `values` object, but they are harmless: validation and occurrence counting ignore them, and they disappear under `JSON.stringify`. If you need a fully clean object at submit time, run the exported `removeNullValues(values)` once. Set [`preserveOnSwitch`](#preserveonswitch) to keep a branch's data across switches.

```ts
const choiceField = {
  name: 'launchApproach',
  explicitChoiceSelection: true,
  choice: [
    { name: 'selfServe', fieldOptions: { label: 'Self-serve launch' } },
    { name: 'guidedRollout', fieldOptions: { label: 'Guided rollout' } },
  ],
};
```

### `preserveOnSwitch`

Type: `boolean` | Default: `false` (absent)

For a `maxOccurs: 1` choice with `explicitChoiceSelection: true` only. Keeps a branch's filled-in data when the user switches to another branch and restores it when they switch back, without flashing errors on still-empty required fields.

Switching away still clears the branch from the form values (submit only ever sees the active branch): the engine keeps an in-memory copy outside of `values`. The copy does not survive a page reload.

```ts
const choiceField = {
  name: 'contactMethod',
  explicitChoiceSelection: true,
  preserveOnSwitch: true,
  choice: [/* ... */],
};
```

### `presenceValue`

Type: `unknown` | Default: none

The value stored in the form when the user selects this choice branch. Normally a branch has fields, and filling those in is what marks the branch as selected. A branch without any fields has nothing to fill in, so without help its value stays `undefined`: validation thinks nothing was selected, and the selection is lost when the form values are submitted or loaded back in. Set `presenceValue` to fix that: the moment the user picks the branch, this value is written as the branch's value, so the selection validates and survives a save/reload round-trip.

Any JSON-serializable value works (`true`, `'selected'`, `{}`, ...), except `null` and the empty string: those read as selected but still fail the branch's own required check, so the selection would show an error. When the form loads existing values, the branch shows as selected whenever its value is not `undefined`. Selecting the branch is a session action: `resetForm()` clears a marker written by a click this session and deselects the branch, while a marker that was part of the loaded values is restored and keeps the branch selected.

Only useful on a non-repeatable (`maxOccurs: 1`) branch without `children`, inside a `choice` with `explicitChoiceSelection: true`. On other branches it is ignored, because their values already show that they were selected (a repeated branch has its occurrences, a branch with children has its filled-in fields). Using it on a branch with `children` logs a development warning. Prefer a non-empty value: if you clean up submitted values with `removeNullValues`, an empty `{}` or `[]` marker is removed and the selection is lost. Static metadata only: `computedProps` cannot set or change it at runtime.

```ts
const choiceField = {
  name: 'checkoutMethod',
  explicitChoiceSelection: true,
  choice: [
    // No fields to fill in, so it marks selection via presenceValue
    { name: 'express', presenceValue: true, fieldOptions: { label: 'Express checkout' } },
    { name: 'manual', children: [/* ... */], fieldOptions: { label: 'Enter details manually' } },
  ],
};
```

See [Express vs. manual checkout](/examples/checkout#express-vs-manual) in the Checkout example for this pattern in a full form.

### `displayOrder`

Type: `'grouped' | 'added'` | Default: `'grouped'` (absent)

For a repeatable (`maxOccurs > 1`) `explicitChoiceSelection` choice only. Selects the render order of its occurrences: `'grouped'` is the default (grouped by branch declaration order, same as `activeChoiceOccurrences`), `'added'` interleaves occurrences by the order their `addChoiceOccurrence` press happened. Reactive: changing it in the metadata re-sorts the occurrence list in place, without a remount, and the session's add history survives the flip. Display only, never written to `values`. See [Showing Occurrences in the Order They Were Added](/examples/choices#showing-occurrences-in-the-order-they-were-added) in the Choice Fields example.

```ts
const choiceField = {
  name: 'integrations',
  maxOccurs: 5,
  explicitChoiceSelection: true,
  displayOrder: 'added',
  choice: [/* ... */],
};
```

### `preserveOrder`

Type: `boolean` | Default: `false` (absent)

For a repeatable (`maxOccurs > 1`) `explicitChoiceSelection` choice only. Opts into writing an `order` field into each occurrence's own values as it is added, so add order survives a page reload or loaded saved data (unlike `displayOrder: 'added'` alone, which is ephemeral). The values stay contiguous `1..N` at all times: loaded data with missing or gapped `order` is normalized at mount (preserving its relative order) and removing an occurrence renumbers the survivors. Reactive: flipping it on mid-session seeds `order` into existing occurrences, flipping it off strips `order` from all of them; mounting with the flag absent never touches loaded data. Requires every branch to have `children`: one scalar-leaf branch disables it for the whole choice, with a development warning. Avoid declaring your own child field named `order` on branches that use it; the ordering owns that key and warns about the collision in development. See [Showing Occurrences in the Order They Were Added](/examples/choices#showing-occurrences-in-the-order-they-were-added) in the Choice Fields example.

One visible side effect: a freshly added occurrence already holds a value (its `order`), so its required fields show their required indicator immediately instead of after the first touch. Validation outcomes are identical either way; only the indicator timing shifts.

```ts
const choiceField = {
  name: 'integrations',
  maxOccurs: 5,
  explicitChoiceSelection: true,
  displayOrder: 'added',
  preserveOrder: true,
  choice: [/* ... */],
};
```

### `wizard`

Type: `boolean | WizardConfig` | Default: `false` (absent)

Marks this field as a wizard: a multi-step shape rendered through `DynamicFormItemWizard`, checked before `choice`/array/parent detection. Its pages are its `children`, in declaration order. `wizard: true` selects the defaults (a linear wizard: `next` blocks on an invalid page and forward `gotoStep` jumps are refused); pass a `WizardConfig` object to opt into per-wizard behavior:

```ts
interface WizardConfig {
  /**
   * Make the wizard non-linear: forward movement (both `next` and forward `gotoStep`) surfaces
   * page errors but never blocks, so the user can move ahead with an invalid page.
   * Default false, a linear wizard where `next` blocks and forward jumps are refused.
   */
  allowForwardJump?: boolean
  /**
   * Run validation on non-blocking forward movement so page errors surface. Default true;
   * set false for a silent jump that moves without validating. No effect on a linear `next`
   * (always validates) or on backward navigation (always silent).
   */
  validateOnJump?: boolean
}
```

```ts
const wizardField = {
  name: 'onboarding',
  wizard: { allowForwardJump: true },
  children: [
    { name: 'company', fieldOptions: { label: 'Company details' }, children: [/* ... */] },
    { name: 'plan', fieldOptions: { label: 'Plan' }, children: [/* ... */] },
  ],
};
```

A non-empty `choice` or a `maxOccurs > 1` set alongside `wizard` is inert (pages still come from `children` only) and triggers a one-time `console.warn` naming the node's path and the ignored property. A choice of wizards, or a repeated wizard, is expressed by nesting `wizard: true` nodes inside a plain `choice` branch or an array item's children instead — both fall out of the existing choice/array mechanics with no special handling.

The engine delivers step state and navigation (`currentStepIndex`, `pages`, `isFirst`, `isLast`, `isValidating`, `next()`, `prev()`, `gotoStep()`) purely as slot props on the `-wizard` / `-wizard-page` slot family — see [Wizard container and page slots](/reference/dynamic-form-template#wizard-container-and-page-slots).

::: warning
Wizard page slots must gate visibility with `v-show`, never `v-if`. All pages render continuously; the template decides what's visible. A `v-if` unmounts the page's fields, which clears their values on navigation (unless `keepValuesOnUnmount` is set) and, regardless of that setting, deregisters their validation from vee-validate, so a later submit would send that page's data unvalidated even when its values survived. Because `keepValuesOnUnmount` preserves only the values and not the field registration, `v-show` stays required for any page with fields. `v-if` is acceptable only for a field-less page (e.g. a static summary/review page with nothing to lose).
:::

Read from static metadata only: `wizard` is excluded from `ComputedPropsFieldType`, so a `computedProps` function cannot flip a node's shape mid-form.

### `attributes`

Type: `FieldMetadata[]`

Secondary metadata fields that appear alongside a field once it has a value. Inspired by XSD attributes: the parent field stores its primary value and the attributes are stored alongside it in a complex-type object.

```ts
const field = {
  name: 'phone',
  type: 'text',
  fieldOptions: { label: 'Phone' },
  attributes: [
    { name: 'verified', type: 'checkbox', minOccurs: 0, fieldOptions: { label: 'Verified' } },
  ],
};
// → values.phone.value, values.phone.verified
```

When any `attributes` are defined, `isComplexType` is automatically set to `true`.

### `isComplexType`

Type: `boolean`

When `true`, the field value is stored under a sub-property (`value` by default) rather than directly. Automatically set when `attributes` are present.

```ts
const field = { name: 'phone', isComplexType: true };
// → values.phone.value = '...' instead of values.phone = '...'
```

The sub-property name can be changed via `DynamicFormSettings.complexTypeValueProperty`.

## Reactivity

### `computedProps`

Type: `((field: ComputedPropsFieldType<FieldMetadata>, value: Ref<any>, childFields: Ref<Readonly<FieldMetadata>[]>) => void)[]`

An array of functions that run inside a Vue `computed()` in the field's component. Use them to change field properties in response to other reactive values.

```ts
const country = useFieldValue('country');

const fields = [
  {
    name: 'city',
    type: 'select',
    computedProps: [
      (field, value, childFields) => {
        // field       — writable clone of this field's metadata
        // value       — Ref to this field's current form value
        // childFields — Ref<Readonly<FieldMetadata>[]> of direct children's latest computed fields
        field.options = country.value === 'nl'
          ? [{ key: 'ams', value: 'Amsterdam' }]
          : [{ key: 'ber', value: 'Berlin' }];
      }
    ],
  },
];
```

- **`field`** — writable clone of this field's metadata. Write here to change properties reactively. In a tree typed with [`GetMetadataType`](/reference/define-metadata) it keeps your declared field type names and extended properties, so a typo'd `field.type` or an `undefined` write into a required extended property is a compile error.
- **`value`** — `Ref` to this field's current form value. Read it to subscribe to this field's own value changes. On plain `FieldMetadata` the type is `Ref<any>`; when the metadata is typed with [`GetMetadataType`](/reference/define-metadata), it is the value type declared for this field's `type` (e.g. `Ref<string | undefined>` for a `text: string` mapping). Setting `maxOccurs` widens the type with the array form (`Ref<string | string[] | undefined>`), because the type system cannot see whether the number is above 1; the engine itself only repeats a field when `maxOccurs` is greater than 1, so leave `maxOccurs` unset on single fields to keep the single-value type. The typing follows `type`, not the tree shape: on a node that also has `children` or `choice` the runtime value is the group or branch value, so omit `type` there (the value is then `Ref<unknown>`) or leave `value` unused.
- **`childFields`** — `Ref<Readonly<FieldMetadata>[]>` containing the latest computed field of each direct child. The entries are read-only — they reflect the already-computed state after all `computedProps` have run, so mutations here have no effect. Read it to subscribe to changes in children's computed state (e.g. a child becoming `hidden` or `disabled`). For array fields the entries are the computed fields of each rendered occurrence. In a tree typed with `GetMetadataType` the entries expose your extended properties as optional.

**Read-only in `computedProps`:** `name`, `path`, `parent`, `children`, `choice`, `attributes`, `fieldOptions`, `maxOccurs`, `computedProps`, `isComplexType`, `computeOnChildValueChange`.

See the [Reactive Fields guide](/guide/reactive-fields) for full examples.

### `computeOnChildValueChange`

Type: `boolean` | Default: `false`

When `true`, `computedProps` re-runs whenever any child field's **form value** changes. By default, only direct reactive reads inside `computedProps` trigger re-evaluation.

To react to changes in a child's **computed metadata** (e.g. becoming `hidden` or `disabled`) use the `childFields` parameter of `computedProps` instead — no flag needed.

```ts
const field = {
  name: 'address',
  computeOnChildValueChange: true,
  children: [/* ... */],
  computedProps: [
    (field) => {
      // re-runs when any child in 'address' changes its form value
    }
  ]
};
```

## Read-only Runtime Properties

These properties are set by the library at render time and are available in `computedProps` and slot props as read-only references.

### `parent`

Type: `Readonly<FieldMetadata> | undefined`

A reference to the parent field's metadata. Read-only — mutations are not allowed.

```ts
computedProps: [
  (field) => {
    if (field.parent?.type === 'heading') {
      field.fullWidth = true;
    }
  }
];
```

## Extended Properties

Any key you declared in the second generic parameter of `defineMetadata()` is also available directly on the `FieldMetadata` object and in slot props:

```ts
// Declared: { options?: { key: string; value: string }[]; disabled?: boolean }

const field = {
  name: 'country',
  type: 'select',
  options: [
    { key: 'nl', value: 'Netherlands' },
    { key: 'de', value: 'Germany' },
  ],
  disabled: false,
};
```

Access in your template:

<!-- eslint-skip -->

```vue
<template #select-input="{ fieldMetadata }">
  <select :disabled="fieldMetadata.disabled">
    <option v-for="opt in fieldMetadata.options" ... />
  </select>
</template>
```

## Full Example

```ts
import type { Metadata } from './MyFormTemplate.vue';

const country = useFieldValue('personalDetails.country');

const fields: Metadata[] = [
  {
    name: 'personalDetails',
    type: 'heading',
    fieldOptions: { label: 'Personal Details' },
    children: [
      {
        name: 'firstName',
        type: 'text',
        fieldOptions: { label: 'First name' },
        restriction: { minLength: 1, maxLength: 50 },
      },
      {
        name: 'lastName',
        type: 'text',
        fieldOptions: { label: 'Last name' },
        restriction: { minLength: 1, maxLength: 50 },
      },
      {
        name: 'country',
        type: 'select',
        fieldOptions: { label: 'Country' },
        options: [
          { key: 'nl', value: 'Netherlands' },
          { key: 'de', value: 'Germany' },
        ],
      },
      {
        name: 'city',
        type: 'select',
        fieldOptions: { label: 'City' },
        computedProps: [
          (field) => {
            field.options = country.value === 'nl'
              ? [{ key: 'ams', value: 'Amsterdam' }, { key: 'rtd', value: 'Rotterdam' }]
              : [{ key: 'ber', value: 'Berlin' }];
          }
        ],
      },
    ],
  },
  {
    name: 'contactMethod',
    fieldOptions: { label: 'How should we reach you?' },
    minOccurs: 1,
    choice: [
      { name: 'email', type: 'text', fieldOptions: { label: 'Email address' } },
      { name: 'phone', type: 'text', fieldOptions: { label: 'Phone number' } },
    ],
  },
  {
    name: 'pastExperiences',
    fieldOptions: { label: 'Past experience' },
    minOccurs: 0,
    maxOccurs: 5,
    children: [
      { name: 'company', type: 'text', fieldOptions: { label: 'Company' } },
      { name: 'role', type: 'text', fieldOptions: { label: 'Role' } },
    ],
  },
];
```
