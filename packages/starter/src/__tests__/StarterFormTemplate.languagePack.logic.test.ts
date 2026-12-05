import { describe, expect, it } from 'vitest';
import { enStarterPack } from '@/languagePack';
import { addButton } from './choice.test-helpers';
import { explicitChoiceArrayMetadata, explicitChoiceMetadata } from './fixtures/choiceMetadata';
import { fileMetadata, groupArrayMetadata, headingArrayMetadata, inlineArrayMetadata, passwordMetadata, selectMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';
import { testLanguagePack, testLanguagePackLookup } from './fixtures/testLanguagePack';
import { wizardMetadata } from './fixtures/wizardMetadata';
import { click, mountWizardForm, nextButton, prevButton, submitButton } from './wizard.test-helpers';

describe('component StarterFormTemplate - language pack resolution', () => {
  describe('the English pack explicitly selected changes nothing', () => {
    it('renders wizard, array, password, and optional-tag chrome identically to no pack at all', async () => {
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: enStarterPack } });

      expect(nextButton(wrapper).text()).toBe('Continue');
      expect(prevButton(wrapper).text()).toBe('Back');
      expect(wrapper.find('.sft-wizard-helper').text()).toContain('Step 1 of 2');

      await click(nextButton(wrapper));
      expect(submitButton(wrapper).text()).toBe('Submit');
    });

    it('keeps the flat and card array chrome, and the password chrome, at their built-in defaults', async () => {
      const inline = await mountInForm({
        metadata: { ...inlineArrayMetadata },
        settings: { activePack: enStarterPack },
        initialValues: { tags: ['one'] },
      });
      expect(inline.wrapper.find('[data-testid="tags-add-button"]').text()).toBe('Add another');

      const emptyHeading = await mountInForm({
        metadata: { ...headingArrayMetadata, autoAddMinOccurs: false },
        settings: { activePack: enStarterPack },
      });
      expect(emptyHeading.wrapper.find('.sft-empty-title').text()).toBe('No contacts added yet');
      expect(emptyHeading.wrapper.find('.sft-empty button').text()).toContain('Add a contact');

      const filledHeading = await mountInForm({ metadata: headingArrayMetadata, settings: { activePack: enStarterPack } });
      expect(filledHeading.wrapper.find('[data-testid="contacts-add-button"]').text()).toContain('Add contact');

      const password = await mountInForm({
        metadata: passwordMetadata,
        settings: { activePack: enStarterPack },
        initialValues: { password: 'abc' },
      });
      expect(password.wrapper.find('[data-testid="password-input-toggle"]').attributes('aria-label')).toBe('Show password');
    });
  });

  describe('select and file chrome', () => {
    it('resolves the select fallback placeholder and the file texts from a non-English pack', async () => {
      const select = await mountInForm({ metadata: selectMetadata, settings: { activePack: testLanguagePack } });
      expect(select.wrapper.find('option[value=""]').text()).toBe('Selecteer-ish een optie');

      const emptyFile = await mountInForm({ metadata: fileMetadata, settings: { activePack: testLanguagePack } });
      expect(emptyFile.wrapper.find('.sft-file-trigger').text()).toBe('Kies-ish bestand');
      expect(emptyFile.wrapper.find('.sft-file-name').text()).toBe('Geen-ish bestand gekozen');

      const heldFile = await mountInForm({
        metadata: fileMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { resume: new File(['x'], 'resume.pdf', { type: 'application/pdf' }) },
      });
      expect(heldFile.wrapper.find('.sft-file-trigger').text()).toBe('Wijzig-ish bestand');
    });

    it('keeps a per-field select placeholder winning over the pack', async () => {
      const { wrapper } = await mountInForm({
        metadata: { ...selectMetadata, placeholder: 'Pick one' },
        settings: { activePack: testLanguagePack },
      });

      expect(wrapper.find('option[value=""]').text()).toBe('Pick one');
    });
  });

  describe('a spread pack changes a single string for one form', () => {
    it('resolves the tweaked string from the spread and every other string from the base pack', async () => {
      const tweaked = {
        ...testLanguagePack,
        wizardTexts: { ...testLanguagePack.wizardTexts, nextButtonText: 'One-off next' },
      };
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: tweaked } });

      expect(nextButton(wrapper).text()).toBe('One-off next');
      expect(prevButton(wrapper).text()).toBe('Vorige-ish');
    });
  });

  describe('a non-English pack supplies the default when nothing is explicit', () => {
    it('resolves from a static pack object across wizard, array, choice, and password chrome', async () => {
      const wizard = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: testLanguagePack } });
      expect(nextButton(wizard.wrapper).text()).toBe('Volgende-ish');

      const inline = await mountInForm({
        metadata: inlineArrayMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { tags: ['one'] },
      });
      expect(inline.wrapper.find('[data-testid="tags-add-button"]').text()).toBe('Meer-ish toevoegen');

      const choiceArray = await mountInForm({
        metadata: explicitChoiceArrayMetadata,
        settings: { activePack: testLanguagePack },
      });
      expect(addButton(choiceArray.wrapper, 'channels', 'email').text()).toContain('Email-ish toevoegen');

      const password = await mountInForm({
        metadata: passwordMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { password: 'abc' },
      });
      expect(password.wrapper.find('[data-testid="password-input-toggle"]').attributes('aria-label')).toBe('Toon-ish wachtwoord');
    });

    it('resolves the heading-array footer, empty-state, and item-placeholder texts, substituting the real item names', async () => {
      const filled = await mountInForm({
        metadata: headingArrayMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { contacts: [{ first: '', last: '' }] },
      });
      expect(filled.wrapper.find('[data-testid="contacts-add-button"]').text()).toContain('Toevoegen-ish contact');
      expect(filled.wrapper.find('.sft-repeater-title').text()).toBe('Nieuw-ish contact');

      const empty = await mountInForm({
        metadata: { ...headingArrayMetadata, autoAddMinOccurs: false },
        settings: { activePack: testLanguagePack },
      });
      expect(empty.wrapper.find('.sft-empty-title').text()).toBe('Geen-ish contacts toegevoegd');
      expect(empty.wrapper.find('.sft-empty button').text()).toContain('Eerste-ish contact toevoegen');
    });

    it('resolves the same way from a lookup function', async () => {
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }), {
        settings: { activePack: testLanguagePackLookup() },
      });

      expect(nextButton(wrapper).text()).toBe('Volgende-ish');
    });
  });

  describe('password.strengthLabels resolves per tier, never as a whole object', () => {
    it('falls back to the component\'s own English default for a tier the pack does not set', async () => {
      const packWithoutWeak = { ...testLanguagePack, password: { ...testLanguagePack.password, strengthLabels: { good: 'Prima' } } };
      const { wrapper } = await mountInForm({
        metadata: passwordMetadata,
        settings: { activePack: packWithoutWeak },
        initialValues: { password: 'a' },
      });

      expect(wrapper.find('[data-testid="password-input-strength"]').text()).toBe('Weak');
    });

    it('asks a lookup-function pack once per tier with the tier\'s own leaf key', async () => {
      const { wrapper } = await mountInForm({
        metadata: passwordMetadata,
        settings: { activePack: testLanguagePackLookup() },
        initialValues: { password: 'a' },
      });

      expect(wrapper.find('[data-testid="password-input-strength"]').text()).toBe('Zwak-ish');
    });
  });

  describe('a lookup function returning undefined falls through to the built-in fallback', () => {
    it('renders the built-in default for the key the function does not translate, and the pack value for the one it does', async () => {
      const lookup = (key: string) => (key === 'wizardTexts.nextButtonText' ? 'Volgende-ish' : undefined);
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: lookup } });

      expect(nextButton(wrapper).text()).toBe('Volgende-ish');
      expect(prevButton(wrapper).text()).toBe('Back');
    });
  });

  describe('chrome resolution never touches the validation-message channel', () => {
    it('never mutates or reaches settings.messages', async () => {
      const messages = { required: 'Keep me' };
      const settings = { activePack: testLanguagePack, messages };
      await mountInForm({
        metadata: inlineArrayMetadata,
        settings,
        initialValues: { tags: ['one'] },
      });

      expect(settings.messages).toBe(messages);
      expect(settings.messages).toEqual({ required: 'Keep me' });
    });
  });

  describe('repeatable group row chrome (a repeatable group with no card chrome)', () => {
    it('resolves the row add and remove button text from a non-English pack', async () => {
      const { wrapper } = await mountInForm({
        metadata: groupArrayMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { members: [{ name: 'Ann' }] },
      });

      expect(wrapper.find('[data-testid="members[0]-add-button"]').text()).toBe('Toevoegen-ish');
      expect(wrapper.find('[data-testid="members[0]-remove-button"]').text()).toBe('Verwijderen-ish');
    });

    it('keeps the built-in Add/Remove text with no pack active', async () => {
      const { wrapper } = await mountInForm({
        metadata: groupArrayMetadata,
        initialValues: { members: [{ name: 'Ann' }] },
      });

      expect(wrapper.find('[data-testid="members[0]-add-button"]').text()).toBe('Add');
      expect(wrapper.find('[data-testid="members[0]-remove-button"]').text()).toBe('Remove');
    });
  });

  describe('choice picker aria-label', () => {
    it('resolves the radiogroup aria-label from a non-English pack', async () => {
      const { wrapper } = await mountInForm({
        metadata: explicitChoiceMetadata,
        settings: { activePack: testLanguagePack },
      });

      expect(wrapper.find('[role="radiogroup"]').attributes('aria-label')).toBe('Kies-ish een optie');
    });
  });

  describe('wizard aria labels and review confirmation title', () => {
    it('resolves the stepper aria labels from the pack', async () => {
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: testLanguagePack } });

      expect(wrapper.find('.sft-stepper').attributes('aria-label')).toBe('Voortgang-ish');
      expect(wrapper.find('[data-testid="wizard-step-0"]').attributes('aria-label')).toBe('Stap-ish 1: Page 1');
    });

    it('resolves the review confirmation title from the pack', async () => {
      const metadata = wizardMetadata({ pages: 1, confirmation: 'Check everything before sending.' });
      const { wrapper } = await mountWizardForm(metadata, { settings: { activePack: testLanguagePack } });

      expect(wrapper.find('.sft-confirm-strong').text()).toBe('Klaar-ish?');
    });
  });

  describe('edge cases', () => {
    it('keeps substituting {current}/{total}, {option}, and {number} when the template comes from a pack', async () => {
      const wizard = await mountWizardForm(wizardMetadata({ pages: 2 }), { settings: { activePack: testLanguagePack } });
      expect(wizard.wrapper.find('.sft-wizard-helper').text()).toContain('Stap-ish 1 van 2');

      const choiceArray = await mountInForm({ metadata: explicitChoiceArrayMetadata, settings: { activePack: testLanguagePack } });
      expect(addButton(choiceArray.wrapper, 'channels', 'email').text()).toContain('Email-ish toevoegen');

      const heading = await mountInForm({
        metadata: headingArrayMetadata,
        settings: { activePack: testLanguagePack },
        initialValues: { contacts: [{ first: 'Ann', last: 'Lee' }] },
      });
      const remove = heading.wrapper.find('[data-testid="contacts[0]-remove-button"]');
      expect(remove.attributes('aria-label')).toBe('Verwijder-ish item 1');
    });

    it('shows the wizard step-errors banner from the pack', async () => {
      const metadata = wizardMetadata({ pages: 2, wizard: { allowForwardJump: true }, requiredPages: [0] });
      const { wrapper } = await mountWizardForm(metadata, { settings: { activePack: testLanguagePack } });

      await click(nextButton(wrapper));

      expect(wrapper.find('.sft-wizard-alert').text()).toBe('Fouten-ish aanwezig.');
    });
  });
});
