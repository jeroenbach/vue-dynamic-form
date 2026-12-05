import { describe, expect, it } from 'vitest';
import { formatLocaleDate } from '@/dateDisplay';
import { formatLocaleDate as formatLocaleDateFromEntryPoint } from '@/index';

describe('formatLocaleDate', () => {
  it('is the exact same function reachable from the package public entry point', () => {
    expect(formatLocaleDateFromEntryPoint).toBe(formatLocaleDate);
    expect(formatLocaleDateFromEntryPoint('2026-01-15', 'nl-NL')).toBe(formatLocaleDate('2026-01-15', 'nl-NL'));
  });

  it('formats a stored date under en-US', () => {
    expect(formatLocaleDate('2026-01-15', 'en-US')).toBe('January 15, 2026');
  });

  it('formats the same stored date differently under nl-NL', () => {
    expect(formatLocaleDate('2026-01-15', 'nl-NL')).toBe('15 januari 2026');
  });

  it('passes locale explicitly on every call, never reading an ambient default', () => {
    const enResult = formatLocaleDate('2026-03-03', 'en-US');
    const nlResult = formatLocaleDate('2026-03-03', 'nl-NL');

    expect(enResult).not.toBe(nlResult);
  });

  it('renders the same calendar date regardless of the process local timezone', () => {
    // formatLocaleDate always anchors the parsed date to UTC midnight and formats it under
    // timeZone: 'UTC', so its result must match an explicitly UTC-anchored Intl call no matter
    // which timezone the process itself runs under.
    const utcAnchoredExpectation = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, 0, 1)));
    expect(formatLocaleDate('2026-01-01', 'en-US')).toBe(utcAnchoredExpectation);

    // Demonstrates the bug this guards against: parsing a date string with no explicit UTC
    // anchor, then formatting it under a negative-UTC-offset timezone, rolls the displayed
    // calendar day back by one. formatLocaleDate's own result never matches this.
    const naiveBuggyResult = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'America/Los_Angeles' })
      .format(new Date('2026-01-01'));
    expect(formatLocaleDate('2026-01-01', 'en-US')).not.toBe(naiveBuggyResult);
  });

  it('accepts a custom Intl.DateTimeFormatOptions, overriding the default dateStyle', () => {
    expect(formatLocaleDate('2026-01-15', 'en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe('01/15/2026');
  });

  it('returns a non-ISO value unchanged instead of throwing', () => {
    expect(formatLocaleDate('', 'en-US')).toBe('');
    expect(formatLocaleDate('not-a-date', 'en-US')).toBe('not-a-date');
  });
});
