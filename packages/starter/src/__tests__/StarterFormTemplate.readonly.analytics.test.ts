import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { mountInForm } from './fixtures/mountInForm';
import { renderCount } from './fixtures/renderCount';

describe('component StarterFormTemplate - readonly/disabled cascade render counts', () => {
  it('does not bump an unrelated sibling when a computedProps-driven ancestor flips readonly', async () => {
    const lock = ref(false);
    const metadata = {
      name: 'root',
      fieldOptions: { label: 'Root' },
      children: [
        {
          name: 'address',
          fieldOptions: { label: 'Address' },
          computedProps: [(field: any) => {
            field.readonly = lock.value;
          }],
          children: [
            { name: 'street', type: 'text', fieldOptions: { label: 'Street' } },
            { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
          ],
        },
        { name: 'other', type: 'text', fieldOptions: { label: 'Other' } },
      ],
    };

    const { wrapper } = await mountInForm({
      metadata,
      settings: { analytics: true },
      initialValues: { address: { street: 'Main St', city: 'Amsterdam' } },
    });

    expect(renderCount(wrapper, 'root.other')).toBe(1);

    lock.value = true;
    await flushPromises();

    expect(wrapper.find('.sft-readonly-value').exists()).toBe(true);
    expect(renderCount(wrapper, 'root.other')).toBe(1);
  });

  it('does not bump a sibling field when typing into another field under a readonly-false ancestor', async () => {
    const metadata = {
      name: 'address',
      fieldOptions: { label: 'Address' },
      children: [
        { name: 'street', type: 'text', fieldOptions: { label: 'Street' } },
        { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
      ],
    };

    const { wrapper } = await mountInForm({ metadata, settings: { analytics: true } });

    expect(renderCount(wrapper, 'address.city')).toBe(1);

    await wrapper.find('[data-testid="address.street-input"]').setValue('1 Main St');
    await flushPromises();

    expect(renderCount(wrapper, 'address.city')).toBe(1);
  });
});
