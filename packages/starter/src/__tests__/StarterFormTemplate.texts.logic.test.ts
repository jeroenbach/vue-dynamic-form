import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { selectMetadata, textMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';
import { wizardMetadata } from './fixtures/wizardMetadata';
import { click, mountWizardForm, nextButton, prevButton, submitButton } from './wizard.test-helpers';

describe('component StarterFormTemplate - built-in texts and content props', () => {
  describe('wizard chrome', () => {
    it('falls back to the built-in button labels and step line', async () => {
      const { wrapper } = await mountWizardForm(wizardMetadata({ pages: 2 }));

      expect(nextButton(wrapper).text()).toBe('Continue');
      expect(prevButton(wrapper).text()).toBe('Back');
      expect(wrapper.find('.sft-wizard-helper').text()).toContain('Step 1 of 2');

      await click(nextButton(wrapper));

      expect(submitButton(wrapper).text()).toBe('Submit');
    });
  });

  describe('optional tag', () => {
    it('takes the optional tag text from the active pack', async () => {
      const { wrapper } = await mountInForm({
        metadata: { ...textMetadata, minOccurs: 0 },
        settings: { showRequiredOrOptional: 'optional', activePack: { locale: 'nl-NL', optionalText: 'Optioneel' } },
      });

      expect(wrapper.find('.sft-tag-optional').text()).toBe('Optioneel');
    });

    it('falls back to the built-in tag text without a pack', async () => {
      const { wrapper } = await mountInForm({
        metadata: { ...textMetadata, minOccurs: 0 },
        settings: { showRequiredOrOptional: 'optional' },
      });

      expect(wrapper.find('.sft-tag-optional').text()).toBe('Optional');
    });
  });

  describe('select placeholder', () => {
    it('falls back to the built-in placeholder option', async () => {
      const { wrapper } = await mountInForm({ metadata: selectMetadata });

      expect(wrapper.find('option[value=""]').text()).toBe('Select an option');
    });

    it('takes the placeholder option from the field metadata', async () => {
      const { wrapper } = await mountInForm({ metadata: { ...selectMetadata, placeholder: 'Kies een optie' } });

      expect(wrapper.find('option[value=""]').text()).toBe('Kies een optie');
    });
  });

  describe('reactive labels', () => {
    it('renders a ref label and updates it in place when the ref changes', async () => {
      const label = ref('First name');
      const { wrapper } = await mountInForm({
        metadata: { ...textMetadata, fieldOptions: { label } },
      });

      expect(wrapper.find('label').text()).toContain('First name');

      label.value = 'Voornaam';
      await nextTick();

      expect(wrapper.find('label').text()).toContain('Voornaam');
      expect(wrapper.find('label').text()).not.toContain('[object');
    });
  });
});
