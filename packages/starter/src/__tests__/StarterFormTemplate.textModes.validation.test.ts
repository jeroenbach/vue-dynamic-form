import { describe, expect, it } from 'vitest';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - HTML5 text-mode types keep validating the lexical value', () => {
  it('fails xsd_minInclusive/xsd_maxInclusive on a number field exactly as it would for a text field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'age',
        type: 'number',
        fieldOptions: { label: 'Age' },
        restriction: { minInclusive: 0, maxInclusive: 50 },
      },
    });

    await wrapper.find('input.sft-input').setValue('99');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('fails xsd_totalDigits/xsd_fractionDigits on a number field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'price',
        type: 'number',
        fieldOptions: { label: 'Price' },
        restriction: { totalDigits: 3, fractionDigits: 1 },
      },
    });

    await wrapper.find('input.sft-input').setValue('12345.678');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('fails xsd_pattern on an email field, exactly as it would for a text field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'email',
        type: 'email',
        fieldOptions: { label: 'Email' },
        restriction: { pattern: '^[^@]+@[^@]+$' },
      },
    });

    await wrapper.find('input.sft-input').setValue('not-an-email');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('fails xsd_pattern on a url field, exactly as it would for a text field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'website',
        type: 'url',
        fieldOptions: { label: 'Website' },
        restriction: { pattern: '^https://.+' },
      },
    });

    await wrapper.find('input.sft-input').setValue('ftp://example.com');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('enforces nothing on submit from number.min/max alone, with no matching restriction', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'age',
        type: 'number',
        fieldOptions: { label: 'Age' },
        number: { min: 0, max: 50 },
      },
    });

    await wrapper.find('input.sft-input').setValue('999');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('enforces nothing on submit from date.min/max alone, with no matching restriction', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'birthday',
        type: 'date',
        fieldOptions: { label: 'Birthday' },
        date: { min: '2026-01-01', max: '2026-12-31' },
      },
    });

    await wrapper.find('input.sft-input').setValue('2099-01-01');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('fails xsd_pattern on a date field, exactly as it would for a text field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'birthday',
        type: 'date',
        fieldOptions: { label: 'Birthday' },
        restriction: { pattern: '^202[0-9]-.*' },
      },
    });

    await wrapper.find('input.sft-input').setValue('2019-05-01');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('always fails xsd_minInclusive on a date field, for any non-empty value, because the engine coerces the date string with Number()', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'birthday',
        type: 'date',
        fieldOptions: { label: 'Birthday' },
        restriction: { minInclusive: '2030-01-01' },
      },
    });

    // A date earlier than the bound would fail a real range check too, but so would any other
    // date: Number('2020-01-01') is NaN, and NaN >= NaN is always false. This is a documented
    // limitation, not a check that this value specifically violates the bound.
    await wrapper.find('input.sft-input').setValue('2020-01-01');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });

  it('keeps date.min (native bound) and xsd_minInclusive (always-fails) independent on the same field', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: {
        name: 'birthday',
        type: 'date',
        fieldOptions: { label: 'Birthday' },
        date: { min: '2026-01-01' },
        restriction: { minInclusive: '2030-01-01' },
      },
    });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBe('2026-01-01');

    await input.setValue('2026-06-01');
    await validate();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });
});
