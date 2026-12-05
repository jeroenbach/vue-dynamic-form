import type { ValidationMessage } from '@/types/ValidationMessage';

/**
 * The provide/inject key under which `DynamicForm` shares its settings with all
 * fields inside it. Use it with `inject()` if your own component needs the settings.
 */
export const dynamicFormSettingsKey = Symbol('dynamicFormSettings');

export type DynamicFormSettings<
  ExtendedProperties extends object = object,
> = {
  /**
   * Enables diagnostic data output via concealed DOM elements for reactivity testing
   */
  analytics?: boolean

  /**
   * In case of a complex type the value is stored in a value property, i.e. { value: 'the actual value' }
   * Use complexTypeValueProperty to change the property name, for example 'myValue' will result in { myValue: 'the actual value' }
   */
  complexTypeValueProperty?: string

  /**
   * When true, validates fields on every value change.
   * When false, only validates on submit.
   *
   * Defaults to true.
   */
  validateOnValueUpdate?: boolean

  /**
   * When true, validates fields on every value change after the first submit.
   * When false, listen to the validateOnValueUpdate.
   *
   * Defaults to false.
   */
  validateOnValueUpdateAfterSubmit?: boolean

  /**
   * When true, validates fields on blur.
   *
   * Defaults to false.
   */
  validateOnBlur?: boolean

  /**
   * When true, validates fields on every value change when the field has an error.
   *
   * Defaults to true (applied by DynamicForm).
   */
  validateWhenInError?: boolean

  /**
   * Form-wide default for `FieldMetadata.skipValidation`. Applies to every field that has no
   * explicit `skipValidation` of its own and no ancestor with an explicit value. See
   * `FieldMetadata.skipValidation` for the full cascade and the rules it suppresses.
   *
   * Defaults to false (validation runs as normal).
   */
  skipValidation?: boolean

  /**
   * Use this setting to override the default text of the validation messages.
   *
   * Each message accepts either a `string` template or a `(ctx) => string` function.
   *
   * String templates support the following placeholders:
   * - `{field}` — the field label
   * - `{value}` — the current field value
   * - `{0}`, `{1}`, ... — rule params by position (e.g. `{0}` = the limit value)
   * - Named params where supported (e.g. `{min}`, `{max}`)
   *
   * Examples:
   * ```ts
   * required: 'The {field} field is required'
   * minLength: 'The {field} must be at least {0} characters'
   * minLength: (ctx) => `${ctx.field} is too short`
   * ```
   */
  messages?: {
    /** XSD: required. Available placeholders: `{field}` */
    required?: ValidationMessage
    /** XSD: minOccurs. Available placeholders: `{field}`, `{0}` or `{min}` (min number of filled items) */
    minOccurs?: ValidationMessage
    /** XSD: maxOccurs. Available placeholders: `{field}`, `{0}` or `{max}` (max number of allowed items) */
    maxOccurs?: ValidationMessage
    /** XSD: choiceMinOccurs. Available placeholders: `{field}`, `{0}` or `{min}` (min number of filled items) */
    choiceMinOccurs?: ValidationMessage
    /** XSD: choiceMaxOccurs. Available placeholders: `{field}`, `{0}` or `{max}` (max number of choice occurrences allowed) */
    choiceMaxOccurs?: ValidationMessage
    /**
     * Non-XSD: maxOccursTotal, a choice branch's opt-in cap on its own total raw occurrence
     * count. Available placeholders: `{field}`, `{0}` or `{max}` (the offending branch's cap).
     *
     * This is a single choice-level aggregate, not a per-branch error: `{field}` resolves to the
     * choice's own anchor label, never the branch's, so the message cannot name which branch is
     * over its cap. When several branches breach their own `maxOccursTotal` at once, `{max}`/`{0}`
     * carry the cap of the first offending branch in declaration order only, not every breached
     * cap. A single-branch choice skips choice-level validation entirely; there a breach surfaces
     * as the branch's own `maxOccurs` message instead.
     */
    maxOccursTotal?: ValidationMessage
    /** XSD: minLength. Available placeholders: `{field}`, `{0}` or `{length}` (min length) */
    minLength?: ValidationMessage
    /** XSD: maxLength. Available placeholders: `{field}`, `{0}` or `{length}` (max length) */
    maxLength?: ValidationMessage
    /** XSD: length. Available placeholders: `{field}`, `{0}` or `{length}` (exact length) */
    length?: ValidationMessage
    /** XSD: pattern. Available placeholders: `{field}`, `{0}` or `{pattern}` (regex pattern) */
    pattern?: ValidationMessage
    /** XSD: minInclusive. Available placeholders: `{field}`, `{0}` or `{min}` (min value, inclusive) */
    minInclusive?: ValidationMessage
    /** XSD: maxInclusive. Available placeholders: `{field}`, `{0}` or `{max}` (max value, inclusive) */
    maxInclusive?: ValidationMessage
    /** XSD: minExclusive. Available placeholders: `{field}`, `{0}` or `{min}` (min value, exclusive) */
    minExclusive?: ValidationMessage
    /** XSD: maxExclusive. Available placeholders: `{field}`, `{0}` or `{max}` (max value, exclusive) */
    maxExclusive?: ValidationMessage
    /** XSD: enumeration. Available placeholders: `{field}` */
    enumeration?: ValidationMessage
    /** XSD: whiteSpace. Available placeholders: `{field}`, `{0}` or `{mode}` (preserve | replace | collapse) */
    whiteSpace?: ValidationMessage
    /** XSD: fractionDigits. Available placeholders: `{field}`, `{0}` or `{digits}` (max decimal places) */
    fractionDigits?: ValidationMessage
    /** XSD: totalDigits. Available placeholders: `{field}`, `{0}` or `{digits}` (max total digits) */
    totalDigits?: ValidationMessage
  }
} & ExtendedProperties;
