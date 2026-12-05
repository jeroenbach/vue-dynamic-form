import type {
  FieldMetadata,
  GetDynamicFormSettingsType,
  GetMetadataType,
  MetadataConfiguration,
} from '@bach.software/vue-dynamic-form';
import type {
  AppButtonProps,
  ChoiceOption,
  FieldMetadata as FromStarterFieldMetadata,
  GetDynamicFormSettingsType as FromStarterGetDynamicFormSettingsType,
  GetMetadataType as FromStarterGetMetadataType,
  MetadataConfiguration as FromStarterMetadataConfiguration,
  ReviewGroupProps,
  StarterDynamicFormSettings,
  StarterFieldProperties,
  StarterMetadata,
  StarterValueTypes,
  TimelineItem,
} from '@/index';
import { describe, expect, expectTypeOf, it } from 'vitest';
import * as api from '@/index';
import { starterMetadata as starterMetadataFromModule } from '@/metadata';

type Config = typeof api.starterMetadata;

describe('package entry', () => {
  it('exports exactly the sixteen runtime values the architecture lists', () => {
    expect(api.StarterFormTemplate).toBeDefined();
    expect(api.StarterIcon).toBeDefined();
    expect(api.ReviewGroup).toBeDefined();
    expect(api.SubmissionSuccess).toBeDefined();
    expect(api.AppButton).toBeDefined();
    expect(api.ChoiceArraySectionCard).toBeDefined();
    expect(api.focusFirstInvalid).toBeDefined();
    expect(api.enStarterPack).toBeDefined();
    expect(api.interpolatePackText).toBeDefined();
    expect(api.resolvePackLocale).toBeDefined();
    expect(api.resolvePackText).toBeDefined();
    expect(api.starterMessages).toBeDefined();
    expect(api.formatLocaleDate).toBeDefined();
    expect(Object.keys(api).sort()).toEqual([
      'AppButton',
      'ChoiceArraySectionCard',
      'ReviewGroup',
      'StarterFormTemplate',
      'StarterIcon',
      'SubmissionSuccess',
      'enStarterPack',
      'extendMetadata',
      'focusFirstInvalid',
      'formatLocaleDate',
      'interpolatePackText',
      'resolvePackLocale',
      'resolvePackText',
      'starterIconNames',
      'starterMessages',
      'starterMetadata',
    ].sort());
  });

  it('builds the metadata from the exact module the catalogue is declared in', () => {
    expectTypeOf(api.starterMetadata).toEqualTypeOf(starterMetadataFromModule);
    expectTypeOf<keyof StarterValueTypes | 'default'>().toEqualTypeOf<keyof typeof starterMetadataFromModule['valueTypes']>();
    expectTypeOf<StarterFieldProperties>().toEqualTypeOf(starterMetadataFromModule.extendedProperties);
  });

  it('types ReviewGroup props and the standalone TimelineItem shape', () => {
    const props: ReviewGroupProps = { title: 'Company', rows: [['Name', 'Acme']], dataTestid: 'company' };
    expect(props.title).toBe('Company');

    const item: TimelineItem = { id: 'a', label: 'Received', status: 'done' };
    expect(item.status).toBe('done');
  });

  it('types AppButton props and the ChoiceOption shape', () => {
    const buttonProps: AppButtonProps = { variant: 'primary' };
    expect(buttonProps.variant).toBe('primary');

    const option: ChoiceOption = { value: 'card', title: 'Card' };
    expect(option.value).toBe('card');
  });

  it('exports ready-made metadata and settings types for the built-in catalogue', () => {
    expectTypeOf<StarterMetadata>().toEqualTypeOf<GetMetadataType<Config>>();
    expectTypeOf<StarterDynamicFormSettings>().toEqualTypeOf<GetDynamicFormSettingsType<Config>>();
  });

  it('re-exports the convenience types from the core package', () => {
    expectTypeOf<FromStarterFieldMetadata<'text', { description: string }>>().toEqualTypeOf<FieldMetadata<'text', { description: string }>>();
    expectTypeOf<FromStarterGetMetadataType<Config>>().toEqualTypeOf<GetMetadataType<Config>>();
    expectTypeOf<FromStarterGetDynamicFormSettingsType<Config>>().toEqualTypeOf<GetDynamicFormSettingsType<Config>>();
    expectTypeOf<FromStarterMetadataConfiguration>().toEqualTypeOf<MetadataConfiguration>();
  });
});
