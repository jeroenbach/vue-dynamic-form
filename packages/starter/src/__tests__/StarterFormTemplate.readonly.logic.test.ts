import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import { formatLocaleDate } from '@/dateDisplay';
import {
  checkboxMetadata,
  dateMetadata,
  datetimeLocalMetadata,
  decimalMetadata,
  emailMetadata,
  fileMetadata,
  numberMetadata,
  passwordMetadata,
  radioMetadata,
  selectMetadata,
  telMetadata,
  textareaMetadata,
  textMetadata,
  timeMetadata,
  urlMetadata,
} from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - readonly state, backwards compatibility', () => {
  it('renders exactly as today when neither readonly nor disabled is set', async () => {
    const { wrapper } = await mountInForm({ metadata: textMetadata });

    expect(wrapper.find('input.sft-input').exists()).toBe(true);
    expect(wrapper.find('.sft-readonly-value').exists()).toBe(false);
  });
});

describe('component StarterFormTemplate - readonly per-type rendering', () => {
  it('text: shows the raw stored string as plain text, not an editable input', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, readonly: true },
      initialValues: { text: 'Amelia Hartman' },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('Amelia Hartman');
  });

  it('number: shows the raw stored string', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...numberMetadata, readonly: true },
      initialValues: { age: '42' },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('42');
  });

  it('email: shows the raw stored string', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...emailMetadata, readonly: true },
      initialValues: { email: 'amelia@example.com' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('amelia@example.com');
  });

  it('tel: shows the raw stored string', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...telMetadata, readonly: true },
      initialValues: { phone: '+44 20 7946 0318' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('+44 20 7946 0318');
  });

  it('url: shows the raw stored string', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...urlMetadata, readonly: true },
      initialValues: { website: 'https://example.com' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('https://example.com');
  });

  it('textarea: shows the text with line breaks preserved, in the multiline treatment', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textareaMetadata, readonly: true },
      initialValues: { bio: 'Line one\nLine two' },
    });

    expect(wrapper.find('textarea.sft-textarea').exists()).toBe(false);
    const value = wrapper.find('.sft-readonly-value');
    expect(value.classes()).toContain('is-multiline');
    expect(value.element.textContent).toBe('Line one\nLine two');
  });

  it('select: shows the matched option label, not the stored key', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...selectMetadata, readonly: true },
      initialValues: { select: 'software' },
    });

    expect(wrapper.find('select').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('Software');
  });

  it('radio: shows the matched option label, not the stored key', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...radioMetadata, readonly: true },
      initialValues: { contactMethod: 'email' },
    });

    expect(wrapper.find('input[type="radio"]').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('Email');
  });

  it('checkbox: shows a Yes/No label, not the switch', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...checkboxMetadata, readonly: true },
      initialValues: { subscribe: true },
    });

    expect(wrapper.find('.sft-switch').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('Yes');
  });

  it('checkbox: shows "No" for a stored false value', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...checkboxMetadata, readonly: true },
      initialValues: { subscribe: false },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('No');
  });

  it('file: shows the filename', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...fileMetadata, readonly: true },
      initialValues: { resume: new File(['content'], 'amelia-hartman-contract.pdf') },
    });

    expect(wrapper.find('.sft-file-native').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('amelia-hartman-contract.pdf');
  });

  it('decimal: shows the value locale-grouped under the active pack\'s locale', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...decimalMetadata, readonly: true },
      initialValues: { price: '1234.56' },
      settings: { activePack: { locale: 'nl-NL' } },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('1.234,56');
  });

  it('decimal: falls back to the raw stored string when the value is not a canonical number', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...decimalMetadata, readonly: true },
      initialValues: { price: 'not-a-number' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('not-a-number');
  });

  it('date: shows the value locale-formatted under the active pack, under en-US by default', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, readonly: true },
      initialValues: { birthday: '2026-03-02' },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('2026-03-02', 'en-US'));
  });

  it('date: formats under the active pack\'s own locale', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, readonly: true },
      initialValues: { birthday: '2026-03-02' },
      settings: { activePack: { locale: 'nl-NL' } },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('2026-03-02', 'nl-NL'));
  });

  it('date: falls back to the raw stored string when the value does not parse', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, readonly: true },
      initialValues: { birthday: 'not-a-date' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe('not-a-date');
  });

  it('time: shows the stored wall-clock time locale-formatted, never shifted', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...timeMetadata, readonly: true },
      initialValues: { startTime: '00:15' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('00:15', 'en-US'));
  });

  it('datetime-local: shows the stored wall-clock date and time locale-formatted, never shifted', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...datetimeLocalMetadata, readonly: true },
      initialValues: { startAt: '2026-03-02T00:15' },
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('2026-03-02T00:15', 'en-US'));
  });

  it('password: shows a fixed-length mono mask, not the real value', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...passwordMetadata, readonly: true },
      initialValues: { password: 'super-secret' },
    });

    expect(wrapper.find('input.sft-input').exists()).toBe(false);
    expect(wrapper.find('.sft-strength-bar').exists()).toBe(false);
    const value = wrapper.find('.sft-readonly-value');
    expect(value.classes()).toContain('is-mono');
    expect(value.text()).not.toContain('super-secret');
  });

  it.each([
    ['text', textMetadata],
    ['select', selectMetadata],
    ['file', fileMetadata],
    ['decimal', decimalMetadata],
  ])('%s: shows the empty placeholder for an unset value', async (_type, metadata) => {
    const { wrapper } = await mountInForm({ metadata: { ...metadata, readonly: true } });

    const value = wrapper.find('.sft-readonly-value');
    expect(value.classes()).toContain('is-empty');
    expect(value.text()).toBe('—');
  });
});

describe('component StarterFormTemplate - readonly chrome', () => {
  it('hides the required/optional indicator and shows the description', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, readonly: true, minOccurs: 1, description: 'Help text' },
    });

    expect(wrapper.find('.sft-tag-required').exists()).toBe(false);
    expect(wrapper.find('.sft-tag-optional').exists()).toBe(false);
    expect(wrapper.find('.sft-field-desc').text()).toBe('Help text');
  });

  it('renders no empty helper paragraph when no description is set', async () => {
    const { wrapper } = await mountInForm({ metadata: { ...textMetadata, readonly: true } });

    expect(wrapper.find('.sft-field-desc').exists()).toBe(false);
  });

  it('hides placeholder and suffix, which are editing-only hints', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...numberMetadata, readonly: true, number: { ...numberMetadata, suffix: undefined }, suffix: 'min' },
      initialValues: { age: '5' },
    });

    expect(wrapper.find('.sft-input-suffix').exists()).toBe(false);
    expect(wrapper.find('.sft-readonly-value').text()).toBe('5');
  });
});

describe('component StarterFormTemplate - readonly wins over disabled', () => {
  it('renders the readonly branch, not the dimmed disabled one, when both are set', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, readonly: true, disabled: true },
      initialValues: { text: 'Amelia Hartman' },
    });

    expect(wrapper.find('.sft-field').classes()).not.toContain('is-disabled');
    expect(wrapper.find('.sft-readonly-value').text()).toBe('Amelia Hartman');
  });

  it('keeps skipValidation governing validity independently of the readonly/disabled visual choice', async () => {
    const { validate } = await mountInForm({
      metadata: { ...textMetadata, readonly: true, disabled: true, minOccurs: 1, skipValidation: false },
    });

    const result = await validate();
    expect((result as { valid: boolean }).valid).toBe(false);
  });
});

describe('component StarterFormTemplate - error still renders through readonly/disabled chrome', () => {
  it('readonly field still shows its validation error', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: { ...textMetadata, readonly: true, minOccurs: 1, skipValidation: false },
    });

    await validate();
    await flushPromises();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
    expect(wrapper.find('.sft-readonly-value').exists()).toBe(true);
  });

  it('disabled field still shows its validation error', async () => {
    const { wrapper, validate } = await mountInForm({
      metadata: { ...textMetadata, disabled: true, minOccurs: 1 },
    });

    await validate();
    await flushPromises();

    expect(wrapper.find('.sft-error').exists()).toBe(true);
  });
});

describe('component StarterFormTemplate - readonly date text updates live when the active pack/locale changes', () => {
  it('re-formats the readonly date without remounting the field when the pack switches', async () => {
    const settings = reactive<{ activePack?: unknown }>({ activePack: { locale: 'en-US' } });
    const { wrapper } = await mountInForm({
      metadata: { ...dateMetadata, readonly: true },
      initialValues: { birthday: '2026-03-02' },
      settings,
    });

    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('2026-03-02', 'en-US'));

    settings.activePack = { locale: 'nl-NL' };
    await flushPromises();

    expect(wrapper.find('.sft-readonly-value').text()).toBe(formatLocaleDate('2026-03-02', 'nl-NL'));
  });
});
