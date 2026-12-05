import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { decimalMetadata, integerMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - locale number parsing on blur', () => {
  it('parses an nl-NL-formatted decimal to the canonical string, with no validation error', async () => {
    const { wrapper, values, validate } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1.234,56');
    await input.trigger('blur');
    await flushPromises();
    await validate();

    expect(values().price).toBe('1234.56');
    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('parses an en-US-formatted decimal to the canonical string, with no validation error', async () => {
    const { wrapper, values, validate } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'en-US' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1,234.56');
    await input.trigger('blur');
    await flushPromises();
    await validate();

    expect(values().price).toBe('1234.56');
    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('parses an nl-NL-formatted integer to the canonical string, with no validation error', async () => {
    const { wrapper, values, validate } = await mountInForm({
      metadata: integerMetadata,
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1.500');
    await input.trigger('blur');
    await flushPromises();
    await validate();

    expect(values().quantity).toBe('1500');
    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('parses an en-US-formatted integer to the canonical string, with no validation error', async () => {
    const { wrapper, values, validate } = await mountInForm({
      metadata: integerMetadata,
      settings: { locale: 'en-US' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1,500');
    await input.trigger('blur');
    await flushPromises();
    await validate();

    expect(values().quantity).toBe('1500');
    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });
});

describe('component StarterFormTemplate - focus/blur with no edit round-trips unchanged', () => {
  it.each(['en-US', 'nl-NL'])('decimal field under %s', async (locale) => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '1234.56' },
      settings: { locale },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.trigger('blur');
    await flushPromises();

    expect(values().price).toBe('1234.56');
  });

  it.each(['en-US', 'nl-NL'])('integer field under %s', async (locale) => {
    const { wrapper, values } = await mountInForm({
      metadata: integerMetadata,
      initialValues: { quantity: '1500' },
      settings: { locale },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.trigger('blur');
    await flushPromises();

    expect(values().quantity).toBe('1500');
  });
});

describe('component StarterFormTemplate - non-ASCII locale group separators', () => {
  // Derived from the runtime's own ICU data rather than hardcoded, since the exact character
  // (and whether it stays the same one) is an ICU implementation detail, not a spec guarantee.
  function separatorsOf(locale: string): { group: string, decimal: string } {
    const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
    return {
      group: parts.find(part => part.type === 'group')!.value,
      decimal: parts.find(part => part.type === 'decimal')!.value,
    };
  }

  it('parses a fr-FR value using its narrow-no-break-space group separator', async () => {
    const { group, decimal } = separatorsOf('fr-FR');
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'fr-FR' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue(`1${group}234${decimal}56`);
    await input.trigger('blur');
    await flushPromises();

    expect(values().price).toBe('1234.56');
  });

  it('parses an fr-CA value using its non-breaking-space group separator, proving the parser is not hardcoded to , or .', async () => {
    const { group, decimal } = separatorsOf('fr-CA');
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'fr-CA' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue(`1${group}234${decimal}56`);
    await input.trigger('blur');
    await flushPromises();

    expect(values().price).toBe('1234.56');
  });
});

describe('component StarterFormTemplate - number parsing edge cases', () => {
  it('leaves an empty value empty through a focus/blur with no edit', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      initialValues: { price: '' },
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.trigger('blur');
    await flushPromises();

    expect(values().price).toBe('');
    expect(input.attributes('value')).toBe('');
  });

  // Documented contract: a still-incomplete locale string at blur (e.g. a trailing separator
  // with no digits after it) goes through the same separator-strip parse as any other value.
  // The result may not be a valid canonical number; that is correct, since the input itself
  // was genuinely incomplete, and the restriction rules (not this formatter) are what surface
  // that to the user.
  it('does not throw on an incomplete locale string left at blur, under nl-NL', async () => {
    const { wrapper, values } = await mountInForm({
      metadata: decimalMetadata,
      settings: { locale: 'nl-NL' },
    });

    const input = wrapper.find('input.sft-input');
    await input.trigger('focus');
    await input.setValue('1.234,');

    await expect(input.trigger('blur')).resolves.not.toThrow();
    await flushPromises();

    expect(values().price).toBe('1234.');
  });
});
