import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collectSourceFiles } from './helpers/sourceScan';

// prototypeParity.test.ts locates the design source by its real folder path,
// which happens to carry the feature's folder name; that is a file-system
// reference, not a process citation, so it is excluded from this scan.
//
// ReviewGroup.vue, the readonly chrome components, and readonlyDisplay.ts render or return a
// literal em dash as a placeholder glyph for an empty value, a typographic use distinct from
// connecting clauses in prose, so they (and the tests asserting that glyph) are excluded from
// the em-dash check specifically (they still run the process reference check below).
const emDashExclusionNames = ['ReviewGroup.vue', 'ArrayField.vue', 'ArraySectionCard.vue', 'ChoiceArraySectionCard.vue', 'ChoiceSectionCard.vue', 'readonlyDisplay.ts'];
const emDashExclusionTestNames = ['readonlyDisplay.logic.test.ts', 'StarterFormTemplate.readonly.logic.test.ts', 'StarterFormTemplate.readonly.containers.logic.test.ts'];
const emDashExclusions = [
  ...emDashExclusionNames.map(name => path.join(path.dirname(fileURLToPath(import.meta.url)), '..', name)),
  ...emDashExclusionTestNames.map(name => path.join(path.dirname(fileURLToPath(import.meta.url)), name)),
];
const sources = collectSourceFiles([
  fileURLToPath(import.meta.url),
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'prototypeParity.test.ts'),
]);

// Built from pieces so this file does not match its own patterns.
const emDash = String.fromCodePoint(0x2014);
const processReferences = [
  new RegExp(`${'FEAT'}-\\d`),
  new RegExp(`\\b${'ST'}-\\d`),
  new RegExp(`\\b${'AC'}\\d`),
  new RegExp(`${'ADR'}-\\d`),
  new RegExp(`${'finding'} \\d`, 'i'),
  new RegExp(`${'QA'} ${'plan'}`, 'i'),
  new RegExp(`${'decision'} \\d`, 'i'),
];

describe('source hygiene', () => {
  it('contains no em dashes, aside from the documented placeholder-glyph exception', () => {
    const excluded = new Set(emDashExclusions.map(file => path.resolve(file)));
    const hits = sources
      .filter(file => !excluded.has(path.resolve(file.path)))
      .filter(file => file.content.includes(emDash))
      .map(file => path.basename(file.path));
    expect(hits).toEqual([]);
  });

  it('contains no references to process artifacts', () => {
    const hits = sources
      .filter(file => processReferences.some(pattern => pattern.test(file.content)))
      .map(file => path.basename(file.path));
    expect(hits).toEqual([]);
  });
});
