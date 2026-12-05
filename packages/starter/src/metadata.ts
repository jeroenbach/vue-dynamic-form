import type { GetDynamicFormSettingsType, GetMetadataType, WizardGotoStepOptions } from '@bach.software/vue-dynamic-form';
import type { StarterIconName } from '@/icons';
import type { StarterLanguagePack, StarterPackLookup } from '@/languagePack';
import type { Props as ReviewGroupProps } from '@/ReviewGroup.vue';
import { defineMetadata } from '@bach.software/vue-dynamic-form';

export interface StarterValueTypes {
  /** The review page of a wizard: shows the answers from earlier pages. Configure it via the `wizardSummary` property. */
  'wizardSummaryPage': never
  /** A heading with an optional `description`; holds no value. */
  'heading': never
  /** A bare layout container: renders its children in a plain CSS-grid div, no card chrome. */
  'grid': never
  /** Single-line text input. */
  'text': string
  /** Dropdown; its choices come from the `options` property. */
  'select': string
  /** Checkbox toggle storing `true`/`false`; see `checkbox.falseAsUndefined` to store `undefined` instead of `false`. */
  'checkbox': boolean | undefined
  /** Password input with a visibility toggle; see the `password` group property for its extras. */
  'password': string
  /** Multi-line text input. */
  'textarea': string
  /** Flat, mutually exclusive option list rendered as radio buttons; reuses the root `options` property `select` also reads. */
  'radio': string
  /** Native number input. The model stays a string, never a coerced JS number; see `number`'s group property for its native min/max/step hints. */
  'number': string
  /**
   * Locale-aware numeric amount (money, measurements): grouped with the locale's own decimal
   * separator while blurred, plain while editing. The model always stays the canonical,
   * period-decimal string the `fractionDigits`/`totalDigits` restriction rules validate. Named
   * after `xs:decimal`, the XSD type those facets belong to. Prefer `number` only when the
   * native spinner control is wanted.
   */
  'decimal': string
  /** Text input for an email address (native `type="email"`). */
  'email': string
  /** Text input for a phone number (native `type="tel"`). */
  'tel': string
  /** Text input for a web address (native `type="url"`). */
  'url': string
  /** Native date picker; the value is a string like `2026-12-03`. */
  'date': string
  /** Native time picker; the value is a string like `14:30`. */
  'time': string
  /** Native date and time picker; the value is a string like `2026-12-03T14:30`. */
  'datetime-local': string
  /** Single-file upload; `undefined` when no file is held. */
  'file': File | undefined
}

/**
 * A plain value, or one value per breakpoint tier. Tiers are mobile-first: a tier applies at
 * its width and up until a larger tier overrides it (`base` from 0, `md` from 768px, `lg` from
 * 1024px). The widths are fixed in the stylesheet; the "Breakpoint widths" section of the
 * theming docs shows the CSS override that changes them.
 */
export type Responsive<T> = T | { base?: T, md?: T, lg?: T };

/** Column count of a children grid; also the unit of `colSpan` and `colStart`. */
export type GridColumnCount = 1 | 2 | 3 | 4 | 5 | 6;

export interface StarterFieldProperties {
  /** Explaining text shown under the input, or as the description of a section, heading or choice card. */
  description?: string
  /** Short description of a wizard page, shown under its step title in the stepper. */
  helpText?: string
  /** When set, this message is shown in place of the input. Useful when a field only becomes relevant after another answer; set it conditionally with `computedProps`. */
  dependentOnMessage?: string
  /** Placeholder text shown inside the input while it is empty. */
  placeholder?: string
  /** Short unit label shown right after the input, e.g. "min". */
  suffix?: string
  /**
   * Native `autocomplete` attribute, forwarded to the input. Browsers and password managers
   * read it to decide what to suggest. Set it to stop a wrong guess: e.g. `'new-password'` on
   * a registration password field, and `'off'` on the text field right above it, which a
   * password manager would otherwise treat as the username.
   */
  autocomplete?: string
  /** The choices of a `select` or `radio` field: `key` is the stored value, `value` is the text the user sees. */
  options?: { key: string, value: string }[]
  /** Icon shown on this field's choice picker card, one of the built-in starter icons. */
  iconName?: StarterIconName
  /**
   * Number of equal columns of this field's children grid: a `type: 'grid'` field, or any
   * built-in chrome that lays its children out in a grid (section cards, groups, choice
   * bodies). A bare value applies from the 768px tier up; below it the grid stays one column.
   */
  columns?: Responsive<GridColumnCount>
  /** Number of parent-grid columns this field spans, or `'full'` for the whole row. A bare value applies from the 768px tier up. */
  colSpan?: Responsive<GridColumnCount | 'full'>
  /** Parent-grid column line this field starts on, e.g. to leave the rest of a row empty. A bare value applies from the 768px tier up. */
  colStart?: Responsive<GridColumnCount>
  /** Disables the input so the user cannot change it. */
  disabled?: boolean
  /** Hides the field from view while keeping it (and its value) in the form. */
  hide?: boolean
  /**
   * Renders the field's value as plain, selectable text in the existing field chrome instead of
   * an editable control: a view page, or a single locked field inside an otherwise-editable
   * form. Distinct from `disabled` (temporarily unavailable, greyed out, not focusable):
   * readonly content stays fully legible and is still part of the submitted form value. Resolves
   * through the nearest-explicit-value cascade like `disabled`: this field's own value wins,
   * else the nearest ancestor's, else `StarterSettingsProperties.readonly`, else editable. A
   * field that is both `readonly` and `disabled` renders readonly. Pair with the core
   * `skipValidation` property so a readonly field that still carries validation does not block
   * submit on a rule the user can no longer see or fix.
   */
  readonly?: boolean

  /**
   * Content of a repeatable field or section. These are your own words (the thing being
   * repeated), not chrome: the chrome sentences around them ("Add another {itemName}",
   * "No {itemNamePlural} added yet") come from the active language pack.
   */
  array?: {
    /** What one item is called (e.g. "contact"); used in default button and title texts. */
    itemName?: string
    /** Plural of `itemName` (e.g. "contacts"); used in default empty-state texts. */
    itemNamePlural?: string
    /** Name of the child field whose value titles each repeater card. */
    itemFieldForTitle?: string
    /** Hint shown under the empty-state title of a repeatable section. */
    noItemsMessage?: string
  }

  /**
   * The branch picker of an explicit choice (the click-to-select cards, or the per-branch add
   * bar of a repeatable choice). Named `choicePicker` because the core engine already owns the
   * `choice` property (the branches themselves).
   *
   * `show` configures the picker as a whole and belongs on the parent choice field.
   * `description` is different: it is set on a branch itself, and overrides that one branch's
   * card text, falling back to the branch's own `description` when unset. Use it when the
   * picker card should pitch the option in different words than the fuller explanation shown
   * in the branch body once it's selected, e.g. a short pitch on the card ("Fastest to
   * launch") versus a longer explanation once picked.
   */
  choicePicker?: {
    /** Renders the picker; without it an explicit choice shows no selection UI of its own. */
    show?: boolean
    /** Set on a branch to override its own picker-card description; falls back to the branch's `description`. */
    description?: string
  }

  /** Extras of a `password` field. */
  password?: {
    /** Shows a strength bar under the input that rates the typed password. */
    showStrengthBar?: boolean
  }

  /** Extras of a `checkbox` field. */
  checkbox?: {
    /** Store `undefined` instead of `false` when the toggle is off. */
    falseAsUndefined?: boolean
  }

  /**
   * Native spinner/stepping hints of a `number` field, forwarded as plain `min`/`max`/`step`
   * attributes. These are affordance only: they do not enforce anything on submit, so pair
   * them with a matching `restriction` (`minInclusive`/`maxInclusive`) for real validation.
   */
  number?: {
    /** Lowest value the native spinner offers. */
    min?: number
    /** Highest value the native spinner offers. */
    max?: number
    /** Amount the native spinner changes per click, e.g. `0.5`. */
    step?: number
  }

  /**
   * Native bound hints of a `date` field, forwarded as plain `min`/`max` attributes (`YYYY-MM-DD`,
   * matching the native control's own value format). Like `number?.min`/`max`, these are affordance
   * only: a violation surfaces through the browser's own validity message, not a pack-translated
   * one, and they do not enforce anything on submit. `xsd_minInclusive`/`xsd_maxInclusive` do not
   * compose with a `date` field (the engine coerces the value with `Number()`, which is always
   * `NaN` for a date string), so use this property for a real date bound instead of a restriction.
   */
  date?: {
    min?: string
    max?: string
  }

  /** Extras of a `file` field. */
  file?: {
    /** Native accept filter forwarded to the input, e.g. ".pdf,.doc,.docx". */
    accept?: string
  }

  /** The review page of a wizard (a `wizardSummaryPage` field). */
  wizardSummary?: {
    /** One card per review group, rendered through the standalone `ReviewGroup` component. */
    groups?: ReviewGroupProps[]
    /** Confirmation text shown in a highlighted box above the submit button. Without it the box is not shown. */
    confirmation?: string
  }
}

export interface StarterSlotProperties {
  /** Provided by the wizard page slot, forwarded to a page's own slot content (e.g. the summary page's edit links). */
  gotoStep?: (index: number, options?: WizardGotoStepOptions) => Promise<void> | void
}

export interface StarterSettingsProperties {
  /** Tag the fields that are optional, or tag the ones that are required. */
  showRequiredOrOptional?: 'optional' | 'required'
  /** Marks a touched, valid input with a success border and a `data-field-state` attribute. */
  showValidState?: boolean
  /**
   * The language pack supplying every chrome string the template renders (wizard buttons,
   * array/choice text, password aria labels, select/file texts, the optional tag). A static `StarterLanguagePack`
   * object, or a lookup function (e.g. a `vue-i18n` `t()` call) returning `undefined` for a
   * key it does not translate. Absent means English, the package's own built-in defaults.
   */
  activePack?: StarterLanguagePack | StarterPackLookup
  /**
   * BCP 47 tag (e.g. `'en-US'`, `'nl-NL'`) driving locale-aware number and date display.
   * Defaults to the active pack's own `locale` (or `'en-US'` with no pack active); set this to
   * decouple number/date formatting from the chrome-string pack, e.g. English chrome with
   * Dutch number formatting.
   */
  locale?: string
  /**
   * Form-wide default for `StarterFieldProperties.readonly`: applies to every field that has no
   * explicit `readonly` of its own and no ancestor with an explicit value. Combine with the core
   * `DynamicFormSettings.skipValidation` setting for the whole-form view recipe (renders readonly
   * and stops validating, without touching every field individually).
   */
  readonly?: boolean
}

/** The built-in starter field types and their extended properties. */
export const starterMetadata = defineMetadata<StarterValueTypes, StarterFieldProperties, StarterSlotProperties, StarterSettingsProperties>();

/** A field in a metadata tree built on the starter catalogue; type your `metadata` arrays with `StarterMetadata[]`. */
export type StarterMetadata = GetMetadataType<typeof starterMetadata>;

/** The `DynamicForm` settings shape when using the starter template, including the starter's own settings. */
export type StarterDynamicFormSettings = GetDynamicFormSettingsType<typeof starterMetadata>;

/**
 * Layers your own field types, field properties, slot properties, and settings on top of
 * `starterMetadata`. On a key collision your declaration replaces the built-in one.
 *
 * Purely a type carrier: nothing is merged at runtime.
 */
export function extendMetadata<
  const ExtraValueTypes extends Record<string, any> = object,
  ExtraFieldProperties extends object = object,
  ExtraSlotProperties extends object = object,
  ExtraSettingsProperties extends object = object,
>() {
  return defineMetadata<
    Omit<StarterValueTypes, keyof ExtraValueTypes> & ExtraValueTypes,
    Omit<StarterFieldProperties, keyof ExtraFieldProperties> & ExtraFieldProperties,
    Omit<StarterSlotProperties, keyof ExtraSlotProperties> & ExtraSlotProperties,
    Omit<StarterSettingsProperties, keyof ExtraSettingsProperties> & ExtraSettingsProperties
  >();
}
