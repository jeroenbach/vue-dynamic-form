import { describe, expect, it } from 'vitest';
import { enStarterPack, starterMessages } from '@/languagePack';

const unprefixedMessageKeys = [
  'required',
  'minOccurs',
  'maxOccurs',
  'choiceMinOccurs',
  'choiceMaxOccurs',
  'maxOccursTotal',
  'minLength',
  'maxLength',
  'length',
  'pattern',
  'minInclusive',
  'maxInclusive',
  'minExclusive',
  'maxExclusive',
  'enumeration',
  'whiteSpace',
  'fractionDigits',
  'totalDigits',
];

describe('starterMessages', () => {
  it('returns the shipped English dictionary when called with no argument', () => {
    expect(starterMessages()).toEqual(enStarterPack.messages);
  });

  it('returns an empty dictionary when called explicitly with undefined, never the English set', () => {
    expect(starterMessages(undefined)).toEqual({});
  });

  it('returns a partial dictionary exactly as given, with no backfill from the English set', () => {
    const partial = { required: 'x' };

    expect(starterMessages(partial)).toEqual({ required: 'x' });
    expect(Object.keys(starterMessages(partial))).toEqual(['required']);
  });

  it('covers exactly the 18 unprefixed DynamicFormSettings.messages keys, never an xsd_*/vdf_* rule name', () => {
    const keys = Object.keys(starterMessages());

    expect(keys).toHaveLength(18);
    expect(new Set(keys)).toEqual(new Set(unprefixedMessageKeys));
    for (const key of keys)
      expect(key).not.toMatch(/^(xsd_|vdf_)/);
  });

  it('ships every message as a string or a function, no other shape', () => {
    for (const value of Object.values(starterMessages()))
      expect(['string', 'function']).toContain(typeof value);
  });
});
