import { describe, expect, it } from 'vitest';
import { formatNumberForDisplay, getLocaleSeparators, parseLocaleNumberToCanonical } from '@/numberFormat';

describe('formatNumberForDisplay', () => {
  it('never rounds away a digit the fractionDigits restriction does not allow', () => {
    expect(formatNumberForDisplay('1.234', 'en-US', { fractionDigits: 2 })).toBe('1.234');
  });

  it('shows a value beyond float64 precision ungrouped, with its exact digits', () => {
    expect(formatNumberForDisplay('123456789012345678', 'en-US')).toBe('123456789012345678');
  });

  it('keeps a stored trailing zero on the normal, within-precision path', () => {
    expect(formatNumberForDisplay('1234.50', 'nl-NL', { fractionDigits: 2 })).toBe('1.234,50');
  });
});

describe('parseLocaleNumberToCanonical', () => {
  it.each([
    ['narrow no-break space', '1 234,56'],
    ['plain keyboard space', '1 234,56'],
    ['no-break space', '1 234,56'],
  ])('treats a %s as fr-FR\'s group separator', (_label, value) => {
    expect(parseLocaleNumberToCanonical(value, 'fr-FR')).toBe('1234.56');
  });

  it('still parses a non-space group separator for nl-NL', () => {
    expect(parseLocaleNumberToCanonical('1.234,56', 'nl-NL')).toBe('1234.56');
  });

  it('does not strip a plain space for nl-NL, whose own group separator is not a space', () => {
    expect(parseLocaleNumberToCanonical('1 234', 'nl-NL')).toBe('1 234');
  });
});

describe('getLocaleSeparators', () => {
  it('returns the same cached object on a second call for the same locale', () => {
    expect(getLocaleSeparators('en-US')).toBe(getLocaleSeparators('en-US'));
  });
});
