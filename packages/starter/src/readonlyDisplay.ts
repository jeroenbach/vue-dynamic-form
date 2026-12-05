import type { NumberFieldRestriction } from '@/numberFormat';
import { formatLocaleDate } from '@/dateDisplay';
import { formatNumberForDisplay } from '@/numberFormat';

/** A select/radio option, the shape already used by `StarterFieldProperties.options`. */
export interface ReadonlyDisplayOption {
  key: string
  value: string
}

/** The slice of a field's metadata `formatReadonlyValue` needs to pick its display branch. */
export interface ReadonlyDisplayFieldMetadata {
  type?: string
  options?: ReadonlyDisplayOption[]
  restriction?: NumberFieldRestriction
}

/** Default locale used when a call site has none to give, matching `enStarterPack.locale`. */
const DEFAULT_LOCALE = 'en-US';

/**
 * The active pack's own locale and boolean-label text, threaded in by the caller so
 * `formatReadonlyValue` stays a pure function with no pack-resolution logic of its own.
 * `locale` drives the `date`/`time`/`datetime-local` branches; `checkboxTrueLabel`/
 * `checkboxFalseLabel` drive the `checkbox` branch. Both fall back to an English default when
 * left out, so a call site that supplies neither (or omits the whole pack) still works.
 */
export interface ReadonlyDisplayPack {
  locale?: string
  checkboxTrueLabel?: string
  checkboxFalseLabel?: string
}

/** What a readonly field actually renders: display text plus the modifier flags `.sft-readonly-value` reads. */
export interface ReadonlyDisplayValue {
  text: string
  isEmpty: boolean
  isMultiline?: boolean
  isMono?: boolean
}

const EMPTY_PLACEHOLDER = '—';

/** Fixed so the mask never leaks the real password's length. */
const PASSWORD_MASK_LENGTH = 12;

function isBlankString(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/**
 * Turns a field's raw stored value into the text a readonly field shows, picking the branch by
 * `fieldMetadata.type`. Every type shows its display value, never its raw stored key: an option
 * label for `select`/`radio`, a filename for `file`, a fixed-length mask for `password`, a
 * locale-formatted string for `date`/`time`/`datetime-local` (falling back to the raw stored
 * string when it does not parse), a locale-grouped number for `decimal` (falling back to the
 * raw stored string when it is not a canonical numeric string), and so on.
 */
export function formatReadonlyValue(
  fieldMetadata: ReadonlyDisplayFieldMetadata,
  value: unknown,
  pack?: ReadonlyDisplayPack,
): ReadonlyDisplayValue {
  switch (fieldMetadata.type) {
    case 'date':
    case 'time':
    case 'datetime-local': {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: formatLocaleDate(String(value), pack?.locale ?? DEFAULT_LOCALE), isEmpty: false };
    }
    case 'decimal': {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: formatNumberForDisplay(String(value), pack?.locale ?? DEFAULT_LOCALE, fieldMetadata.restriction), isEmpty: false };
    }
    case 'checkbox': {
      if (value === undefined)
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      const label = value
        ? (pack?.checkboxTrueLabel ?? 'Yes')
        : (pack?.checkboxFalseLabel ?? 'No');
      return { text: label, isEmpty: false };
    }
    case 'password': {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: '•'.repeat(PASSWORD_MASK_LENGTH), isEmpty: false, isMono: true };
    }
    case 'file': {
      const file = value as File | undefined;
      if (!file)
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: file.name, isEmpty: false };
    }
    case 'select':
    case 'radio': {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      const label = fieldMetadata.options?.find(option => option.key === value)?.value;
      return { text: label ?? String(value), isEmpty: false };
    }
    case 'textarea': {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: String(value), isEmpty: false, isMultiline: true };
    }
    default: {
      if (isBlankString(value))
        return { text: EMPTY_PLACEHOLDER, isEmpty: true };
      return { text: String(value), isEmpty: false };
    }
  }
}
