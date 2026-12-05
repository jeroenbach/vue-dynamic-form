/**
 * Read-only, locale-aware display of a stored `date`, `time`, or `datetime-local` value: the
 * `YYYY-MM-DD`, `HH:mm`(`:ss`), and `YYYY-MM-DDTHH:mm`(`:ss`) formats the matching native inputs
 * always store. Not used by `StarterFormTemplate`'s own editing controls: their editing display
 * follows the browser/OS locale, which a page cannot override. This is for a consumer rendering a
 * stored value as plain text elsewhere, e.g. a review row, a success screen, or a readonly field.
 */

// Intl.DateTimeFormat construction is expensive and a form reuses the same locale/options pair
// for every row it renders, so instances are cached.
const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  const cached = dateFormatterCache.get(key);
  if (cached)
    return cached;

  const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  dateFormatterCache.set(key, formatter);
  return formatter;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Formats a stored `date`/`time`/`datetime-local` string under the given locale, independent of
 * the process's own local timezone. The value is parsed into its explicit year/month/day/hour/
 * minute/second parts (never handed to `new Date(string)` directly) and anchored to UTC before
 * formatting, so the result never shifts by a day or an hour depending on where the code runs.
 * A value that does not match any of the three shapes is returned unchanged.
 */
export function formatLocaleDate(value: string, locale: string, options?: Intl.DateTimeFormatOptions): string {
  const dateMatch = DATE_PATTERN.exec(value);
  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return getDateFormatter(locale, options ?? { dateStyle: 'long' }).format(date);
  }

  const dateTimeMatch = DATE_TIME_PATTERN.exec(value);
  if (dateTimeMatch) {
    const [, year, month, day, hour, minute, second] = dateTimeMatch;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second ?? 0)));
    return getDateFormatter(locale, options ?? { dateStyle: 'long', timeStyle: 'short' }).format(date);
  }

  const timeMatch = TIME_PATTERN.exec(value);
  if (timeMatch) {
    const [, hour, minute, second] = timeMatch;
    const date = new Date(Date.UTC(1970, 0, 1, Number(hour), Number(minute), Number(second ?? 0)));
    return getDateFormatter(locale, options ?? { timeStyle: 'short' }).format(date);
  }

  return value;
}
