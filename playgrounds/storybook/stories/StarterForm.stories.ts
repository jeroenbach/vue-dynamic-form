import type { Meta, StoryObj } from '@storybook/vue3-vite';
import ExtendedFieldTypesDemo from '../components/ExtendedFieldTypesDemo.vue';
import StarterIconCatalogue from '../components/StarterIconCatalogue.vue';
import StarterSuccessPreview from '../components/StarterSuccessPreview.vue';

import {
  arrayExample,
  choiceArrayExample,
  choiceAutomaticExample,
  choiceExplicitExample,
  fileExample,
  gridLayoutExample,
  iconOverrideExample,
  localizationExample,
  packLocaleExample,
  packLookupExample,
  packTweakExample,
  plainExample,
  radioExample,
  settingsExample,
  textareaExample,
  textModesExample,
  wizardExample,
} from './StarterForm.examples';
import StarterForm from './StarterForm.vue';

const meta = {
  title: 'Forms/StarterFormTemplate',
  component: StarterForm,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof StarterForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A plain field (prototype.html#text-field), a select field (prototype.html#select-field), a switch field (prototype.html#switch-field), and a group (prototype.html#group), through the bare template with no overrides. */
export const Plain: Story = { args: plainExample };

/** An inline repeatable field, a repeatable group starting empty (prototype.html#array-empty), and one starting filled (prototype.html#array-filled). */
export const Arrays: Story = { args: arrayExample };

/** Automatic choice (prototype.html#choice-auto): the filled-in branch wins and the other clears. */
export const ChoiceAutomatic: Story = { args: choiceAutomaticExample };

/** Explicit choice with icon cards (prototype.html#choice-explicit): nothing renders until a branch is chosen. */
export const ChoiceExplicit: Story = { args: choiceExplicitExample };

/** A repeatable explicit choice with per-branch caps (prototype.html#choice-array). */
export const ChoiceRepeatable: Story = { args: choiceArrayExample };

/** A multi-step wizard (prototype.html#wizard) ending in a review step (prototype.html#review). */
export const Wizard: Story = { args: wizardExample };

/** The wrapper-component pattern overrides the #icon slot (prototype.html#icons), proving it reaches both the password toggle and a choice-card icon. */
export const IconOverride: Story = { args: iconOverrideExample };

/** The bare "grid" field type, plus the columns, colSpan, and colStart field properties that place its children. */
export const GridLayout: Story = { args: gridLayoutExample };

/** DynamicForm's showRequiredOrOptional and showValidState settings, plus disabled, suffix, and dependentOnMessage field properties. */
export const Settings: Story = { args: settingsExample };

/** number/email/tel/url/date/time/datetime-local, every one rendered through the existing text-input chrome with no new component (prototype.html#text-modes). */
export const TextModes: Story = { args: textModesExample };

/** The textarea type (prototype.html#textarea): empty and required, pre-filled, and disabled, side by side. Submit to see the empty field's error state. */
export const Textarea: Story = { args: textareaExample };

/** The radio type (prototype.html#radio): empty and required, pre-selected, and disabled, side by side. Submit to see the empty field's error state. */
export const Radio: Story = { args: radioExample };

/** The file type (prototype.html#file): empty and required, already holding a file, and disabled, side by side. Submit to see the empty field's error state. */
export const File: Story = { args: fileExample };

/** A Dutch language pack: one activePack setting translates the repeatable chrome, the choice add buttons, the password strength bar, and (via starterMessages) the validation text. */
export const Localization: Story = { args: localizationExample };

/** activePack as a lookup function (key) => string | undefined, the shape a vue-i18n t() plugs into; untranslated keys fall back to the built-in English text. */
export const LocalizationLookupFunction: Story = { args: packLookupExample };

/** A one-off text for one form: spread the English pack and change a single string. */
export const LocalizationSingleString: Story = { args: packTweakExample };

/** The locale setting decouples number formatting from the chrome language: English chrome with Dutch (1.234,56) number formatting. */
export const LocalizationNumberLocale: Story = { args: packLocaleExample };

/** The post-submit screen (prototype.html#success), the one loading state in the package: a mixed done/pending timeline and the spinning loader glyph on the pending item. Rendered standalone, outside DynamicForm, since the engine never dispatches to it. */
export const Success = {
  render: () => ({
    components: { StarterSuccessPreview },
    template: '<StarterSuccessPreview />',
  }),
};

/** The full icon registry (prototype.html#icons): every name `starterIconNames` exposes, rendered through the default Lucide-backed StarterIcon. */
export const Icons = {
  render: () => ({
    components: { StarterIconCatalogue },
    template: '<StarterIconCatalogue />',
  }),
};

/** extendMetadata layering a project-specific "textarea" and "rating" field type on top of the starter catalogue, rendered through a thin wrapper that supplies their input slots. */
export const ExtendedFieldTypes = {
  render: () => ({
    components: { ExtendedFieldTypesDemo },
    template: '<ExtendedFieldTypesDemo />',
  }),
};
