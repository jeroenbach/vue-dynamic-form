import { describe, expect, it } from 'vitest';
import { itemCards, section } from './fixtures/arrayHelpers';
import { explicitChoiceArrayMetadata, explicitChoiceMetadata } from './fixtures/choiceMetadata';
import { headingArrayMetadata, inlineArrayMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - readonly array containers', () => {
  it('heading-array: wraps occurrences in sft-readonly-items with no add/remove affordance', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...headingArrayMetadata, readonly: true },
      initialValues: { contacts: [{ first: 'Ann', last: 'Lee' }, { first: 'Bob', last: 'Ray' }] },
    });

    const root = section(wrapper, 'contacts');
    expect(root.find('.sft-readonly-items').exists()).toBe(true);
    expect(root.find('.sft-array-footer button').exists()).toBe(false);
    expect(root.find('.sft-empty').exists()).toBe(false);

    const cards = itemCards(wrapper, 'contacts');
    expect(cards).toHaveLength(2);
    for (const card of cards)
      expect(card.find('button').exists()).toBe(false);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['Ann', 'Lee', 'Bob', 'Ray']);
  });

  it('heading-array: shows the empty placeholder instead of the editable "Add first" card', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...headingArrayMetadata, readonly: true, minOccurs: 0, autoAddMinOccurs: false },
    });

    const root = section(wrapper, 'contacts');
    expect(root.find('.sft-empty').exists()).toBe(false);
    expect(root.find('.sft-readonly-value.is-empty').text()).toBe('—');
  });

  it('inline array (default-array): wraps occurrences in sft-readonly-items with no add button', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...inlineArrayMetadata, readonly: true },
      initialValues: { tags: ['first', 'second'] },
    });

    const root = section(wrapper, 'tags');
    expect(root.find('.sft-readonly-items').exists()).toBe(true);
    expect(root.find('.sft-array-footer button').exists()).toBe(false);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['first', 'second']);
  });

  it('inline array (default-array): shows the empty placeholder for a zero-occurrence array', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...inlineArrayMetadata, readonly: true, minOccurs: 0, autoAddMinOccurs: false },
    });

    const root = section(wrapper, 'tags');
    expect(root.find('.sft-readonly-value.is-empty').text()).toBe('—');
  });
});

describe('component StarterFormTemplate - readonly choice containers', () => {
  it('single explicit choice: shows the selected branch label as the readonly value, drops the picker cards, and renders the branch\'s own fields readonly', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...explicitChoiceMetadata, readonly: true },
      initialValues: { launch: { selfServe: 'Our own team handles it' } },
    });

    const root = section(wrapper, 'launch');
    expect(root.find('.sft-choice-grid').exists()).toBe(false);
    expect(root.find('.sft-choice-card').exists()).toBe(false);

    const values = root.findAll('.sft-readonly-value');
    expect(values[0].text()).toBe('Self-serve rollout');
    expect(values[1].text()).toBe('Our own team handles it');
  });

  it('single explicit choice: shows the empty placeholder when no branch is selected', async () => {
    const { wrapper } = await mountInForm({ metadata: { ...explicitChoiceMetadata, readonly: true } });

    const root = section(wrapper, 'launch');
    expect(root.find('.sft-readonly-value.is-empty').text()).toBe('—');
  });

  it('repeatable explicit choice: wraps active occurrences in sft-readonly-items with no per-branch add bar', async () => {
    const { wrapper } = await mountInForm({
      metadata: { ...explicitChoiceArrayMetadata, readonly: true },
      initialValues: { channels: { email: ['ops@example.com'], webhook: ['https://example.com/webhook'] } },
    });

    const root = section(wrapper, 'channels');
    expect(root.find('.sft-choice-addbar').exists()).toBe(false);
    expect(root.find('.sft-readonly-items').exists()).toBe(true);
    expect(wrapper.findAll('.sft-readonly-value').map(v => v.text())).toEqual(['ops@example.com', 'https://example.com/webhook']);
  });

  it('repeatable explicit choice: shows the empty placeholder when nothing has been added', async () => {
    const { wrapper } = await mountInForm({ metadata: { ...explicitChoiceArrayMetadata, readonly: true } });

    const root = section(wrapper, 'channels');
    expect(root.find('.sft-choice-addbar').exists()).toBe(false);
    expect(root.find('.sft-readonly-value.is-empty').text()).toBe('—');
  });
});
