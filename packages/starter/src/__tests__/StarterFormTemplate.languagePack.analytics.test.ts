import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import { enStarterPack } from '@/languagePack';
import { inlineArrayMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';
import { renderCount } from './fixtures/renderCount';
import { testLanguagePack } from './fixtures/testLanguagePack';

describe('component StarterFormTemplate - live pack switch', () => {
  it('re-resolves chrome strings without a remount and without losing in-progress data', async () => {
    const settings = reactive<{ activePack?: unknown }>({ activePack: enStarterPack });
    const { wrapper, setFieldValue, values } = await mountInForm({
      metadata: inlineArrayMetadata,
      settings,
      initialValues: { tags: ['one'] },
    });

    expect(wrapper.find('[data-testid="tags-add-button"]').text()).toBe('Add another');

    setFieldValue('tags[0]', 'typed value');
    settings.activePack = testLanguagePack;
    await flushPromises();

    expect(values().tags[0]).toBe('typed value');
    expect(wrapper.find('[data-testid="tags-add-button"]').text()).toBe('Meer-ish toevoegen');
  });

  it('bumps a sibling field no more than any other settings change already does, i.e. resolvePackText adds no extra render pass of its own', async () => {
    // `DynamicForm`'s settings is a `computed` that rebuilds a fresh object on every change
    // (pre-existing, unrelated to this change), so any field reading `s.settings` at all already
    // re-renders once when any setting changes, switching the pack included. The guard here is
    // that switching the pack costs exactly that one pass, not an extra one from `resolvePackText`
    // itself, which would show up as a bigger bump than an unrelated setting causes.
    const control = reactive<{ analytics: boolean, showValidState?: boolean }>({ analytics: true });
    const controlForm = await mountInForm({
      metadata: [inlineArrayMetadata, { name: 'sibling', type: 'text' }],
      settings: control,
      initialValues: { tags: ['one'] },
    });
    const controlBefore = renderCount(controlForm.wrapper, 'sibling');
    control.showValidState = true;
    await flushPromises();
    const controlBump = renderCount(controlForm.wrapper, 'sibling') - controlBefore;

    const settings = reactive<{ analytics: boolean, activePack?: unknown }>({ analytics: true, activePack: enStarterPack });
    const { wrapper } = await mountInForm({
      metadata: [inlineArrayMetadata, { name: 'sibling', type: 'text' }],
      settings,
      initialValues: { tags: ['one'] },
    });
    const before = renderCount(wrapper, 'sibling');
    settings.activePack = testLanguagePack;
    await flushPromises();

    expect(renderCount(wrapper, 'sibling') - before).toBe(controlBump);
  });
});
