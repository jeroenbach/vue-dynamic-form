// The one shipped stylesheet; compiled to plain CSS and exported as the `./style.css` subpath.
import '@/style.scss';

// Standalone extras, used directly by consumer demo pages as well as by the wizard review page
export { default as AppButton } from '@/AppButton.vue';
export type { Props as AppButtonProps } from '@/AppButton.vue';
export { default as ChoiceArraySectionCard } from '@/ChoiceArraySectionCard.vue';
export type { ChoiceOption } from '@/ChoiceSectionCard.vue';
// Read-only, locale-aware display of a stored `date` value; exported since nothing in the
// shipped chrome calls it, a consumer building their own review/success row needs it directly.
export { formatLocaleDate } from '@/dateDisplay';
// Focus management: call from a non-wizard form's own onInvalidSubmit handler;
// the wizard moves focus on its own for step navigation and blocked steps.
export { focusFirstInvalid } from '@/focus';
export { starterIconNames } from '@/icons';
export type { StarterIconName } from '@/icons';
// Internationalization: the shipped English chrome pack and the resolver/interpolation/locale
// helpers StarterFormTemplate uses internally, exported so a consumer can pack-resolve
// ReviewGroup/SubmissionSuccess props (which the template does not render) the same way.
export { enStarterPack, interpolatePackText, resolvePackLocale, resolvePackText, starterMessages } from '@/languagePack';
export type { StarterLanguagePack, StarterPackLookup } from '@/languagePack';
// Metadata
export { extendMetadata, starterMetadata } from '@/metadata';
export type { GridColumnCount, Responsive, StarterDynamicFormSettings, StarterFieldProperties, StarterMetadata, StarterValueTypes } from '@/metadata';
export { default as ReviewGroup } from '@/ReviewGroup.vue';
export type { Props as ReviewGroupProps } from '@/ReviewGroup.vue';
// Template
export { default as StarterFormTemplate } from '@/StarterFormTemplate.vue';
// Icon primitive
export { default as StarterIcon } from '@/StarterIcon.vue';
export { default as SubmissionSuccess } from '@/SubmissionSuccess.vue';
export type { TimelineItem } from '@/SubmissionSuccess.vue';

// Re-export types from core for convenience
export type {
  FieldMetadata,
  GetDynamicFormSettingsType,
  GetMetadataType,
  MetadataConfiguration,
} from '@bach.software/vue-dynamic-form';
