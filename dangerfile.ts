import { readFileSync } from 'node:fs';
import { danger, fail, schedule, warn } from 'danger';

const modified = danger.git.modified_files;
const created = danger.git.created_files;
const allFiles = [...modified, ...created];

const publishedSrc = allFiles.filter(f => /^packages\/(core|starter)\/src\//.test(f));
const changesets = allFiles.filter(f => /^\.changeset\/(?!README).+\.md$/.test(f));

// A change to the published packages ships to consumers and needs a CHANGELOG entry.
if (publishedSrc.length > 0 && changesets.length === 0) {
  fail(
    'Source of a published package changed but no changeset was added. '
    + 'Run `pnpm changeset` (patch: no API impact, minor: backwards-compatible addition, major: breaking).',
  );
}

for (const file of changesets) {
  let content = '';
  try {
    content = readFileSync(file, 'utf8');
  }
  catch {
    continue;
  }
  if (/^['"]?@bach\.software\/[^'"]+(?:['"]\s*)?:\s*major\s*$/m.test(content)) {
    warn(`${file} declares a **major** bump. Breaking releases need deliberate sign-off; double-check the breaking change is intended and documented.`);
  }
  const body = content.replace(/^---[\s\S]*?---/, '').trim();
  if (body.length > 0 && body.length < 60) {
    warn(`${file} reads as a one-liner. Changesets become CHANGELOG entries: lead with what a consumer gains or which problem is fixed, then brief technical detail.`);
  }
}

// Functional changes ship with tests.
const functionalChanges = publishedSrc.filter(f => /\.(ts|vue)$/.test(f) && !/__tests__|\.test\.ts$/.test(f));
const testChanges = allFiles.filter(f => /__tests__|\.test\.ts$/.test(f));
if (functionalChanges.length > 0 && testChanges.length === 0) {
  warn(
    'Source files changed without any test change. Every functional change needs tests exercising the new or fixed behaviour; '
    + 'skip this only for pure refactors or comment/style-only changes.',
  );
}

const entryPoints = allFiles.filter(f => /^packages\/(core|starter)\/src\/index\.ts$/.test(f));

schedule(async () => {
  // New exports grow the public surface; prompt the surface checklist.
  for (const entry of entryPoints) {
    const diff = await danger.git.diffForFile(entry);
    if (diff && /^\+.*export /m.test(diff.added)) {
      warn(
        `${entry} adds exports. Public-surface checklist: deliberate name, optional-with-safe-default options, `
        + 'semver bump type matches, `specs/components.md` updated, docs reference page updated.',
      );
    }
  }

  // Markup snapshot tests are forbidden; they assert mechanism, not behaviour.
  for (const file of testChanges) {
    const diff = await danger.git.diffForFile(file);
    if (diff && /^\+.*toMatch(Inline)?Snapshot\(/m.test(diff.added)) {
      fail(`${file} adds a snapshot assertion. HTML snapshot tests are forbidden; assert observable behaviour instead.`);
    }
  }
});

// Public-surface changes must land with their documentation.
const docsTouched = allFiles.some(f => f.startsWith('docs/') || f === 'specs/components.md');
if (entryPoints.length > 0 && !docsTouched) {
  warn(
    'The package entry point changed but neither the docs site nor `specs/components.md` changed in this PR. '
    + 'Undocumented public API is not done: update the reference page and the surface inventory in the same change.',
  );
}
