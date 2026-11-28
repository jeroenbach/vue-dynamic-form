import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageDirectory } from './helpers/sourceScan';

const rootEslintConfig = readFileSync(path.join(packageDirectory, '../../eslint.config.js'), 'utf8');

describe('root eslint hyphenation override', () => {
  it('applies camelCase hyphenation rules to every .vue file, including the starter package', () => {
    const vueBlockMatch = /files:\s*\[\s*'\*\*\/\*\.vue'\s*\][\s\S]*?\n\}/.exec(rootEslintConfig)?.[0] ?? '';

    expect(vueBlockMatch).toContain('vue/attribute-hyphenation');
    expect(vueBlockMatch).toContain('vue/v-on-event-hyphenation');
    expect(rootEslintConfig).not.toContain('packages/starter/**/*.vue');
  });
});
