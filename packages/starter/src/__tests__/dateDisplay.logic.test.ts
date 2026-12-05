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

describe('formatLocaleDate - time', () => {
  it('formats a bare HH:mm value under en-US', () => {
    const expected = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(1970, 0, 1, 9, 30)));
    expect(formatLocaleDate('09:30', 'en-US')).toBe(expected);
  });

  it('accepts an optional seconds component', () => {
    const expected = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(1970, 0, 1, 9, 30, 45)));
    expect(formatLocaleDate('09:30:45', 'en-US')).toBe(expected);
  });

  it('is parsed via explicit hour/minute parts, never new Date(\'HH:mm\')', () => {
    // A bare time string has no date component, so new Date('HH:mm') returns Invalid Date in
    // every JS engine; formatLocaleDate must still produce a real, non-empty result.
    expect(Number.isNaN(new Date('00:15').getTime())).toBe(true);
    expect(formatLocaleDate('00:15', 'en-US')).not.toBe('00:15');
  });

  it('keeps the stored wall-clock time regardless of the process local timezone', () => {
    // 00:15 is deliberately before the CI TZ=Europe/Amsterdam offset would roll into the
    // previous or next hour under a naive, non-UTC-anchored parse.
    const utcAnchoredExpectation = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(1970, 0, 1, 0, 15)));
    expect(formatLocaleDate('00:15', 'en-US')).toBe(utcAnchoredExpectation);
  });

  it('accepts a custom Intl.DateTimeFormatOptions, overriding the default timeStyle', () => {
    expect(formatLocaleDate('09:30', 'en-US', { hour: '2-digit', minute: '2-digit', hour12: false })).toBe('09:30');
  });

  it('returns a non-ISO value unchanged instead of throwing', () => {
    expect(formatLocaleDate('not-a-time', 'en-US')).toBe('not-a-time');
  });
});

describe('formatLocaleDate - datetime-local', () => {
  it('formats a stored YYYY-MM-DDTHH:mm value under en-US', () => {
    const expected = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, 2, 2, 9, 30)));
    expect(formatLocaleDate('2026-03-02T09:30', 'en-US')).toBe(expected);
  });

  it('accepts an optional seconds component', () => {
    const expected = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, 2, 2, 9, 30, 45)));
    expect(formatLocaleDate('2026-03-02T09:30:45', 'en-US')).toBe(expected);
  });

  it('keeps the stored wall-clock date and time exactly as stored, computed independently of the implementation under test', () => {
    // A wall clock of 00:15 would roll back to the previous calendar day under a naive
    // local-timezone parse in any negative-UTC-offset timezone; the expectation here is built
    // directly from Date.UTC, independent of formatLocaleDate's own implementation.
    const utcAnchoredExpectation = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, 2, 2, 0, 15)));
    expect(formatLocaleDate('2026-03-02T00:15', 'en-US')).toBe(utcAnchoredExpectation);
  });

  it('formats the same stored value differently under nl-NL', () => {
    const enResult = formatLocaleDate('2026-03-02T09:30', 'en-US');
    const nlResult = formatLocaleDate('2026-03-02T09:30', 'nl-NL');
    expect(enResult).not.toBe(nlResult);
  });

  it('accepts a custom Intl.DateTimeFormatOptions, overriding the default dateStyle/timeStyle', () => {
    expect(formatLocaleDate('2026-03-02T09:30', 'en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })).toBe('03/02/2026, 09:30');
  });

  it('returns a non-ISO value unchanged instead of throwing', () => {
    expect(formatLocaleDate('not-a-datetime', 'en-US')).toBe('not-a-datetime');
  });
});
