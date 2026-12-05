import type { ValidationMessage } from '@bach.software/vue-dynamic-form';
import { describe, expect, it } from 'vitest';
import { starterMessages } from '@/languagePack';
import { section as choiceSection } from './choice.test-helpers';
import { section as arraySection } from './fixtures/arrayHelpers';
import { explicitChoiceArrayMetadata } from './fixtures/choiceMetadata';
import { headingArrayMetadata, textMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

/**
 * Substitutes a dictionary entry the same way the engine's own `resolveMessage` does, without
 * importing it (it isn't exported from the core package's public surface). Branches on
 * `typeof` rather than assuming a string, since a `ValidationMessage` may also be a function.
 */
function substitute(entry: ValidationMessage, params: Record<string, unknown>): string {
  if (typeof entry === 'function')
    return entry(params as any);
  return entry.replace(/\{(\w+)\}/g, (_, key) => key in params ? String(params[key]) : `{${key}}`);
}

// Every row below also exercises positional (`{0}`) and named (`{min}`/`{max}`/...) placeholder
// substitution: each rule that carries a restriction param interpolates it as part of
// asserting the full rendered text, so no separate placeholder-only test is needed.

describe('starterMessages - field-level rules', () => {
  const fieldLabel = 'First name';

  it.each`
    key                 | restriction                              | minOccurs | value                 | param                 | paramName
    ${'required'}       | ${{}}                                    | ${1}      | ${''}                 | ${undefined}          | ${undefined}
    ${'minLength'}      | ${{ minLength: 5 }}                      | ${0}      | ${'abc'}              | ${5}                  | ${'length'}
    ${'maxLength'}      | ${{ maxLength: 3 }}                      | ${0}      | ${'abcd'}             | ${3}                  | ${'length'}
    ${'length'}         | ${{ length: 5 }}                         | ${0}      | ${'abc'}              | ${5}                  | ${'length'}
    ${'pattern'}        | ${{ pattern: '^[0-9]+$' }}                | ${0}      | ${'abc'}              | ${'^[0-9]+$'}         | ${'pattern'}
    ${'minInclusive'}   | ${{ minInclusive: 10 }}                  | ${0}      | ${'5'}                | ${10}                 | ${'min'}
    ${'maxInclusive'}   | ${{ maxInclusive: 10 }}                  | ${0}      | ${'15'}               | ${10}                 | ${'max'}
    ${'minExclusive'}   | ${{ minExclusive: 10 }}                  | ${0}      | ${'10'}               | ${10}                 | ${'min'}
    ${'maxExclusive'}   | ${{ maxExclusive: 10 }}                  | ${0}      | ${'10'}               | ${10}                 | ${'max'}
    ${'enumeration'}    | ${{ enumeration: ['a', 'b', 'c'] }}       | ${0}      | ${'x'}                | ${undefined}          | ${undefined}
    ${'whiteSpace'}     | ${{ whiteSpace: 'collapse' }}             | ${0}      | ${'  extra  spaces'}  | ${'collapse'}         | ${'mode'}
    ${'fractionDigits'} | ${{ fractionDigits: 2 }}                 | ${0}      | ${'3.141'}            | ${2}                  | ${'digits'}
    ${'totalDigits'}    | ${{ totalDigits: 3 }}                    | ${0}      | ${'1234'}             | ${3}                  | ${'digits'}
  `('renders the shipped English $key message, and differs from the no-pack fallback', async ({ key, restriction, minOccurs, value, param, paramName }: any) => {
    const metadata = { ...textMetadata, minOccurs, restriction };

    const withPack = await mountInForm({ metadata, settings: { messages: starterMessages() } });
    if (value)
      withPack.setFieldValue('text', value);
    await withPack.validate();
    const packText = withPack.wrapper.find('.sft-error').text();

    const withoutPack = await mountInForm({ metadata });
    if (value)
      withoutPack.setFieldValue('text', value);
    await withoutPack.validate();
    const noPackText = withoutPack.wrapper.find('.sft-error').text();

    const params: Record<string, unknown> = { field: fieldLabel };
    if (param !== undefined) {
      params[0] = param;
      if (paramName)
        params[paramName] = param;
    }
    const expected = substitute(starterMessages()[key as keyof ReturnType<typeof starterMessages>]!, params);

    expect(packText).toBe(expected);
    expect(packText).not.toBe(noPackText);
  });

  it('shows no error on a pristine field even with the pack active', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...textMetadata, minOccurs: 1 },
      settings: { messages: starterMessages() },
    });

    expect(wrapper.find('.sft-error').exists()).toBe(false);
  });

  it('keeps a consumer override winning over the pack for that rule, while a sibling rule still renders the pack text', async () => {
    const { wrapper, setFieldValue, validate } = await mountInForm({
      metadata: { ...textMetadata, minOccurs: 1, restriction: { minLength: 5 } },
      settings: { messages: { ...starterMessages(), required: 'my own text' } },
    });

    await validate();
    expect(wrapper.find('.sft-error').text()).toBe('my own text');

    setFieldValue('text', 'ab');
    await validate();
    expect(wrapper.find('.sft-error').text()).toBe(substitute(starterMessages().minLength!, { field: fieldLabel, 0: 5, length: 5 }));
  });

  it('falls through to the plain fallback for a rule a partial custom pack does not cover', async () => {
    const { wrapper, setFieldValue, validate } = await mountInForm({
      metadata: { ...textMetadata, minOccurs: 0, restriction: { minLength: 5 } },
      settings: { messages: { ...starterMessages({ required: 'x' }) } },
    });

    setFieldValue('text', 'ab');
    await validate();

    expect(wrapper.find('.sft-error').text()).not.toBe(substitute(starterMessages().minLength!, { field: fieldLabel, 0: 5, length: 5 }));
  });
});

describe('starterMessages - array-level rules', () => {
  it('renders the shipped English minOccurs message for a heading-array below its minimum', async () => {
    const metadata = { ...headingArrayMetadata, minOccurs: 2, autoAddMinOccurs: false };

    const withPack = await mountInForm({ metadata, settings: { messages: starterMessages() } });
    await withPack.validate();
    const packText = arraySection(withPack.wrapper, 'contacts').find('header .sft-error').text();

    const withoutPack = await mountInForm({ metadata });
    await withoutPack.validate();
    const noPackText = arraySection(withoutPack.wrapper, 'contacts').find('header .sft-error').text();

    expect(packText).toBe(substitute(starterMessages().minOccurs!, { field: 'Contacts', 0: 2, min: 2 }));
    expect(packText).not.toBe(noPackText);
  });

  it('renders the shipped English maxOccurs message for a heading-array over its raw cap', async () => {
    const metadata = { ...headingArrayMetadata, maxOccurs: 2, minOccurs: 0, autoAddMinOccurs: false };
    const initialValues = { contacts: [{ first: 'a' }, { first: 'b' }, { first: 'c' }] };

    const { wrapper, validate } = await mountInForm({ metadata, initialValues, settings: { messages: starterMessages() } });
    await validate();

    const packText = arraySection(wrapper, 'contacts').find('header .sft-error').text();
    expect(packText).toBe(substitute(starterMessages().maxOccurs!, { field: 'Contacts', 0: 2, max: 2 }));
  });
});

describe('starterMessages - choice-level rules', () => {
  const choiceLabel = 'Notification channels';

  it('renders the shipped English choiceMinOccurs message when no occurrence is active', async () => {
    const withPack = await mountInForm({ metadata: explicitChoiceArrayMetadata, settings: { messages: starterMessages() } });
    await withPack.validate();
    const packText = choiceSection(withPack.wrapper, 'channels').find('header .sft-error').text();

    const withoutPack = await mountInForm({ metadata: explicitChoiceArrayMetadata });
    await withoutPack.validate();
    const noPackText = choiceSection(withoutPack.wrapper, 'channels').find('header .sft-error').text();

    expect(packText).toBe(substitute(starterMessages().choiceMinOccurs!, { field: choiceLabel, 0: 1, min: 1 }));
    expect(packText).not.toBe(noPackText);
  });

  it('renders the shipped English choiceMaxOccurs message when the raw occurrence total is over the field-level cap', async () => {
    const initialValues = { channels: { email: ['ops@acme.example', 'ops2@acme.example'], sms: ['+1'], webhook: ['https://acme.example'] } };

    const { wrapper, validate } = await mountInForm({
      metadata: explicitChoiceArrayMetadata,
      initialValues,
      settings: { messages: starterMessages() },
    });
    await validate();

    const packText = choiceSection(wrapper, 'channels').find('header .sft-error').text();
    expect(packText).toBe(substitute(starterMessages().choiceMaxOccurs!, { field: choiceLabel, 0: 3, max: 3 }));
  });

  it('renders the shipped English maxOccursTotal message when one branch is loaded past its own cap', async () => {
    const initialValues = { channels: { webhook: ['https://acme.example', 'https://acme2.example'] } };

    const { wrapper, validate } = await mountInForm({
      metadata: explicitChoiceArrayMetadata,
      initialValues,
      settings: { messages: starterMessages() },
    });
    await validate();

    const packText = choiceSection(wrapper, 'channels').find('header .sft-error').text();
    expect(packText).toBe(substitute(starterMessages().maxOccursTotal!, { field: choiceLabel, 0: 1, max: 1 }));
  });
});
