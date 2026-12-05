import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { createConsumerWrapper } from './fixtures/createConsumerWrapper';
import { groupMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - readonly/disabled cascade', () => {
  it('a readonly ancestor locks every descendant, each showing its own readonly value', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...groupMetadata, readonly: true },
      initialValues: { address: { street: 'Main St', city: 'Amsterdam' } },
    });

    const values = wrapper.findAll('.sft-readonly-value');
    expect(values.map(v => v.text())).toEqual(['Main St', 'Amsterdam']);
    expect(wrapper.find('input.sft-input').exists()).toBe(false);
  });

  it('a disabled ancestor now disables every descendant control, not just the wrapper', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...groupMetadata, disabled: true },
      initialValues: { address: { street: 'Main St', city: 'Amsterdam' } },
    });

    const inputs = wrapper.findAll('input.sft-input');
    expect(inputs.length).toBe(2);
    for (const input of inputs)
      expect(input.attributes('disabled')).toBeDefined();
  });

  it('a descendant\'s own explicit readonly:false opts it back out of an ancestor\'s readonly:true', async () => {
    const metadata = {
      ...groupMetadata,
      readonly: true,
      children: [
        { name: 'street', type: 'text', fieldOptions: { label: 'Street' }, readonly: false },
        { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
      ],
    };
    const { wrapper } = await mountInForm({ metadata, initialValues: { address: { street: 'Main St', city: 'Amsterdam' } } });

    expect(wrapper.find('input.sft-input').exists()).toBe(true);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['Amsterdam']);
  });

  it('a descendant\'s own explicit readonly:false opts it out of the form-level readonly setting too', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...groupMetadata, children: [
        { name: 'street', type: 'text', fieldOptions: { label: 'Street' }, readonly: false },
        { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
      ] },
      settings: { readonly: true },
      initialValues: { address: { street: 'Main St', city: 'Amsterdam' } },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(true);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['Amsterdam']);
  });

  it('the form-level readonly setting applies to a field with no explicit value anywhere', async () => {
    const { wrapper } = await mountInForm({
      metadata: { name: 'text', type: 'text', fieldOptions: { label: 'Name' } },
      settings: { readonly: true },
      initialValues: { text: 'Amelia' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('Amelia');
  });
});

describe('component StarterFormTemplate - readonly/disabled cascade through computedProps and chrome overrides', () => {
  it('cascades a computedProps-driven ancestor readonly value to its descendants', async () => {
    const metadata = {
      name: 'address',
      fieldOptions: { label: 'Billing address' },
      computedProps: [(field: any) => {
        field.readonly = true;
      }],
      children: [
        { name: 'street', type: 'text', fieldOptions: { label: 'Street' } },
        { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
      ],
    };
    const { wrapper } = await mountInForm({ metadata, initialValues: { address: { street: 'Main St', city: 'Amsterdam' } } });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['Main St', 'Amsterdam']);
  });

  it('still cascades to a sibling field when a consumer overrides one field\'s own input markup', async () => {
    const metadata = {
      ...groupMetadata,
      readonly: true,
      children: [
        { name: 'street', type: 'text', fieldOptions: { label: 'Street' }, readonly: false },
        { name: 'city', type: 'text', fieldOptions: { label: 'City' } },
      ],
    };
    const { wrapper } = await mountInForm({
      metadata,
      initialValues: { address: { street: 'Main St', city: 'Amsterdam' } },
      template: createConsumerWrapper({
        overrides: {
          'text-input': (scope: any) => h('input', { 'data-testid': 'custom-street-input', 'value': scope.fieldContext.value.value }),
        },
      }),
    });

    // The field that opted itself back out of the ancestor's readonly:true renders editable,
    // through the consumer's own overridden input markup, while its untouched sibling still
    // resolves the ancestor's readonly:true through the cascade exactly as it would with no
    // override present anywhere in the form.
    expect(wrapper.find('[data-testid="custom-street-input"]').exists()).toBe(true);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['Amsterdam']);
  });
});
