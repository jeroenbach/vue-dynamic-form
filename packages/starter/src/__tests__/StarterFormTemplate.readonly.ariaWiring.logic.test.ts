import { describe, expect, it } from 'vitest';
import { checkboxMetadata, textMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - readonly label/value aria association', () => {
  it('renders the label as a plain span, not a label[for], and points the value at it via aria-labelledby', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, readonly: true },
      initialValues: { text: 'Amelia Hartman' },
    });

    const label = wrapper.find(`#${textMetadata.name}-label`);
    expect(label.exists()).toBe(true);
    expect(label.element.tagName).toBe('SPAN');
    expect(wrapper.find('label').exists()).toBe(false);

    const value = wrapper.find('.sft-readonly-value');
    expect(value.attributes('aria-labelledby')).toBe(`${textMetadata.name}-label`);
  });

  it('keeps the error reachable: the label stays associated and the error keeps its own id', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: { ...textMetadata, readonly: true, minOccurs: 1, skipValidation: false },
    });

    await validate();

    const value = wrapper.find('.sft-readonly-value');
    expect(value.attributes('aria-labelledby')).toBe(`${textMetadata.name}-label`);
    expect(wrapper.find('.sft-error').attributes('id')).toBe(`${textMetadata.name}-error`);
  });

  it('associates the readonly checkbox value with its plain-span label too', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...checkboxMetadata, readonly: true },
      initialValues: { subscribe: true },
    });

    const label = wrapper.find(`#${checkboxMetadata.name}-label`);
    expect(label.exists()).toBe(true);
    expect(wrapper.find('label').exists()).toBe(false);

    const value = wrapper.find('.sft-readonly-value');
    expect(value.attributes('aria-labelledby')).toBe(`${checkboxMetadata.name}-label`);
  });
});
