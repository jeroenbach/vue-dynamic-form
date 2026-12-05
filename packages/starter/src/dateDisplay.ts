/**
 * Read-only, locale-aware display of a stored `date` value (`YYYY-MM-DD`, the format the native
 * `<input type="date">` always stores and the only format this util accepts). Not used by
 * `StarterFormTemplate` itself: the native control's own editing display follows the browser/OS
 * locale, which a page cannot override. This is for a consumer rendering the stored value as
 * plain text elsewhere, e.g. a review row or a success screen.
 */

/**
 * Formats a stored `YYYY-MM-DD` date string under the given locale, independent of the process's
 * own local timezone. The date is built from its explicit year/month/day parts rather than parsed
 * from the string directly, so the result never shifts by a day depending on where the code runs.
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

export function formatLocaleDate(value: string, locale: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match)
    return value;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

  return getDateFormatter(locale, options).format(date);
}
