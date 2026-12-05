import { describe, expect, it } from 'vitest';
import { interpolatePackText, resolvePackLocale, resolvePackText } from '@/languagePack';

const pack = {
  locale: 'xx-XX',
  array: { addButtonText: 'Pack text' },
};

describe('resolvePackText', () => {
  it('returns the explicit value when set', () => {
    expect(resolvePackText('Explicit', pack, 'array.addButtonText', 'Fallback')).toBe('Explicit');
  });

  it('honors an explicit empty string as set, not absent', () => {
    expect(resolvePackText('', pack, 'array.addButtonText', 'Fallback')).toBe('');
  });

  it('falls through to the pack value when no explicit value is set', () => {
    expect(resolvePackText(undefined, pack, 'array.addButtonText', 'Fallback')).toBe('Pack text');
  });

  it('falls through to the fallback when neither explicit nor pack supplies a value', () => {
    expect(resolvePackText(undefined, pack, 'array.missingKey', 'Fallback')).toBe('Fallback');
  });

  it('falls through to undefined when no fallback is given either', () => {
    expect(resolvePackText(undefined, pack, 'array.missingKey')).toBeUndefined();
  });

  it('falls through to the fallback when no pack is active at all', () => {
    expect(resolvePackText(undefined, undefined, 'array.addButtonText', 'Fallback')).toBe('Fallback');
  });

  it('reads a lookup-function pack by calling it with the key', () => {
    const lookup = (key: string) => (key === 'array.addButtonText' ? 'From function' : undefined);
    expect(resolvePackText(undefined, lookup, 'array.addButtonText', 'Fallback')).toBe('From function');
  });

  it('falls through to the fallback, never another source, when a lookup function returns undefined for the key', () => {
    const lookup = () => undefined;
    expect(resolvePackText(undefined, lookup, 'array.addButtonText', 'Fallback')).toBe('Fallback');
  });

  it('prefers explicit over a lookup function too', () => {
    const lookup = () => 'From function';
    expect(resolvePackText('Explicit', lookup, 'array.addButtonText', 'Fallback')).toBe('Explicit');
  });

  it('returns undefined for a dotted key whose parent segment is absent', () => {
    expect(resolvePackText(undefined, { locale: 'en-US' }, 'password.showAriaLabel')).toBeUndefined();
  });

  describe('with params, interpolates the token in whichever source wins', () => {
    it('interpolates an explicit value', () => {
      expect(resolvePackText('Add {itemName}', pack, 'array.addButtonText', 'Fallback {itemName}', { itemName: 'player' })).toBe('Add player');
    });

    it('interpolates a pack value', () => {
      const tokenPack = { locale: 'xx-XX', array: { addButtonText: 'Pack {itemName}' } };
      expect(resolvePackText(undefined, tokenPack, 'array.addButtonText', 'Fallback {itemName}', { itemName: 'player' })).toBe('Pack player');
    });

    it('interpolates the fallback', () => {
      expect(resolvePackText(undefined, pack, 'array.missingKey', 'Fallback {itemName}', { itemName: 'player' })).toBe('Fallback player');
    });
  });
});

describe('interpolatePackText', () => {
  it('replaces every occurrence of a repeated token', () => {
    expect(interpolatePackText('Voeg {itemName} toe aan {itemName}', { itemName: 'speler' })).toBe('Voeg speler toe aan speler');
  });

  it('leaves a token with no value in params visible', () => {
    expect(interpolatePackText('New {itemName}', {})).toBe('New {itemName}');
  });
});

describe('resolvePackLocale', () => {
  it('returns the locale setting when set', () => {
    expect(resolvePackLocale({ locale: 'nl-NL', activePack: { locale: 'fr-FR' } })).toBe('nl-NL');
  });

  it('returns a static pack\'s own locale when no locale setting is given', () => {
    expect(resolvePackLocale({ activePack: { locale: 'nl-NL' } })).toBe('nl-NL');
  });

  it('returns en-US for a lookup-function pack, which carries no locale of its own', () => {
    expect(resolvePackLocale({ activePack: () => undefined })).toBe('en-US');
  });

  it('returns en-US when nothing is set at all', () => {
    expect(resolvePackLocale({})).toBe('en-US');
  });
});
