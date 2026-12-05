import { describe, expect, it, vi } from 'vitest';
import * as dateDisplayModule from '@/dateDisplay';
import { formatLocaleDate as formatLocaleDateFromEntryPoint } from '@/index';
import * as numberFormatModule from '@/numberFormat';
import { formatReadonlyValue } from '@/readonlyDisplay';

describe('formatReadonlyValue', () => {
  it.each([
    ['text', 'Amelia Hartman'],
    ['number', '42'],
    ['email', 'amelia@example.com'],
    ['tel', '+44 20 7946 0318'],
    ['url', 'https://example.com'],
  ])('prints the raw stored string for %s', (type, value) => {
    expect(formatReadonlyValue({ type }, value)).toEqual({ text: value, isEmpty: false });
  });

  it('flags textarea as multiline and preserves the raw text', () => {
    const value = 'Line one\nLine two';
    expect(formatReadonlyValue({ type: 'textarea' }, value)).toEqual({ text: value, isEmpty: false, isMultiline: true });
  });

  it('shows the matched option label for select, not the stored key', () => {
    const fieldMetadata = { type: 'select', options: [{ key: 'software', value: 'Software' }] };
    expect(formatReadonlyValue(fieldMetadata, 'software')).toEqual({ text: 'Software', isEmpty: false });
  });

  it('shows the matched option label for radio, not the stored key', () => {
    const fieldMetadata = { type: 'radio', options: [{ key: 'email', value: 'Email' }] };
    expect(formatReadonlyValue(fieldMetadata, 'email')).toEqual({ text: 'Email', isEmpty: false });
  });

  it('falls back to the raw stored key when no option matches', () => {
    const fieldMetadata = { type: 'select', options: [{ key: 'software', value: 'Software' }] };
    expect(formatReadonlyValue(fieldMetadata, 'unknown')).toEqual({ text: 'unknown', isEmpty: false });
  });

  it('shows the hardcoded "Yes"/"No" fallback for checkbox when no pack is passed', () => {
    expect(formatReadonlyValue({ type: 'checkbox' }, true)).toEqual({ text: 'Yes', isEmpty: false });
    expect(formatReadonlyValue({ type: 'checkbox' }, false)).toEqual({ text: 'No', isEmpty: false });
  });

  it('routes checkbox labels through the pack when one is given', () => {
    const pack = { checkboxTrueLabel: 'Oui', checkboxFalseLabel: 'Non' };
    expect(formatReadonlyValue({ type: 'checkbox' }, true, pack)).toEqual({ text: 'Oui', isEmpty: false });
    expect(formatReadonlyValue({ type: 'checkbox' }, false, pack)).toEqual({ text: 'Non', isEmpty: false });
  });

  it('treats an unset checkbox value as empty, unlike a stored false', () => {
    expect(formatReadonlyValue({ type: 'checkbox' }, undefined)).toEqual({ text: '—', isEmpty: true });
  });

  it('shows the filename for a file value', () => {
    const file = new File(['content'], 'contract.pdf');
    expect(formatReadonlyValue({ type: 'file' }, file)).toEqual({ text: 'contract.pdf', isEmpty: false });
  });

  it('shows the empty placeholder for a missing file', () => {
    expect(formatReadonlyValue({ type: 'file' }, undefined)).toEqual({ text: '—', isEmpty: true });
  });

  it('masks a stored password with a fixed-length bullet run in the mono treatment', () => {
    expect(formatReadonlyValue({ type: 'password' }, 'short')).toEqual({ text: '•'.repeat(12), isEmpty: false, isMono: true });
  });

  it('masks two different-length passwords to the exact same mask length, so the mask never leaks the real length', () => {
    const short = formatReadonlyValue({ type: 'password' }, 'ab');
    const long = formatReadonlyValue({ type: 'password' }, 'a-much-longer-password-value');
    expect(short.text).toBe(long.text);
    expect(short.text.length).toBe(12);
  });

  it('shows the empty placeholder for an unset password', () => {
    expect(formatReadonlyValue({ type: 'password' }, '')).toEqual({ text: '—', isEmpty: true });
  });

  it.each([
    ['text', undefined],
    ['text', ''],
    ['textarea', undefined],
    ['select', undefined],
  ])('shows the empty placeholder for a %s value of %j', (type, value) => {
    const result = formatReadonlyValue({ type }, value);
    expect(result.isEmpty).toBe(true);
    expect(result.text).toBe('—');
  });

  it.each(['date', 'time', 'datetime-local'])('shows the empty placeholder for an unset %s value', (type) => {
    const result = formatReadonlyValue({ type }, undefined);
    expect(result.isEmpty).toBe(true);
    expect(result.text).toBe('—');
  });
});

describe('formatReadonlyValue - decimal locale formatting', () => {
  it('formats a canonical decimal string grouped under the given locale', () => {
    const result = formatReadonlyValue({ type: 'decimal' }, '1234.56', { locale: 'nl-NL' });
    expect(result).toEqual({ text: '1.234,56', isEmpty: false });
  });

  it('falls back to en-US when no pack/locale is given', () => {
    const result = formatReadonlyValue({ type: 'decimal' }, '1234.56');
    expect(result.text).toBe('1,234.56');
  });

  it('delegates to the real formatNumberForDisplay with the field restriction, rather than reimplementing the formatting locally', () => {
    const spy = vi.spyOn(numberFormatModule, 'formatNumberForDisplay');
    const fieldMetadata = { type: 'decimal', restriction: { fractionDigits: 2 } };
    formatReadonlyValue(fieldMetadata, '1234', { locale: 'nl-NL' });
    expect(spy).toHaveBeenCalledWith('1234', 'nl-NL', { fractionDigits: 2 });
    spy.mockRestore();
  });

  it('falls back to the raw stored string when the value is not a canonical number', () => {
    const result = formatReadonlyValue({ type: 'decimal' }, 'not-a-number', { locale: 'nl-NL' });
    expect(result).toEqual({ text: 'not-a-number', isEmpty: false });
  });

  it('shows the empty placeholder for an unset decimal value', () => {
    const result = formatReadonlyValue({ type: 'decimal' }, undefined);
    expect(result).toEqual({ text: '—', isEmpty: true });
  });
});

describe('formatReadonlyValue - date/time/datetime-local locale formatting', () => {
  it('formats a stored date through the real formatLocaleDate under the given locale', () => {
    const result = formatReadonlyValue({ type: 'date' }, '2026-03-02', { locale: 'nl-NL' });
    expect(result).toEqual({ text: formatLocaleDateFromEntryPoint('2026-03-02', 'nl-NL'), isEmpty: false });
  });

  it('falls back to en-US when no pack/locale is given', () => {
    const result = formatReadonlyValue({ type: 'date' }, '2026-03-02');
    expect(result.text).toBe(formatLocaleDateFromEntryPoint('2026-03-02', 'en-US'));
  });

  it('delegates to the real formatLocaleDate rather than reimplementing the formatting locally', () => {
    const spy = vi.spyOn(dateDisplayModule, 'formatLocaleDate');
    formatReadonlyValue({ type: 'date' }, '2026-03-02', { locale: 'nl-NL' });
    expect(spy).toHaveBeenCalledWith('2026-03-02', 'nl-NL');
    spy.mockRestore();
  });

  it('keeps a time value exactly as stored, computed independently via explicit UTC construction, not trusting the ambient TZ', () => {
    // 00:15 is deliberately early enough that a naive local-timezone parse under the CI
    // TZ=Europe/Amsterdam offset would already roll it to a different hour.
    const result = formatReadonlyValue({ type: 'time' }, '00:15', { locale: 'en-US' });
    const expected = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(1970, 0, 1, 0, 15)));
    expect(result).toEqual({ text: expected, isEmpty: false });
  });

  it('parses a bare time value through explicit parts, not new Date(\'HH:mm\')', () => {
    const result = formatReadonlyValue({ type: 'time' }, '23:59', { locale: 'en-US' });
    expect(Number.isNaN(new Date('23:59').getTime())).toBe(true);
    expect(result.isEmpty).toBe(false);
    expect(result.text).not.toBe('23:59');
  });

  it('keeps a datetime-local value exactly as stored across a timezone-sensitive wall clock, computed independently', () => {
    // 00:15 on this date would move to the previous calendar day under a negative-UTC-offset
    // timezone if the value were parsed naively instead of via explicit UTC-anchored parts.
    const result = formatReadonlyValue({ type: 'datetime-local' }, '2026-03-02T00:15', { locale: 'en-US' });
    const expected = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, 2, 2, 0, 15)));
    expect(result).toEqual({ text: expected, isEmpty: false });
  });

  it.each([
    ['date', 'not-a-date'],
    ['time', 'not-a-time'],
    ['datetime-local', 'not-a-datetime'],
  ])('falls back to the raw stored string for an unparseable %s value', (type, value) => {
    const result = formatReadonlyValue({ type }, value, { locale: 'en-US' });
    expect(result).toEqual({ text: value, isEmpty: false });
  });
});
