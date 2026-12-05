import { flushPromises, mount } from '@vue/test-utils';
import { configure } from 'vee-validate';
import { afterEach, describe, expect, it } from 'vitest';
import TestForm from '@/examples/TestForm.vue';
import { arrayCombinedValidationCount, setupState as arraySetupState } from './DynamicFormItemArray.test-helpers';

describe('component DynamicFormItemArray', () => {
  describe('xsd_minOccurs restriction', () => {
    afterEach(() => {
      configure({ generateMessage: undefined as any });
    });

    it.each`
      label      | minOccurs | maxOccurs | filledCount | message                                         | expected
      ${'Items'} | ${1}      | ${3}      | ${0}        | ${'At least {0} item(s) required for {field}'} | ${'At least 1 item(s) required for Items'}
      ${'Items'} | ${2}      | ${4}      | ${1}        | ${'At least {0} item(s) required for {field}'} | ${'At least 2 item(s) required for Items'}
    `('shows custom settings message with positional {0} for minOccurs=$minOccurs with $filledCount filled', async ({ label, minOccurs, maxOccurs, filledCount, message, expected }: any) => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label },
            minOccurs,
            maxOccurs,
          }] as any,
          settings: {
            messages: { minOccurs: message },
          },
        },
      });

      await flushPromises(); // allow watchEffect to auto-add items

      const inputs = wrapper.findAll('input');
      for (let i = 0; i < filledCount; i++) {
        await inputs[i].setValue('value');
      }

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain(expected);
    });

    it('shows custom settings message with named {min} placeholder', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
          }] as any,
          settings: {
            messages: { minOccurs: '{field} requires at least {min} items' },
          },
        },
      });

      await flushPromises();
      await wrapper.findAll('input')[0].setValue('value'); // fill only 1 of 2

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('Items requires at least 2 items');
    });

    it('shows configure.generateMessage when no settings message is provided', async () => {
      configure({
        generateMessage: ctx =>
          `${ctx.field}: needs at least ${(ctx.rule?.params as unknown[])?.[0]} items`,
      });

      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
          }] as any,
          settings: { messages: {} },
        },
      });

      await flushPromises();
      await wrapper.findAll('input')[0].setValue('value'); // fill only 1 of 2

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('Items: needs at least 2 items');
    });

    it('does not show an error when enough items are filled', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });

      await flushPromises();
      for (const input of wrapper.findAll('input')) {
        await input.setValue('value');
      }

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('does not show an error when minOccurs=0 and no items are filled', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 3,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });

      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('error disappears when the missing item is filled and reappears when cleared again', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });

      await flushPromises();
      const inputs = wrapper.findAll('input');
      await inputs[0].setValue('value'); // fill only 1 of 2

      // Submit to trigger validation
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 2 items required');

      // Fill the second input — error should disappear
      await inputs[1].setValue('value');
      await flushPromises();
      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);

      // Clear the second input — error should reappear
      await inputs[1].setValue('');
      await flushPromises();
      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 2 items required');
    });
  });

  describe('xsd_maxOccurs restriction', () => {
    afterEach(() => {
      configure({ generateMessage: undefined as any });
    });

    it.each`
      label      | maxOccurs | items                     | message                                       | expected
      ${'Items'} | ${2}      | ${['a', 'b', 'c']}        | ${'At most {0} item(s) allowed for {field}'} | ${'At most 2 item(s) allowed for Items'}
      ${'Items'} | ${3}      | ${['a', 'b', 'c', 'd']}   | ${'At most {0} item(s) allowed for {field}'} | ${'At most 3 item(s) allowed for Items'}
    `('shows custom settings message with positional {0} for maxOccurs=$maxOccurs with over-limit raw items', async ({ label, maxOccurs, items, message, expected }: any) => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label },
            minOccurs: 0,
            maxOccurs,
          }] as any,
          initialValues: { items },
          settings: {
            messages: { maxOccurs: message },
          },
        },
      });

      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain(expected);
    });

    it('shows custom settings message with named {max} placeholder', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', 'b', 'c'] },
          settings: {
            messages: { maxOccurs: '{field} allows at most {max} items' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('Items allows at most 2 items');
    });

    it('shows configure.generateMessage when no settings message is provided', async () => {
      configure({
        generateMessage: ctx =>
          `${ctx.field}: too many, max is ${(ctx.rule?.params as unknown[])?.[0]}`,
      });

      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', 'b', 'c'] },
          settings: { messages: {} },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('Items: too many, max is 2');
    });

    it('does not show an error when raw item count is exactly at the max', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', 'b'] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('does not show an error when raw item count is below the max', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a'] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('counts raw items, not filled values: 2 raw items with one empty placeholder passes at max=2', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', null] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('counts raw items, not filled values: a 3rd empty placeholder still fails at max=2', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', null, null] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At most 2 items allowed');
    });

    it('counts raw items, not filled values: a 3rd filled item also fails at max=2', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', null, 'b'] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At most 2 items allowed');
    });

    it('fails for a non-required array (minOccurs=0) loaded over its max', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', 'b', 'c'] },
          settings: {
            messages: { maxOccurs: 'At most {0} items allowed' },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);
    });

    it('never raises for a disabled array (maxOccurs=0 propagated from a parent group), regardless of raw item count', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'group',
            maxOccurs: 0,
            children: [{
              name: 'items',
              fieldOptions: { label: 'Items' },
              maxOccurs: 2,
            }],
          }] as any,
          initialValues: { group: { items: ['a', 'b', 'c'] } },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="group.items-error-message"]').exists()).toBe(false);
      expect(arraySetupState(wrapper, 'group.items')?.combinedValidation).toHaveLength(0);
    });

    describe('timing mirrors xsd_minOccurs', () => {
      // Empty placeholders (not real values) keep firstValueSet false at mount, the same gate
      // xsd_minOccurs already relies on; a raw item that already holds a real value flips it
      // immediately (see guardAndNotifyItemUpdate), which is why these fixtures load null items.
      it('does not show an error on mount, before any interaction or submit', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'items',
              fieldOptions: { label: 'Items' },
              minOccurs: 0,
              maxOccurs: 2,
            }] as any,
            initialValues: { items: [null, null, null] },
          },
        });

        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });

      it('shows an error once the form is submitted', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'items',
              fieldOptions: { label: 'Items' },
              minOccurs: 0,
              maxOccurs: 2,
            }] as any,
            initialValues: { items: [null, null, null] },
          },
        });

        await flushPromises();
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);
      });

      it('shows an error on first interaction, without a submit, when validateOnValueUpdate is on (default)', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'items',
              fieldOptions: { label: 'Items' },
              minOccurs: 0,
              maxOccurs: 2,
            }] as any,
            initialValues: { items: [null, null, null] },
          },
        });

        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);

        await wrapper.find('input[id="items[0]"]').setValue('changed');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);
      });
    });

    it('shows xsd_minOccurs first when it co-occurs with a failing xsd_maxOccurs (min pushed before max)', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 1,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: [null, null, null] },
          settings: {
            messages: {
              minOccurs: 'At least {min} required',
              maxOccurs: 'At most {max} allowed',
            },
          },
        },
      });

      await flushPromises();
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      const errorText = wrapper.find('[data-testid="items-error-message"]').text();
      expect(errorText).toContain('At least 1 required');
      expect(errorText).not.toContain('At most 2 allowed');

      // vee-validate bails on the first failing rule by default, so only the min rule's message
      // ever reaches `errors`; this is what makes push order (min before max) load-bearing here.
      const { fieldContext } = arraySetupState(wrapper, 'items') ?? {};
      expect(fieldContext.errors.value).toHaveLength(1);
      expect(fieldContext.errors.value[0]).toContain('At least 1 required');
    });
  });

  describe('validation trigger settings', () => {
    function mountArray(overrides = {}) {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required for {field}' },
            ...overrides,
          },
        },
      });
    }

    describe('validateOnBlur', () => {
      it('validates on blur when validateOnBlur is true', async () => {
        const wrapper = mountArray({ validateOnBlur: true, validateOnValueUpdate: false });
        await flushPromises(); // allow watchEffect to auto-add items

        const inputs = wrapper.findAll('input');
        await inputs[0].setValue('value'); // fill only 1 of 2 required

        await inputs[0].trigger('blur');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);
      });

      it('does not validate on blur when validateOnBlur is not set', async () => {
        const wrapper = mountArray({ validateOnValueUpdate: false });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        await inputs[0].setValue('value'); // fill only 1 of 2 required

        await inputs[0].trigger('blur');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });
    });

    describe('validateOnValueUpdate', () => {
      it('validates immediately on value change without submit (default: true)', async () => {
        const wrapper = mountArray(); // no explicit validateOnValueUpdate — should default to true
        await flushPromises();

        const inputs = wrapper.findAll('input');
        // Filling only 1 of 2 required should show an error immediately — no submit needed
        await inputs[0].setValue('value');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

        // Filling the 2nd should immediately clear the error
        await inputs[1].setValue('value');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });

      it('does not validate on value change when validateOnValueUpdate is false', async () => {
        const wrapper = mountArray({ validateOnValueUpdate: false, validateWhenInError: false });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        await inputs[0].setValue('value'); // fill only 1 of 2
        await flushPromises();
        // No error yet — no submit happened and validateOnValueUpdate is false
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

        // Filling the 2nd input should NOT clear the error — re-validation on change is disabled
        await inputs[1].setValue('value');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

        // Only a new submit should reflect the corrected count
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });
    });

    describe('validateWhenInError', () => {
      it('does not validate on value change when there is no error yet', async () => {
        const wrapper = mountArray({ validateOnValueUpdate: false, validateWhenInError: true });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        // Filling only 1 of 2 — no prior error exists yet
        await inputs[0].setValue('value');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });

      it('re-validates on value change once an error exists, and clears when fixed', async () => {
        const wrapper = mountArray({ validateWhenInError: true });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        // Trigger the first error via submit
        await inputs[0].setValue('value');
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

        // Now that an error exists, filling the 2nd input should re-validate and clear the error
        await inputs[1].setValue('value');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });
    });

    describe('validateOnValueUpdateAfterSubmit', () => {
      it('does not validate on value change before the first submit', async () => {
        const wrapper = mountArray({ validateOnValueUpdateAfterSubmit: true });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        // Fill only 1 of 2 — no submit yet
        await inputs[0].setValue('value');
        await flushPromises();

        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });

      it('validates on value change after the first submit', async () => {
        const wrapper = mountArray({ validateOnValueUpdateAfterSubmit: true });
        await flushPromises();

        const inputs = wrapper.findAll('input');
        await inputs[0].setValue('value');
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

        // After the first submit, filling the 2nd input should re-validate and clear the error
        await inputs[1].setValue('value');
        await flushPromises();
        expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      });
    });
  });

  describe('autoAddMinOccurs', () => {
    it('shows a minOccurs error on submit when autoAddMinOccurs is false and no items are added', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 1,
            maxOccurs: 3,
            autoAddMinOccurs: false,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 1 items required');
    });

    it('clears the minOccurs error once the user manually adds and fills an item', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 1,
            maxOccurs: 3,
            autoAddMinOccurs: false,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });
      await flushPromises();

      // Trigger a validation error first
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

      // Manually add an item and fill it
      await wrapper.find('[data-testid="items-add-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('input[id="items[0]"]').setValue('hello');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('still enforces minOccurs=2 when autoAddMinOccurs is false and only 1 item is filled', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 4,
            autoAddMinOccurs: false,
          }] as any,
          settings: {
            messages: { minOccurs: 'At least {0} items required' },
          },
        },
      });
      await flushPromises();

      // Add one item and fill it
      await wrapper.find('[data-testid="items-add-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('input[id="items[0]"]').setValue('first');
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 2 items required');
    });
  });

  describe('malformed metadata and default messages', () => {
    it('minOccurs > maxOccurs stays silently tolerated: xsd_maxOccurs is not pushed, so auto-added items cannot brick the form', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 3,
            maxOccurs: 2,
          }] as any,
          settings: {
            messages: { minOccurs: 'min rule fired', maxOccurs: 'max rule fired' },
          },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('min rule fired');
      expect(wrapper.find('[data-testid="items-error-message"]').text()).not.toContain('max rule fired');

      const inputs = wrapper.findAll('input');
      for (const input of inputs) {
        await input.setValue('value');
      }
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('xsd_maxOccurs still renders a non-empty message with no settings message and no generateMessage configured', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 0,
            maxOccurs: 2,
          }] as any,
          initialValues: { items: ['a', 'b', 'c'] },
          settings: { messages: {} },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      const message = wrapper.find('[data-testid="items-error-message"]');
      expect(message.exists()).toBe(true);
      expect(message.text().trim()).not.toBe('');
    });
  });

  describe('resetForm', () => {
    const metadata = [{
      name: 'items',
      fieldOptions: { label: 'Items' },
      minOccurs: 1,
      maxOccurs: 3,
    }] as any;

    it('does not show validation errors after resetForm', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata,
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises(); // allow watchEffect to auto-add items

      await wrapper.find('input').setValue('value');
      await flushPromises();

      await wrapper.find('[data-testid="reset"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="errors"]').exists()).toBe(false);
    });

    it('still validates value changes after a reset', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata,
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises();

      await wrapper.find('input').setValue('value');
      await flushPromises();
      await wrapper.find('[data-testid="reset"]').trigger('click');
      await flushPromises();

      // Entering and clearing a value again must re-trigger the minOccurs error.
      await wrapper.find('input').setValue('value');
      await wrapper.find('input').setValue('');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 1 items required');
    });

    it('restores non-empty initial values without showing validation errors', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 3,
          }] as any,
          initialValues: { items: ['first', 'second'] },
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises();

      // Clearing one item drops below minOccurs and triggers the error
      await wrapper.findAll('input')[1].setValue('');
      await flushPromises();
      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);

      await wrapper.find('[data-testid="reset"]').trigger('click');
      await flushPromises();

      const inputs = wrapper.findAll('input');
      expect((inputs[0].element as HTMLInputElement).value).toBe('first');
      expect((inputs[1].element as HTMLInputElement).value).toBe('second');
      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="errors"]').exists()).toBe(false);
    });

    it('does not show validation errors when a reset populates a pristine array', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 3,
          }] as any,
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises(); // allow watchEffect to auto-add items

      // The reset sets the array's first real value, which would otherwise enable
      // validation mid-reset and show the minOccurs error for the single item.
      (wrapper.vm as any).$.setupState.resetForm({ values: { items: ['only one'] } });
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="errors"]').exists()).toBe(false);
    });

    it('keeps errors passed explicitly to resetForm', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata,
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises();

      await wrapper.find('input').setValue('value');
      await flushPromises();

      (wrapper.vm as any).$.setupState.resetForm({ errors: { items: 'Explicit error' } });
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('Explicit error');
    });
  });

  describe('setFieldValue', () => {
    // minOccurs 2 makes a single-item write invalid, so any validation run on the
    // write is directly observable as an error message.
    const metadata = [{
      name: 'items',
      fieldOptions: { label: 'Items' },
      minOccurs: 2,
      maxOccurs: 3,
    }] as any;
    const settings = { messages: { minOccurs: 'At least {min} items required' } };

    it('validates the written value by default', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: { metadata, settings },
      });
      await flushPromises(); // allow watchEffect to auto-add items

      (wrapper.vm as any).$.setupState.setFieldValue('items', ['only one']);
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 2 items required');
    });

    it('does not validate when called with shouldValidate: false', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: { metadata, settings },
      });
      await flushPromises();

      (wrapper.vm as any).$.setupState.setFieldValue('items', ['only one'], false);
      await flushPromises();

      expect((wrapper.find('input').element as HTMLInputElement).value).toBe('only one');
      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="errors"]').exists()).toBe(false);
    });

    it('still validates user input after a write with shouldValidate: false', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: { metadata, settings },
      });
      await flushPromises();

      (wrapper.vm as any).$.setupState.setFieldValue('items', ['only one'], false);
      await flushPromises();

      // Editing an item re-enables normal validation timing.
      await wrapper.find('input').setValue('changed');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').text()).toContain('At least 2 items required');
    });
  });

  describe('skipValidation', () => {
    it('suppresses xsd_minOccurs and xsd_maxOccurs when the array\'s own skipValidation resolves true', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 2,
            maxOccurs: 2,
            skipValidation: true,
          }] as any,
        },
      });
      await flushPromises();

      expect(arrayCombinedValidationCount(wrapper, 'items')).toBe(0);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(false);
    });

    it('keeps the occurrence rules when skipValidation is never set', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 1,
            maxOccurs: 3,
          }] as any,
          settings: { messages: { minOccurs: 'At least {min} items required' } },
        },
      });
      await flushPromises();

      await wrapper.find('input[id="items[0]"]').setValue('');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items-error-message"]').exists()).toBe(true);
    });

    it('suppresses xsd_minOccurs and xsd_maxOccurs when an ancestor group\'s explicit skipValidation cascades down, with no explicit value on the array itself', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'outer',
            type: 'heading',
            skipValidation: true,
            children: [{
              name: 'items',
              fieldOptions: { label: 'Items' },
              minOccurs: 2,
              maxOccurs: 2,
            }],
          }] as any,
        },
      });
      await flushPromises();

      expect(arrayCombinedValidationCount(wrapper, 'outer.items')).toBe(0);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer.items-error-message"]').exists()).toBe(false);
    });

    it('cascades to its own items when the array node itself is the ancestor doing the locking', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'items',
            fieldOptions: { label: 'Items' },
            minOccurs: 1,
            maxOccurs: 3,
            restriction: { minLength: 10 },
            skipValidation: true,
          }] as any,
        },
      });
      await flushPromises();

      await wrapper.find('input[id="items[0]"]').setValue('short');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="items[0]-error-message"]').exists()).toBe(false);
    });
  });
});
