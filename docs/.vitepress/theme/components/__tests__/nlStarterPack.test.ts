import type { StarterLanguagePack } from '@bach.software/vue-dynamic-form-starter';
import { enStarterPack } from '@bach.software/vue-dynamic-form-starter';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { nlStarterPack } from '../nlStarterPack';

interface StringLeaf {
  path: string
  value: string
}

function collectStringLeaves(source: unknown, prefix = ''): StringLeaf[] {
  if (typeof source === 'string')
    return [{ path: prefix, value: source }];
  if (source === null || typeof source !== 'object')
    return [];
  return Object.entries(source as Record<string, unknown>).flatMap(([key, value]) =>
    collectStringLeaves(value, prefix ? `${prefix}.${key}` : key),
  );
}

function placeholderTokens(value: string): string[] {
  return [...value.matchAll(/\{[^}]+\}/g)].map(match => match[0]).sort();
}

// `enStarterPack` itself, minus `messages`: this is exactly the set of chrome strings a pack
// needs to cover, imported from the real package so a key a later story adds is never silently
// left untranslated here.
const { messages: _enMessages, ...englishChrome } = enStarterPack;
const { messages: dutchMessages, ...dutchChrome } = nlStarterPack;

describe('the Dutch worked example, as a StarterLanguagePack', () => {
  it('matches the shipped pack type', () => {
    expectTypeOf(nlStarterPack).toMatchTypeOf<StarterLanguagePack>();
  });

  it('declares every chrome string the shipped English pack declares, no more, no less', () => {
    const englishPaths = collectStringLeaves(englishChrome).map(leaf => leaf.path).sort();
    const dutchPaths = collectStringLeaves(dutchChrome).map(leaf => leaf.path).sort();
    expect(dutchPaths).toEqual(englishPaths);
  });

  it('declares all 18 unprefixed validation message keys, none xsd_/vdf_-prefixed', () => {
    const keys = Object.keys(dutchMessages);
    expect(keys).toHaveLength(18);
    expect(keys).toEqual(Object.keys(enStarterPack.messages!));
    expect(keys.some(key => key.startsWith('xsd_') || key.startsWith('vdf_'))).toBe(false);
  });

  it('keeps every placeholder token a chrome string uses', () => {
    const englishLeaves = collectStringLeaves(englishChrome);
    const dutchByPath = new Map(collectStringLeaves(dutchChrome).map(leaf => [leaf.path, leaf.value]));

    for (const leaf of englishLeaves) {
      const englishTokens = placeholderTokens(leaf.value);
      if (englishTokens.length === 0)
        continue;
      const dutchValue = dutchByPath.get(leaf.path);
      expect(dutchValue, `missing Dutch value for ${leaf.path}`).toBeDefined();
      expect(placeholderTokens(dutchValue!), `placeholder mismatch at ${leaf.path}`).toEqual(englishTokens);
    }
  });

  it('keeps every placeholder token a validation message uses', () => {
    for (const [key, englishMessage] of Object.entries(enStarterPack.messages!)) {
      const englishTokens = placeholderTokens(englishMessage as string);
      if (englishTokens.length === 0)
        continue;
      const dutchMessage = dutchMessages[key as keyof typeof dutchMessages];
      expect(placeholderTokens(dutchMessage as string), `placeholder mismatch at messages.${key}`).toEqual(englishTokens);
    }
  });

  it('declares its own BCP 47 locale tag, distinct from the English pack', () => {
    expect(nlStarterPack.locale).toBe('nl-NL');
    expect(nlStarterPack.locale).not.toBe(enStarterPack.locale);
  });
});
