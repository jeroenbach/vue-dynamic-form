---
id: ST-04
type: story
feature: FEAT-016
status: done
approved_by: "auto (delegated by feature approval)"
pr: ""
---

# Story: Readonly vs disabled guide, worked example, and release bookkeeping

## Decided without the maintainer (research)

Settled from research during story prep, not reviewed by the maintainer. Override any of these freely.

- Review finding 1 → new example page linked from `docs/examples/index.md` and the `/examples/` sidebar, matching every other examples page

## Functional
### User story
As a template author or library consumer deciding how to show locked-down content in a form, I want a guide section explaining readonly versus disabled and how both combine with `skipValidation`, plus a live worked example showing view mode, edit mode, and a mixed form, so that I can pick the right state for each field and wire the whole-form view recipe correctly without re-deriving it from the reference pages alone.

### Acceptance criteria
- AC1: Given ST-01 and ST-02 have shipped, when a reader opens `docs/guide/starter-template.md`, then a new "Readonly vs disabled" section explains: the distinction and when to use which; the nearest-explicit-value cascade (field, then ancestor, then form-level setting, then default); the whole-form view recipe (starter `readonly` + core `skipValidation` used together); the readonly+disabled precedence (readonly wins visually; `skipValidation` governs rules independently); the password-mask decision and rationale; and the misconfiguration dev-warning guardrail and what triggers it.
- AC2: Given ST-03 has not yet shipped when this story is first written, when the guide section covers `date`/`time`/`datetime-local` readonly display, then it documents the raw-string fallback behaviour accurately (ST-02's shipped behaviour) with a note that locale-formatted display lands with ST-03/FEAT-012; this paragraph is updated in place once ST-03 ships (ST-03's own Documentation reference covers that update).
- AC3: Given a new `docs/examples/*.md` page (e.g. `readonly-vs-disabled.md`), when a reader opens it, then it shows a live demo of view mode (whole form readonly, via the form-level setting), edit mode (fully editable, the default), and a mixed form (editable + readonly + disabled fields together, matching the prototype's `mixed-form` anchor), each demo backed by a real `DynamicForm` + `StarterFormTemplate` instance, not static markup.
- AC4: Given the quality gate on visual/UI changes, when this example page is finished, then a Playwright screenshot of it is attached to the PR or commit, covering both light and dark color mode.
- AC5: Given `packages/starter/README.md`, when a reader looks for readonly usage, then it documents the `readonly` field property, the form-level `readonly` setting, and the whole-form view recipe (readonly + `skipValidation` together), consistent with the guide section (AC1).
- AC6: Given the feature's decided release plan (one changeset file bumping both `@bach.software/vue-dynamic-form` and `@bach.software/vue-dynamic-form-starter` minor, as a single user-facing entry with sub-bullets), when this story runs `pnpm changeset`, then it creates that one combined changeset, written from the feature's `Problem & goal` business purpose (not the mechanism), with sub-bullets covering: the core `skipValidation` primitive; the starter `readonly` state and chrome; the whole-form view recipe; and a prominent, explicit callout of the `disabled`-on-container cascade behaviour change (finding 1, ST-02 AC12) as a deliberate, judged edge case, not a silent breaking change.
- AC7: Given `specs/components.md` already carries the core and starter rows from ST-01/ST-02, when this story finishes, then no further `specs/components.md` edit is needed beyond what those stories already made (verify, don't duplicate).

### Edge cases
- If ST-03 is parked (FEAT-012 not yet merged) when this story ships: the example page's date field in the mixed form still renders correctly via ST-02's raw-string fallback; the guide section's date paragraph reads accurately for that state (AC2), not aspirationally.
- The changeset must not claim a feature that hasn't shipped yet: if ST-03 is parked at the time this story's changeset is written, its sub-bullet describes the fallback behaviour actually shipping, not the FEAT-012-dependent final behaviour.

### Out of scope
- Any new reference-page content beyond what ST-01/ST-02/ST-03 already assign to themselves (`docs/reference/field-metadata.md`, `docs/reference/dynamic-form.md`, `docs/reference/starter-field-properties.md`, `docs/reference/starter-settings-theming.md`); this story only writes the guide, the example, the README usage section, and the changeset.
- Any further `specs/components.md` edit beyond verifying ST-01/ST-02's entries are present and accurate.
- Any code change to core or the starter package itself; this is a pure docs-and-release story.

## Design reference
`../../prototype.html`: `view-mode`, `edit-mode`, `mixed-form` (the three example-page scenarios), plus a read-through of every readonly anchor already implemented by ST-01-03 for the guide's screenshots/description accuracy. No new design language; the example page composes already-shipped rendering, it does not invent any.

## Architecture reference
Builds, per the feature architecture's "Docs & release" scope and Documentation impact table:
- `docs/guide/starter-template.md`: the "Readonly vs disabled" section (AC1-AC2).
- New `docs/examples/*.md` page with the view/edit/mixed live demo (AC3-AC4). **PROPOSED (lite review):** also updates `docs/examples/index.md` (under the "Features" grouping, alongside `Reactive Fields`/`Validation`) and the `/examples/` sidebar in `docs/.vitepress/config.ts`, so the new page is reachable from the site's own navigation, consistent with every other `docs/examples/*.md` page (see Review finding 1).
- `packages/starter/README.md`: readonly usage + whole-form view recipe (AC5).
- The single combined changeset for both packages (AC6), per the feature's "Backwards compatibility & release impact" section (minor/minor, one file, one entry, sub-bullets, the `disabled`-cascade callout mandatory).

Dependencies: ST-01 and ST-02 (the guide, example, and README content all describe their shipped behaviour); ST-03 for the date-formatted portion of the example and guide, with the documented fallback (AC2) as the degrade-gracefully path if ST-03 has not landed yet. This is the feature's last slice; nothing depends on it.

Public surface touched: none (docs and the changeset file only; the changeset itself is release bookkeeping, not a surface change).

Documentation: this story *is* the documentation work for the cross-cutting, behaviour-level items in the feature's Documentation impact table (the guide section row, the example-page row, the README row); it duplicates no reference-page content ST-01/ST-02/ST-03 already own.

Release bookkeeping: this story owns the feature's one and only changeset file (AC6). No other story in this split adds a `.changeset/*.md` file; ST-01 and ST-02 explicitly defer to this story (see their own Architecture reference notes), and ST-03 appends to this file rather than creating a second one if it ships after this story.

## QA plan

### Scope note
This story adds no `packages/core/src/` or `packages/starter/src/` runtime code (Out of scope: "Any code change to core or the starter package itself"). Its deliverables are prose and example wiring: `docs/guide/starter-template.md`, a new `docs/examples/*.md` page plus its demo component(s), `packages/starter/README.md`, and one `.changeset/*.md` file. The project's test conventions split accordingly:
- Prose acceptance criteria ("when a reader opens it, then it explains...") are verified by an explicit reading checklist, not treated as untestable: each AC's required topic list below is the checklist, so the qa-verifier checks presence and accuracy of each named item rather than a vague "read it."
- The `.vue` demo component(s) behind the example page are not unit-tested in `docs/` (no component-test harness exists there, per the existing `docs/` setup); they are covered by the manual verification checklist and the mandatory Playwright screenshot (profile's Quality gates, `CLAUDE.md` step 5).
- `pnpm docs:test` (the pure, framework-free `.ts` module suite under `docs/.vitepress/theme/components/`, e.g. `inboxRoutingMath.ts`/`workoutPlanMath.ts`/`runOfShowMath.ts`) only applies if this story extracts a pure logic module. Per the Design reference ("no new design language; the example page composes already-shipped rendering, it does not invent any"), no such module is expected: the three demos are plain metadata objects rendered through real `DynamicForm` + `StarterFormTemplate` instances, nothing computed. If the developer does introduce one anyway (for example a helper building the mixed form's six-field metadata array), it needs a matching `*.test.ts` file under `docs/.vitepress/theme/components/__tests__/`, following the existing pattern; flagged here so it isn't missed if the shape changes during implementation.
- `pnpm -r ci:test:coverage` (the codecov-tracked baseline) is unaffected by this story since no `packages/*` source changes; nothing to regress, nothing knowingly left uncovered.

### New source/fixtures this story adds (developer naming is illustrative, not prescriptive)
- `docs/examples/readonly-vs-disabled.md`: the new example page.
- Demo component(s), e.g. `FormExampleReadonlyVsDisabled.vue` (or one component per scenario), each a real `DynamicForm` + `StarterFormTemplate` instance: one with the form-level `readonly` setting on (view mode), one fully editable (edit mode, for contrast), one mixing editable/readonly/disabled fields with an error and a `showValidState` field (mixed form), matching `prototype.html`'s `view-mode`/`edit-mode`/`mixed-form` anchors.
- The mixed-form metadata needs: an editable pristine field, an editable field pre-seeded invalid (to show the error state), an editable field with `showValidState` on, a readonly mono field (employee-id-style), a readonly date field (using ST-02's raw-string fallback if ST-03 has not landed, per the story's edge case), a disabled select, and a disabled toggle/checkbox, mirroring `mixed-form`'s seven fields exactly.
- `.changeset/*.md`: the one combined changeset (AC6), this story's own deliverable.
- No new fixture/test utility is needed from existing `packages/*` test helpers, since this story adds no `packages/*` test.

### Acceptance criteria to test mapping

| AC | Test / verification | File |
| --- | --- | --- |
| AC1 (guide section explains the distinction, the cascade, the whole-form view recipe, readonly+disabled precedence, the password-mask decision+rationale, and the misconfiguration dev-warning+trigger) | Reading checklist: all six named topics must appear as identifiable content, not just alluded to. The dev-warning topic specifically must describe it as checking *effective* `skipValidation` (node, then nearest ancestor, then the form-level setting), not the node-local property, matching the feature's finding 8 `DECIDED (research)` resolution; a guide that restates the pre-fix node-local model would misdocument a decided correctness fix and must fail this check | Manual (qa-verifier reading checklist); `docs/guide/starter-template.md` |
| AC2 (date/time/datetime-local paragraph documents ST-02's raw-string fallback accurately, with a note that locale formatting lands with ST-03/FEAT-012) | Reading checklist: the paragraph must not describe locale-formatted output as already shipping unless ST-03 has actually landed by the time this story is implemented (a build-time fact-check against ST-03's status, not a QA-plan-time one); must name the fallback explicitly (raw stored string) and the forward-reference to ST-03/FEAT-012 | Manual (qa-verifier reading checklist, cross-checked against ST-03's status at implementation time); `docs/guide/starter-template.md` |
| AC3 (new example page shows view/edit/mixed live demos, each a real `DynamicForm`+`StarterFormTemplate` instance, matching the prototype's `view-mode`/`edit-mode`/`mixed-form` anchors) | Manual walkthrough against `prototype.html#view-mode`/`#edit-mode`/`#mixed-form`, field by field (see States section below for the exact per-field list). Source-read check that each demo renders through `DynamicForm`/`StarterFormTemplate` (grep the component source for both imports), not hardcoded markup, since static HTML would pass a visual check but fail the AC's actual requirement | Manual (qa-verifier walkthrough + source read); the new example page's demo component(s) |
| AC4 (Playwright screenshot of the example page in both light and dark mode, attached to PR/commit) | Process step per `CLAUDE.md`'s "Before Every Push" step 5 and the profile's Quality gates ("Visual/UI changes have a Playwright screenshot attached"). Not satisfied by a single-mode screenshot | Manual; attached to the PR, not a repo file |
| AC5 (`packages/starter/README.md` documents the `readonly` field property, the form-level `readonly` setting, and the whole-form view recipe, consistent with the guide) | Reading checklist: all three items present in the README's prose (not just a link to the guide, since the README is read standalone from the npm tarball per the project's existing README convention); diff the recipe wording against the guide section (AC1) for consistency, not just independent presence | Manual (qa-verifier reading checklist); `packages/starter/README.md` |
| AC6 (`pnpm changeset` creates the one combined changeset, business-purpose-first, bumping both packages minor, with sub-bullets for the core primitive, the starter readonly state/chrome, the whole-form recipe, and a prominent `disabled`-cascade callout) | Reading checklist per `CLAUDE.md`'s changeset rule: opens with the consumer-facing problem (view-only content rendered as disabled today) before any API detail; exactly one `.changeset/*.md` file; frontmatter bumps `@bach.software/vue-dynamic-form` and `@bach.software/vue-dynamic-form-starter` both `minor`; four required sub-bullets present; the `disabled`-cascade behaviour-change callout is visually prominent (its own sub-bullet or a called-out paragraph, not buried mid-sentence) and does not claim ST-03's locale formatting if ST-03 has not landed (edge case below) | Manual (qa-verifier reading checklist); the single `.changeset/*.md` file |
| AC7 (`specs/components.md` already carries the ST-01/ST-02 core+starter rows; no further edit needed) | Verification: grep `specs/components.md` for the core `skipValidation` note (`FieldMetadata`/`DynamicFormSettings`) and the starter `readonly` row (`StarterFieldProperties`/`StarterSettingsProperties`); confirm both are present and accurate, and confirm this story's own diff makes no edit to that file. If either row is missing at the time this story runs, that is ST-01/ST-02's own Documentation gap, not something to silently backfill here (Out of scope: "verify, don't duplicate"); report it instead | Manual (qa-verifier grep-and-read checklist); `specs/components.md` (read-only for this story) |

### Edge cases to tests
- ST-03 parked at ship time (FEAT-012 not yet merged): the mixed-form demo's date field must still render correctly via ST-02's raw-string fallback (no broken/blank date cell), and AC2's guide paragraph must read accurately for that state, not aspirationally. Checked in the same manual walkthrough as AC2/AC3; re-checked once ST-03 lands, since the fallback text and the demo's date rendering both need a follow-up pass at that point (noted for the qa-verifier, not actionable now).
- The changeset must not claim a feature that hasn't shipped: if ST-03 is parked when the changeset is written, its date/time sub-bullet (folded into the "starter readonly state and chrome" sub-bullet, or stated separately) must describe the fallback actually shipping, not FEAT-012's final locale-formatted behaviour. Checked by the same AC6 reading checklist.

### States from the feature's states policy covered by this slice
This slice demonstrates states ST-01/ST-02(/ST-03) already implement and test; it adds no new component logic, so no new automated state assertions are owed here. What the three demos must visually reproduce, matching the prototype's per-field list:
- **View mode** (`#view-mode`): every value through `.sft-readonly-value`; **empty** (`Middle name` → `—`, `.is-empty`); **multiline** (`Short bio`, `.is-multiline`, line breaks preserved); a `checkbox`'s Yes/No label; a `file`'s filename; a `date` value (raw-string fallback if ST-03 hasn't landed). No hover/focus ring on any readonly value (annotated, not a separate automated check).
- **Edit mode** (`#edit-mode`): the same record fully editable, today's baseline rendering unchanged, shown for contrast. Sanity check only: nothing here should render readonly or disabled chrome.
- **Mixed form** (`#mixed-form`): editable pristine; editable **invalid with an error message** (`.sft-error`, `role="alert"`, confirming the guardrail that an error still renders even though other fields in the same form are readonly/disabled); editable **valid** (`showValidState` on); readonly **mono** (`.is-mono`, employee-id-style); readonly **date**; **disabled** select (`is-disabled`, real `disabled` attribute); **disabled** toggle. This single section is what demonstrates the readonly+disabled visual contrast the feature's Functional overview and Design section both call for.
- **Loading**: does not apply to readonly or disabled (per the feature's states policy); note this explicitly in the manual checklist as "not applicable" rather than silently omitting it, so the verifier doesn't read its absence as a gap.
- Light and dark mode: every one of the above, per AC4. No new `--sft-*` token is introduced by this feature, so this is a visual-regression spot-check, not a new-token check.

### Reactivity / render-count
No new reactive wiring (`computedProps`, `combinedValidation`, `useFieldCascade`) is introduced by this story; it only composes already-shipped `DynamicForm`/`StarterFormTemplate` rendering with static demo metadata, so no new `*.analytics.test.ts` is owed. The one implementation pitfall worth flagging for the developer: the mixed-form demo must be one real mounted `DynamicForm` instance with mixed field-level properties, not three separately mounted sub-forms stitched together visually, since the latter would misrepresent the single-form cascade the feature's own architecture (`useFieldCascade`) guarantees. Covered by the manual walkthrough's source-read check (AC3 row above), not a new automated test.

### Coverage
No `packages/core/src/` or `packages/starter/src/` file is added or changed, so `pnpm -r ci:test:coverage`'s statement/branch/function baseline is unaffected; nothing to regress and nothing knowingly left uncovered there. If a pure docs logic module is introduced (see Scope note), it must be fully exercised by `pnpm docs:test`, mirroring every other extracted module in `docs/.vitepress/theme/components/` (all of which have a matching test file today); `docs/` coverage itself is not codecov-tracked per `CLAUDE.md`.

### Environment quirks
- `TZ=Europe/Amsterdam` is the project's pinned test timezone (`ci:test:coverage`), relevant here only if ST-03's locale-formatted date demo has landed by the time this story ships; the raw-string fallback (if ST-03 hasn't landed) carries no timezone dependency since it prints the stored string unparsed.
- `pnpm docs:build` must compile cleanly with the new page and component(s) (profile's Quality gates); the Cloudflare Pages PR preview must be checked in both color modes once `docs/` content changes, per the profile's "Design & manual verification" section.
- Docs demos consume the packages via `link:*` to `dist/`: core and starter must be rebuilt (`pnpm build`) before the new example page's readonly/disabled rendering reflects ST-01/ST-02(/ST-03)'s actual shipped behaviour, and the VitePress preview restarted afterward, per the profile's "Docs quirk" note.

### Regression risk
- **Discoverability of the new page**: see Review finding 1 below (routed as a `PROPOSED (lite review)` addition). Every existing `docs/examples/*.md` page is listed in both `docs/examples/index.md` and the `/examples/` sidebar in `docs/.vitepress/config.ts`; a page added without those two entries would be unreachable from navigation despite satisfying AC3's literal wording.
- Cross-story coupling: this story's guide text, README text, and example page are only correct if ST-01 and ST-02 ship exactly the shapes their own specs describe (the cascade resolution order, the guardrail's effective-`skipValidation` check, the `readonly`/`disabled` precedence). If either story's implementation drifts from its spec during its own review or implementation, this story's content must be revisited; flagged so a later drift isn't mistaken for a ST-04-introduced bug.
- The combined changeset (AC6) is the single highest-risk artifact in this story: it is the only `.changeset/*.md` file for the whole feature, so an inaccurate or missing sub-bullet (especially the mandatory `disabled`-cascade callout) ships straight to the CHANGELOG with no second story to catch it.
- No `packages/core` or `packages/starter` regression surface: this story touches neither package's source, so neither package's own test suite needs re-running beyond the standard `pnpm run ci`.
- `docs/examples/index.md`'s "Features" vs "Full Examples" grouping: this example is a single-capability showcase (readonly vs disabled), so it belongs under "Features" alongside `Reactive Fields`/`Validation`, not "Full Examples"; flagged since misplacing it is an easy, low-visibility mistake.

### Manual verification checklist
1. Open the new example page and walk `#view-mode` → `#edit-mode` → `#mixed-form` side by side with `prototype.html`'s matching anchors, confirming every field listed in the States section above renders with the correct chrome (readonly value, disabled control, error message, valid indicator) and that readonly text is selectable with no hover/focus ring.
2. Confirm the mixed form is one real `DynamicForm` instance (inspect the rendered DOM/Vue devtools, not just the visual result) with field-level `readonly`/`disabled`/`skipValidation` properties set per field, not three stitched-together sub-forms.
3. Take a Playwright screenshot of the example page in both light and dark mode per `CLAUDE.md`'s "Before Every Push" step 5, and attach it to the PR.
4. Read `docs/guide/starter-template.md`'s new section, `packages/starter/README.md`'s readonly usage, and the single `.changeset/*.md` file against the per-AC checklists in the mapping table above; confirm each required topic/sub-bullet is present, accurate, and consistent across the three.
5. Confirm `pnpm docs:build` compiles the new page with no error, and that the Cloudflare Pages PR preview renders it correctly in both color modes.
6. If ST-03 has landed by the time this story is implemented, re-check AC2's guide paragraph and the mixed form's date field: they must describe/show the locale-formatted value, not the raw-string fallback, and the changeset's date sub-bullet must reflect that too.

## Review

Lite (story-level) review: blockers first, per the qa-planner's three checks (every AC testable and mapped, consistency with the approved feature design/architecture, dependencies explicit).

Verified clean (so these are not findings):
- All seven ACs are mapped in the QA plan's mapping table above, with testable verification routes (AC1/AC2/AC5/AC6/AC7 as explicit reading/grep checklists, the sanctioned treatment for prose ACs in this project per the FEAT-012 ST-05 precedent; AC3 as a manual walkthrough plus a source-read check; AC4 as a process step).
- Dependencies are explicit in Architecture reference: ST-01 and ST-02 unconditionally, ST-03 only for the date-formatted portion, with the raw-string fallback named as the degrade-gracefully path. This matches the feature's Stories section exactly ("Depends on ST-01 and ST-02; depends on ST-03 only for the date-formatted portion... using ST-02's raw-string fallback there if ST-03 has not landed yet").
- AC6's changeset content (minor/minor, one file, one entry, sub-bullets, mandatory `disabled`-cascade callout) is consistent with the feature's `DECIDED (maintainer)` entry in "Backwards compatibility & release impact" and with ST-01/ST-02's own Architecture reference notes deferring the changeset to this story. No silent override.
- AC7's "verify, don't duplicate" scope is consistent with the feature's Documentation impact table, which assigns `specs/components.md` to ST-01/ST-02 for their own additions, not to this story.

Findings:

1. **(should-fix) AC3 requires the example page to be "opened" by a reader but neither the acceptance criteria nor the Architecture reference require it to be reachable from navigation.** Every existing `docs/examples/*.md` page is listed in both `docs/examples/index.md` (the "Features"/"Full Examples" grouping) and the `/examples/` sidebar in `docs/.vitepress/config.ts`; this story's AC3/Architecture reference names only the new page itself. A page added without those two entries would satisfy AC3's literal wording (it can still be "opened" via a direct URL) while being undiscoverable from the site's own navigation, exactly the gap a sibling story in this codebase (FEAT-012 ST-05) hit and had to flag as a regression risk after the fact. Suggested resolution: require the new page to be added to `docs/examples/index.md` under "Features" and to the `/examples/` sidebar in `docs/.vitepress/config.ts`, alongside the existing entries.

   **PROPOSED (lite review):** add to Architecture reference: "Also updates `docs/examples/index.md` (under the 'Features' grouping, alongside `Reactive Fields`/`Validation`) and the `/examples/` sidebar in `docs/.vitepress/config.ts`, so the new page is reachable from the site's own navigation, consistent with every other `docs/examples/*.md` page." The QA plan above already carries this as a regression-risk item and a reading-checklist addition.

   **DECIDED (research):** adopted as proposed. **Why:** matches the existing codebase pattern (every other `docs/examples/*.md` page is linked from both places), invisible to any API consumer, adds no public surface, and is trivially reversible. **Sources:** `docs/examples/index.md` and `docs/.vitepress/config.ts` (existing convention); the FEAT-012 ST-05 precedent cited in the finding.

Status: `awaiting-approval`. No blocker is open. The one should-fix (finding 1) has a `PROPOSED (lite review)` resolution written directly into this story's Architecture reference, so nothing here is left unresolved.

## Implementation notes

ST-03 is parked (`awaiting-discussion`) at implementation time, so the guide, the example, and the README all document ST-02's shipped raw-string fallback for `date`/`time`/`datetime-local`, not FEAT-012's locale-formatted behaviour, matching AC2 and the edge cases.

Built:
- `docs/guide/starter-template.md`: new "Readonly vs disabled" section covering the distinction, the cascade, readonly+disabled precedence, the whole-form view recipe (`readonly` + `skipValidation`), the misconfiguration dev-warning guardrail (effective `skipValidation`, not the node-local property), the password mask, the date/time raw-string note, and container behaviour, linking to the new example. Added to the guide's "Related" list too.
- `docs/examples/readonly-vs-disabled.md`: new example page with three live demos (`FormExampleReadonlyViewMode.vue`, `FormExampleReadonlyEditMode.vue`, `FormExampleReadonlyMixedForm.vue`), each a real `DynamicForm` + `StarterFormTemplate` instance via the existing `AdvancedForm.vue` wrapper, matching the prototype's `view-mode`/`edit-mode`/`mixed-form` anchors field-for-field. Registered in `docs/.vitepress/theme/index.ts`.
- `docs/examples/index.md` and the `/examples/` sidebar in `docs/.vitepress/config.ts`: both updated per the routed `PROPOSED (lite review)` fix, so the page is reachable from navigation, not just by direct URL.
- `packages/starter/README.md`: new "Readonly vs disabled" section (the `readonly` field property, the form-wide setting, and the whole-form view recipe), consistent with the guide.
- `.changeset/readonly-vs-disabled-field-states.md`: the one combined changeset, minor/minor, leading with the feature's `Problem & goal` business purpose, with sub-bullets for the core `skipValidation` primitive, the starter `readonly` state and chrome, the whole-form view recipe, and a dedicated sub-bullet prominently calling out the `disabled`-on-container cascade as a deliberate, judged edge case.

Deviations:
- The mixed-form demo's "Employee ID" field renders as plain readonly text, not the mono/monospace treatment shown in the prototype's static illustration. `formatReadonlyValue` (ST-02) only applies the `is-mono` modifier to `password`, not to arbitrary text fields; inventing a new mono flag for this one field would go beyond "the example page composes already-shipped rendering" (Design reference). Flagging here rather than extending the starter's shipped behaviour for a docs example.
- The work-email error and the role field's valid state in the mixed-form demo are shown without requiring the reader to interact first, via `validateOnMount: true` and `initialTouched` on the `useDynamicForm()` call in `FormExampleReadonlyMixedForm.vue`. This is docs-demo wiring only, not new product behaviour.
- `AC7` verified: `specs/components.md` already carries the ST-01 core (`skipValidation`) and ST-02 starter (`readonly`) rows; this story makes no edit to that file.

Verification:
- `pnpm run ci` (test + lint + typecheck across core, starter, docs extras, storybook typecheck): all green (core 996 tests, starter 969 tests, docs 102 tests).
- `pnpm -r ci:test:coverage`: unaffected (no `packages/*/src` change in this story); starter coverage unchanged at 99.71% statements (pre-existing ST-01/ST-02 baseline).
- `pnpm docs:build`: compiles cleanly with the new page and components.
- Playwright screenshots of `/examples/readonly-vs-disabled` captured in both light and dark mode (view mode, edit mode, and the mixed form all visible: readonly text has no border, the disabled "Access level"/"Account suspended" controls are greyed with the Optional tag still shown, the invalid "Work email" shows its red error, and the valid "Role" select shows the success border).
- Confirmed no dev-mode `console.warn` misfires on the mixed-form demo (every readonly/disabled field there also sets `skipValidation: true`).

Maintainer verification command: `pnpm run ci && pnpm -r ci:test:coverage && pnpm docs:build`, then `pnpm docs:dev` and open `/examples/readonly-vs-disabled`.

## Verification report

### Checks run
- `pnpm run ci:test`: all green (core, starter 969 tests, docs 102 tests).
- `pnpm run ci:lint`: clean (core, starter, docs/storybook extras).
- `pnpm run ci:typecheck`: clean (core, starter, storybook).
- `pnpm docs:build`: compiles cleanly.
- `pnpm docs:test` is included in the root `ci:test` run above (docs has its own vitest project); also green standalone.
- No `packages/*/src` change outside ST-01/ST-02's own scope, so `pnpm -r ci:test:coverage` is unaffected, per the QA plan's Coverage note; not independently re-run since this story's diff touches no `packages/*/src` file.

### Acceptance criteria
| AC | Result | Evidence |
| --- | --- | --- |
| AC1 | Pass | `docs/guide/starter-template.md` "Readonly vs disabled" section covers all six named topics: distinction, cascade (with code example), whole-form view recipe, readonly+disabled precedence, password-mask rationale, dev-warning guardrail stated in terms of *effective* `skipValidation` (node, nearest ancestor, form-level), matching finding 8's decided resolution. |
| AC2 | Pass | The "Dates, times, and date-times" paragraph states the raw-string fallback is the shipped behaviour, not a bug, and notes locale-formatted display is planned for later. No aspirational claim. Matches ST-03's actual `awaiting-discussion` (parked) status. |
| AC3 | Pass | `docs/examples/readonly-vs-disabled.md` renders `FormExampleReadonlyViewMode.vue`, `FormExampleReadonlyEditMode.vue`, `FormExampleReadonlyMixedForm.vue`, each confirmed by source read to use `AdvancedForm.vue`, which wraps a real `DynamicForm` + `StarterFormTemplate` (not static markup). Mixed form's seven fields (pristine, invalid, valid, readonly mono-intended, readonly date, disabled select, disabled toggle) match the prototype's `mixed-form` anchor field-for-field; all fields mounted as one `DynamicForm` instance, not stitched sub-forms. |
| AC4 | Pass | `readonly-vs-disabled-light.png` and `-dark.png` regenerated and inspected: view/edit/mixed sections all render correctly in both modes, error/valid/disabled states visible, readonly text unstyled as a control. |
| AC5 | Pass | `packages/starter/README.md` "Readonly vs disabled" section documents the field property, form-wide setting, and the whole-form view recipe, wording consistent with the guide. |
| AC6 | Pass | `.changeset/readonly-vs-disabled-field-states.md`: one file, both packages minor, opens with the consumer-facing problem (two unrelated needs collapsed into `disabled`), sub-bullets for the core primitive, the starter readonly state/chrome, the whole-form recipe, and a dedicated, prominent sub-bullet for the `disabled`-cascade behaviour change framed as deliberate and judged, not silent. |
| AC7 | Pass | `specs/components.md` already carries the ST-01 `skipValidation` note and the ST-02 starter `readonly` row (verified by grep); this story's diff makes no edit to that file. |

### Edge cases
- ST-03 parked at ship time: confirmed via spec status and via the mixed-form demo's `startDate` field, which renders the raw stored string (`2026-03-02`), not a locale-formatted value, in both screenshots. Guide paragraph and changeset wording both match (no locale-formatting claim).

### Prototype comparison
Walked `view-mode`, `edit-mode`, `mixed-form` against `prototype.html`. Field-for-field match except one documented deviation (see below). Empty value (`Middle name` → `—`), multiline bio with preserved line breaks, checkbox Yes/No, file filename, and the no-affordance container chrome all present. Both light and dark mode verified visually; no new token, so no mode-specific regression.

### Compliance findings
- Deviation: the mixed-form demo's "Employee ID" renders as plain readonly text rather than the prototype's `is-mono` styling. Documented in Implementation notes with a sound rationale (`formatReadonlyValue` only applies `is-mono` to `password`; inventing a mono flag for one docs field would exceed this story's "compose already-shipped rendering, invent nothing" scope). Reasonable, not silent.
- Deviation: `validateOnMount`/`initialTouched` wiring in `FormExampleReadonlyMixedForm.vue` to pre-show the work-email error and the role field's valid state. Confirmed as docs-demo-only wiring, no product behaviour change.
- No undocumented public-surface change, no silent override of feature-level decisions. Navigation fix (finding 1 / PROPOSED lite review) is implemented: `docs/examples/index.md` and the `/examples/` sidebar in `docs/.vitepress/config.ts` both list the new page under "Features".
- `specs/enforcement.md` reviewed: no judgment-only row applies beyond what this table already covers (this story touches no lint-governed source beyond docs/README prose and a changeset).

### Verdict
**Pass.** Status set to `done`. This was the feature's last open story (ST-01/ST-02 shipped, ST-03 parked); FEAT-016 can move to `done` once the maintainer confirms ST-03's parked status is acceptable to leave open, or re-splits it out.

Reminder to the maintainer: link the PR in this story's frontmatter (`pr:` is currently empty).
