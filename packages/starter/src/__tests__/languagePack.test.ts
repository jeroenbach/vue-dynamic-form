import type { StarterLanguagePack } from '@/languagePack';
import { describe, expect, expectTypeOf, it } from 'vitest';
import * as api from '@/index';
import { enStarterPack, resolvePackText } from '@/languagePack';

describe('enStarterPack', () => {
  it('matches the wizard chrome defaults', () => {
    expect(enStarterPack.wizardTexts).toEqual({
      nextButtonText: 'Continue',
      prevButtonText: 'Back',
      submitButtonText: 'Submit',
      stepText: 'Step {current} of {total}',
      stepErrorsText: 'Some steps still contain errors. Fix the steps marked in red before submitting.',
      stepperAriaLabel: 'Progress',
      stepAriaLabel: 'Step {number}: {title}',
    });
  });

  it('matches the review confirmation default', () => {
    expect(enStarterPack.wizardSummary).toEqual({ confirmationTitle: 'Ready to submit?' });
  });

  it('matches the array chrome defaults', () => {
    expect(enStarterPack.array).toEqual({
      addButtonText: 'Add another',
      groupAddButtonText: 'Add',
      sectionAddButtonText: 'Add {itemName}',
      addFirstButtonText: 'Add a {itemName}',
      noItemsTitle: 'No {itemNamePlural} added yet',
      newItemTitle: 'New {itemName}',
      removeButtonText: 'Remove',
      removeAriaLabel: 'Remove item {number}',
    });
  });

  it('matches the repeatable choice chrome defaults', () => {
    expect(enStarterPack.choicePicker).toEqual({
      addButtonText: 'Add {option}',
      limitReachedText: 'The limit for {option} has been reached.',
      ariaLabel: 'Choose an option',
    });
  });

  it('matches the password chrome defaults', () => {
    expect(enStarterPack.password).toEqual({
      showAriaLabel: 'Show password',
      hideAriaLabel: 'Hide password',
      strengthLabels: { weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' },
    });
  });

  it('matches the optional-tag default', () => {
    expect(enStarterPack.optionalText).toBe('Optional');
  });

  it('matches the select chrome default', () => {
    expect(enStarterPack.select).toEqual({ placeholder: 'Select an option' });
  });

  it('matches the file chrome defaults', () => {
    expect(enStarterPack.file).toEqual({
      chooseButtonText: 'Choose file',
      changeButtonText: 'Change file',
      noFileText: 'No file chosen',
      clearAriaLabel: 'Remove {name}',
    });
  });

  it('declares its own BCP 47 locale tag', () => {
    expect(enStarterPack.locale).toBe('en-US');
  });

  it('matches the readonly checkbox boolean-label defaults', () => {
    expect(enStarterPack.checkbox).toEqual({ trueLabel: 'Yes', falseLabel: 'No' });
  });
});

describe('starterLanguagePack type', () => {
  it('carries the chrome keys the template reads plus a messages and locale field', () => {
    expectTypeOf<StarterLanguagePack['locale']>().toEqualTypeOf<string>();
    expectTypeOf<StarterLanguagePack['messages']>().not.toBeUnknown();
    expectTypeOf<StarterLanguagePack['wizardTexts']>().toMatchTypeOf<{ nextButtonText?: string } | undefined>();
    expectTypeOf<StarterLanguagePack['array']>().toMatchTypeOf<{ addButtonText?: string } | undefined>();
    expectTypeOf<StarterLanguagePack['password']>().toMatchTypeOf<{ strengthLabels?: { weak?: string } } | undefined>();
  });
});

describe('resolvePackText export', () => {
  it('is exported from the package entry point, the same function the template uses internally', () => {
    expect(api.resolvePackText).toBe(resolvePackText);
  });

  it('is usable standalone with the same explicit/activePack/fallback precedence a consumer would apply to ReviewGroup/SubmissionSuccess props', () => {
    expect(api.resolvePackText(undefined, api.enStarterPack, 'wizardSummary.confirmationTitle', 'fallback')).toBe('Ready to submit?');
  });
});
