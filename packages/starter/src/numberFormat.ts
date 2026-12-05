/**
 * Locale-aware display and parsing for a `decimal` field. The stored model value always stays
 * the canonical, period-decimal string the engine's `fractionDigits`/`totalDigits` restriction
 * rules validate; only what the user sees in the input changes.
 *
 * Display happens on blur only. While the field is focused the plain, ungrouped form of the
 * current value is shown instead (the locale's own decimal separator, no grouping), so a
 * focus-then-blur with no edit always round-trips to the exact value it started from.
 */

export interface NumberFieldRestriction {
  fractionDigits?: number
  totalDigits?: number
}

/**
 * The canonical period-decimal string of a model value. The model contract stores numeric
 * fields as canonical strings, but an API payload easily seeds a plain JS number. Canonicalize
 * before formatting or parsing: a raw number fed to the locale parser would have its `.` read
 * as a group separator, silently changing the value's magnitude on the first keystroke.
 */
export function canonicalNumberString(raw: unknown): string | undefined {
  if (typeof raw === 'string')
    return raw;
  return typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : undefined;
}

// Guards against `Number('') === 0` and other non-numeric strings: an unparseable value is
// passed through unformatted rather than rendered as `'0'` or `'NaN'`.
function isFiniteNumericString(value: string): boolean {
  return value !== '' && /^-?\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value));
}

function countDecimalDigits(value: string): number {
  const dotIndex = value.indexOf('.');
  return dotIndex === -1 ? 0 : value.length - dotIndex - 1;
}

// Digits that matter for display fidelity: everything except the sign, the decimal point, and
// leading zeros. Past this many digits a float64 can no longer hold the exact value.
const maxSafeDisplayDigits = 15;

function countSignificantDigits(value: string): number {
  return value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').length;
}

// Intl constructors do a locale-data lookup and are expensive; the result for a given locale
// (or locale + digit options) never changes, so every lookup after the first is a cache hit.
// This matters because parsing runs on every keystroke of a restricted numeric field.
const separatorsCache = new Map<string, { group: string, decimal: string }>();
const displayFormatterCache = new Map<string, Intl.NumberFormat>();

/**
 * The group and decimal separator characters a locale's `Intl.NumberFormat` uses, read off a
 * value large and precise enough to always produce both parts. Some locales use a non-ASCII
 * group separator (e.g. a narrow no-break space), so this must never be hardcoded to `,`/`.`.
 */
export function getLocaleSeparators(locale: string): { group: string, decimal: string } {
  const cached = separatorsCache.get(locale);
  if (cached)
    return cached;

  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  const separators = {
    group: parts.find(part => part.type === 'group')?.value ?? ',',
    decimal: parts.find(part => part.type === 'decimal')?.value ?? '.',
  };
  separatorsCache.set(locale, separators);
  return separators;
}

function getDisplayFormatter(locale: string, minimumFractionDigits: number, maximumFractionDigits: number): Intl.NumberFormat {
  const key = `${locale}|${minimumFractionDigits}|${maximumFractionDigits}`;
  const cached = displayFormatterCache.get(key);
  if (cached)
    return cached;

  const formatter = new Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits });
  displayFormatterCache.set(key, formatter);
  return formatter;
}

/**
 * Formats a canonical numeric string for display while the field is not focused: grouped, with
 * the locale's own decimal separator. Fraction digits are never rounded away: the display always
 * shows every digit actually stored, even when the value has more decimals than the
 * `fractionDigits` restriction allows, so the digits a validation error complains about stay
 * visible. `minimumFractionDigits` matches the stored digits, so a trailing zero is kept instead
 * of trimmed by `Intl`'s own defaults.
 *
 * A value with more significant digits than a float64 can hold exactly is shown ungrouped (the
 * focus form) instead: grouping it would silently display different digits than are stored.
 */
export function formatNumberForDisplay(value: string, locale: string, restriction?: NumberFieldRestriction): string {
  if (!isFiniteNumericString(value))
    return value;

  const storedDecimals = countDecimalDigits(value);
  if (countSignificantDigits(value) > maxSafeDisplayDigits || storedDecimals > 20)
    return formatNumberForFocusDisplay(value, locale);

  const maximumFractionDigits = Math.min(20, Math.max(storedDecimals, restriction?.fractionDigits ?? 0));
  const minimumFractionDigits = storedDecimals;

  return getDisplayFormatter(locale, minimumFractionDigits, maximumFractionDigits).format(Number(value));
}

/**
 * The plain, ungrouped form of a numeric string shown while the field is focused. Only the
 * decimal separator character changes; the digits are left exactly as stored, so no caret math
 * is needed.
 */
export function formatNumberForFocusDisplay(value: string, locale: string): string {
  if (value === '')
    return value;

  const { decimal } = getLocaleSeparators(locale);
  return decimal === '.' ? value : value.replace('.', decimal);
}

/**
 * Parses a locale-formatted string (grouped or plain) back to the canonical, period-decimal
 * form the engine's `fractionDigits`/`totalDigits` rules validate. Uses the same separator
 * derivation as the formatters above, which is what makes a focus-then-blur with no edit an
 * exact round trip under every locale.
 */
export function parseLocaleNumberToCanonical(value: string, locale: string): string {
  if (value === '')
    return value;

  const { group, decimal } = getLocaleSeparators(locale);

  // A locale that groups with a space usually does so with a special one (e.g. fr-FR uses the
  // narrow no-break space U+202F), but a keyboard produces a plain space, so every space-like
  // character must count as that locale's group separator.
  const groupChars = /^\s$/.test(group)
    ? new Set([group, ' ', '\u00A0', '\u202F', '\u2009'])
    : new Set([group]);

  let ungrouped = value;
  for (const groupChar of groupChars)
    ungrouped = ungrouped.split(groupChar).join('');

  return decimal === '.' ? ungrouped : ungrouped.split(decimal).join('.');
}
