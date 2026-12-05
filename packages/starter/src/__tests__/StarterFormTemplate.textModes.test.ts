import { describe, expect, it, vi } from 'vitest';
import { dateMetadata, emailMetadata, numberMetadata, textMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

const textModeTypes = ['number', 'email', 'tel', 'url', 'date', 'time', 'datetime-local'];

describe('component StarterFormTemplate - HTML5 text-mode types', () => {
  it.each(textModeTypes)('%s: renders a native input with that type, through the default-input slot, with no extendMetadata step', async (type) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { wrapper } = await mountInForm({
      metadata: { name: 'field', type, fieldOptions: { label: 'Field' } },
    });

    const input = wrapper.find('input.sft-input');
    expect(input.exists()).toBe(true);
    expect(input.attributes('type')).toBe(type);
    expect(wrapper.findAll('input, textarea, select')).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();

    warn.mockRestore();
  });

  it('forwards autocomplete onto the text, suffix-row, password, select, and textarea inputs, absent when unset', async () => {
    const text = await mountInForm({ metadata: { ...textMetadata, autocomplete: 'off' } });
    expect(text.wrapper.find('input.sft-input').attributes('autocomplete')).toBe('off');

    const suffixed = await mountInForm({ metadata: { ...textMetadata, autocomplete: 'off', suffix: 'kg' } });
    expect(suffixed.wrapper.find('.sft-input-suffix-row input.sft-input').attributes('autocomplete')).toBe('off');

    const password = await mountInForm({
      metadata: { name: 'password', type: 'password', fieldOptions: { label: 'Password' }, autocomplete: 'new-password' },
    });
    expect(password.wrapper.find('input[type="password"]').attributes('autocomplete')).toBe('new-password');

    const select = await mountInForm({
      metadata: { name: 'country', type: 'select', fieldOptions: { label: 'Country' }, options: [{ key: 'nl', value: 'NL' }], autocomplete: 'country' },
    });
    expect(select.wrapper.find('select').attributes('autocomplete')).toBe('country');

    const textarea = await mountInForm({
      metadata: { name: 'bio', type: 'textarea', fieldOptions: { label: 'Bio' }, autocomplete: 'off' },
    });
    expect(textarea.wrapper.find('textarea').attributes('autocomplete')).toBe('off');

    const unset = await mountInForm({ metadata: textMetadata });
    expect(unset.wrapper.find('input.sft-input').attributes('autocomplete')).toBeUndefined();
  });

  it('forwards number.min/max/step onto the plain-branch input', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...numberMetadata, number: { min: 0, max: 50, step: 5 } },
    });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBe('0');
    expect(input.attributes('max')).toBe('50');
    expect(input.attributes('step')).toBe('5');
  });

  it('forwards number.min/max/step onto the suffix-row input', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...numberMetadata, number: { min: 0, max: 50, step: 5 }, suffix: 'yrs' },
    });

    const input = wrapper.find('.sft-input-suffix-row input.sft-input');
    expect(input.attributes('min')).toBe('0');
    expect(input.attributes('max')).toBe('50');
    expect(input.attributes('step')).toBe('5');
  });

  it('leaves min/max/step absent on a number field with no number group set', async () => {
    const { wrapper } = await mountInForm({ metadata: numberMetadata });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBeUndefined();
    expect(input.attributes('max')).toBeUndefined();
    expect(input.attributes('step')).toBeUndefined();
  });

  it('forwards date.min/max onto the plain-branch input', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, date: { min: '2026-01-01', max: '2026-12-31' } },
    });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBe('2026-01-01');
    expect(input.attributes('max')).toBe('2026-12-31');
  });

  it('forwards date.min/max onto the suffix-row input', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, date: { min: '2026-01-01', max: '2026-12-31' }, suffix: 'by' },
    });

    const input = wrapper.find('.sft-input-suffix-row input.sft-input');
    expect(input.attributes('min')).toBe('2026-01-01');
    expect(input.attributes('max')).toBe('2026-12-31');
  });

  it('leaves min/max absent on a date field with no date group set', async () => {
    const { wrapper } = await mountInForm({ metadata: dateMetadata });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBeUndefined();
    expect(input.attributes('max')).toBeUndefined();
    expect(wrapper.html()).not.toMatch(/\bmin="undefined"|\bmax="undefined"/);
  });

  it.each([
    ['text', textMetadata],
    ['email', emailMetadata],
  ])('%s: never renders a stray min/max/step="undefined" attribute', async (_label, metadata) => {
    const { wrapper } = await mountInForm({ metadata });

    const input = wrapper.find('input.sft-input');
    expect(input.attributes('min')).toBeUndefined();
    expect(input.attributes('max')).toBeUndefined();
    expect(input.attributes('step')).toBeUndefined();
    expect(wrapper.html()).not.toMatch(/\bmin="undefined"|\bmax="undefined"|\bstep="undefined"/);
  });
});
