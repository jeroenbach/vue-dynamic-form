import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { decimalMetadata, integerMetadata, textMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';
import { testLanguagePackLookup } from './fixtures/testLanguagePack';

describe('component StarterFormTemplate - locale number display, blurred/initial', () => {
  it('groups and uses the locale decimal separator for en-US', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'en-US' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1,234.56');
  });

  it('groups and uses the locale decimal separator for nl-NL', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.234,56');
  });

  it('defaults to en-US when no locale/pack is set', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1,234.56');
  });

  it('keeps every stored fraction digit instead of Intl\'s default 3-digit rounding', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...decimalMetadata, restriction: { fractionDigits: 5 } },
      initialValues: { price: '1.23456' },
      settings: { locale: 'en-US' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.23456');
  });

  it('keeps a stored trailing zero instead of Intl trimming it', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.50' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.234,50');
  });

  it('shows the same canonical value with the locales\' swapped grouping/decimal conventions', async () => {
    const enForm = await mountInForm({
      metadata: integerMetadata,
      initialValues: { quantity: '1500' },
      settings: { locale: 'en-US' },
    });
    const nlForm = await mountInForm({
      metadata: integerMetadata,
      initialValues: { quantity: '1500' },
      settings: { locale: 'nl-NL' },
    });

    expect(enForm.wrapper.find('input.sft-input').attributes('value')).toBe('1,500');
    expect(nlForm.wrapper.find('input.sft-input').attributes('value')).toBe('1.500');
    expect(enForm.values().quantity).toBe(nlForm.values().quantity);
  });

  it('does not format a plain text field', async () => {
    const { wrapper } = await mountInForm({
      metadata: textMetadata,
      initialValues: { text: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1234.56');
  });

  it('does not format a text field even with a digit restriction (IDs, account numbers): only the decimal type formats', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, restriction: { totalDigits: 10 } },
      initialValues: { text: '1234567890' },
      settings: { locale: 'en-US' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1234567890');
  });

  it('formats a decimal field with no restriction at all: the type alone opts in', async () => {
    const { wrapper } = await mountInForm({
      metadata: { name: 'price', type: 'decimal', fieldOptions: { label: 'Price' } },
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.234,56');
  });

  it('leaves an empty stored value as an empty string, never NaN', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('');
  });

  it('shows the formatted value on a disabled field, which can never reach the focused state', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...decimalMetadata, disabled: true },
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.234,56');
  });
});

describe('component StarterFormTemplate - locale number display, focused', () => {
  it('switches to the plain, ungrouped, locale-decimal form for en-US', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'en-US' },
    });

    await wrapper.find('input.sft-input').trigger('focus');

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1234.56');
  });

  it('switches to the plain, ungrouped, locale-decimal form for nl-NL', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    await wrapper.find('input.sft-input').trigger('focus');

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1234,56');
  });

  it('does not format a plain text field while focused either', async () => {
    const { wrapper } = await mountInForm({
      metadata: textMetadata,
      initialValues: { text: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    await wrapper.find('input.sft-input').trigger('focus');

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1234.56');
  });
});

describe('component StarterFormTemplate - number field keystroke write timing', () => {
  it('writes the canonical value to the model on every keystroke, same timing as a plain text field', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1234,5');

    expect(values().price).toBe('1234.5');
  });

  it('never writes to the model just by focusing, with no edit', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: { ...decimalMetadata, restriction: { totalDigits: 6 } },
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await flushPromises();

    expect(values().price).toBe('1234.56');
  });

  it('stays valid immediately after focus with no edit, for a totalDigits boundary value under nl-NL', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: { ...decimalMetadata, restriction: { totalDigits: 6 } },
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await flushPromises();
    await validate();
    await flushPromises();

    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('keeps live validation working mid-edit, before blur', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: { ...decimalMetadata, minOccurs: 1 },
      settings: { locale: 'en-US', validateOnValueUpdate: true },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('');
    await validate();
    await flushPromises();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });
});

describe('component StarterFormTemplate - number field coexists with existing states', () => {
  it('still applies is-valid once touched and valid, with the formatted display', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'en-US', showValidState: true },
    });

    await wrapper.find('input.sft-input').trigger('blur');
    await flushPromises();

    const input = wrapper.find('input.sft-input');
    expect(input.classes()).toContain('is-valid');
    expect(input.attributes('value')).toBe('1,234.56');
  });
});

describe('component StarterFormTemplate - number locale default chain', () => {
  it('formats from the active pack\'s own locale when no locale setting is given', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { activePack: { locale: 'nl-NL' } },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1.234,56');
  });

  it('lets an explicit locale setting win over the active pack\'s own locale', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { activePack: { locale: 'nl-NL' }, locale: 'en-US' },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1,234.56');
  });

  it('falls back to en-US for a lookup-function pack, which carries no locale of its own', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { activePack: testLanguagePackLookup() },
    });

    expect(wrapper.find('input.sft-input').attributes('value')).toBe('1,234.56');
  });
});

describe('component StarterFormTemplate - number formatting with a unit suffix', () => {
  it('formats the value inside the suffix row, blurred and focused, the same way as without a suffix', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...decimalMetadata, suffix: 'EUR' },
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    const row = wrapper.find('.sft-input-suffix-row');
    expect(row.exists()).toBe(true);
    expect(row.find('.sft-input-suffix').text()).toBe('EUR');

    const input = row.find('input');
    expect(input.attributes('value')).toBe('1.234,56');

    await input.trigger('focus');
    expect(row.find('input').attributes('value')).toBe('1234,56');
  });
});

describe('component StarterFormTemplate - a number-typed initial value instead of a canonical string', () => {
  it('treats a JS number seeded as the initial value the same as its canonical string, blurred, focused, and edited', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: 1234.56 as any },
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('value')).toBe('1.234,56');

    await input.trigger('focus');
    expect(input.attributes('value')).toBe('1234,56');

    // Guards against the old bug where a numeric initial value skipped canonicalization and the
    // first keystroke's '.' was read as a group separator, silently writing '1234565' instead.
    await input.setValue('1234,565');
    expect(values().price).toBe('1234.565');
  });
});

describe('component StarterFormTemplate - stale focused display healed by an outside model change', () => {
  it('shows the formatted new value, not the stale focused string, when the model changes without a blur', async () => {
    const { wrapper, setFieldValue } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    expect(input.attributes('value')).toBe('1234,56');

    setFieldValue('price', '9999.99');
    await flushPromises();

    expect(input.attributes('value')).toBe('9.999,99');
  });
});

describe('component StarterFormTemplate - numeric mobile keyboard', () => {
  it('sets inputmode="decimal" on a decimal field', async () => {
    const { wrapper } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale: 'en-US' },
    });

    expect(wrapper.find('input.sft-input').attributes('inputmode')).toBe('decimal');
  });

  it('sets no inputmode on a plain text field, keeping its native keyboard', async () => {
    const { wrapper } = await mountInForm({
      metadata: textMetadata,
      initialValues: { text: 'abc' },
    });

    expect(wrapper.find('input.sft-input').attributes('inputmode')).toBeUndefined();
  });
});

describe('component StarterFormTemplate - input outside a focus session', () => {
  it('passes the value through unparsed, like a plain text field (e.g. browser autofill)', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '' },
      settings: { locale: 'nl-NL' },
    });

    // No focus first: '.' must stay a decimal point, not be stripped as an nl-NL group separator.
    await wrapper.find('input.sft-input').setValue('1234.56');
    expect(values().price).toBe('1234.56');
  });
});
