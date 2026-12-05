import type { GenericValidateFunction } from 'vee-validate';

/**
 * Details about the field being validated, passed to a `ValidationMessage` function:
 * the field name, its value, and the rule's parameters (e.g. the `min` of a length rule).
 */
export type FieldValidationMetaInfo = Parameters<GenericValidateFunction>[1];

/**
 * A custom error message for a validation rule, used in `settings.messages`.
 *
 * Either a plain string, with optional placeholders like `{field}`, `{min}`, `{max}`
 * or `{0}`, or a function that receives the field details and returns the message.
 *
 * @example
 * // As a string with placeholders:
 * { xsd_minLength: '{field} needs at least {min} characters' }
 * // As a function:
 * { xsd_required: ctx => `Please fill in ${ctx.field}` }
 */
export type ValidationMessage = string | ((ctx: FieldValidationMetaInfo) => string);
