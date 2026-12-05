<script
  lang="ts"
  setup
  generic="TMetadataConfiguration extends MetadataConfiguration = typeof starterMetadata"
>
import type { DynamicFormTemplate as _DynamicFormTemplate, MetadataConfiguration } from '@bach.software/vue-dynamic-form';
import type { IconOverrideProps } from '@/iconOverride';
import type { StarterLanguagePack, StarterPackLookup } from '@/languagePack';
import type { ReadonlyDisplayFieldMetadata, ReadonlyDisplayPack } from '@/readonlyDisplay';
import type { FieldCascadeFieldMetadata, FieldCascadeSettings } from '@/useFieldCascade';
import { DynamicFormTemplate, isPathInSection } from '@bach.software/vue-dynamic-form';
import { useFormErrors } from 'vee-validate';
import { computed, nextTick, provide, toValue, useAttrs, useSlots, watchEffect } from 'vue';
import ArrayField from '@/ArrayField.vue';
import ArraySectionCard from '@/ArraySectionCard.vue';
import CheckboxField from '@/CheckboxField.vue';
import ChoiceArraySectionCard from '@/ChoiceArraySectionCard.vue';
import ChoiceField from '@/ChoiceField.vue';
import ChoiceSectionCard from '@/ChoiceSectionCard.vue';
import FileInput from '@/FileInput.vue';
import { firstFocusableWithin } from '@/focus';
import FormField from '@/FormField.vue';
import FormWizard from '@/FormWizard.vue';
import { gridColumnsClasses, gridItemClasses } from '@/gridClasses';
import GroupField from '@/GroupField.vue';
import { iconOverrideKey } from '@/iconOverride';
import { resolvePackLocale, resolvePackText } from '@/languagePack';
import { starterMetadata } from '@/metadata';
import NumberInput from '@/NumberInput.vue';
import PasswordInput from '@/PasswordInput.vue';
import PasswordStrengthBar from '@/PasswordStrengthBar.vue';
import RadioGroup from '@/RadioGroup.vue';
import { formatReadonlyValue } from '@/readonlyDisplay';
import RepeaterCard from '@/RepeaterCard.vue';
import ReviewGroup from '@/ReviewGroup.vue';
import SectionCard from '@/SectionCard.vue';
import SelectInput from '@/SelectInput.vue';
import Textarea from '@/Textarea.vue';
import TextInput from '@/TextInput.vue';
import ToggleSwitch from '@/ToggleSwitch.vue';
import { useFieldCascade } from '@/useFieldCascade';

type TemplateSlots<T extends MetadataConfiguration>
  = NonNullable<ReturnType<typeof _DynamicFormTemplate<T>>['__ctx']>['slots'];

/**
 * The slots of `StarterFormTemplate`: every slot the dispatcher understands, scoped by the
 * metadata configuration, plus `input` (the generic chrome escape hatch) and `icon` (the
 * glyph override threaded to every `StarterIcon` beneath this template).
 */
type StarterFormTemplateSlots<T extends MetadataConfiguration>
  = TemplateSlots<T> & {
    input: (props: any) => any
    icon: (props: IconOverrideProps) => any
  } & Record<string, (props: any) => any>;

const { metadataConfiguration } = defineProps<{
  /** Defaults to `starterMetadata`. Pass an `extendMetadata` result to type your own field types and properties. */
  metadataConfiguration?: TMetadataConfiguration
}>();

defineSlots<StarterFormTemplateSlots<TMetadataConfiguration>>();
const slots = useSlots();

// The fallback markup is written against the built-in catalogue; the generic only widens the slot scopes consumers see.
const metadata = (metadataConfiguration ?? starterMetadata) as typeof starterMetadata;

// #region readonly-disabled-cascade
// `fieldMetadata`/`settings`/`disabled` are not declared props of this component: the engine
// binds them as plain attrs on the per-node template instance it creates (see DynamicFormItem's
// `<component :is="template">` usage), the same channel the slot-scope `s` object below is built
// from. Reading them here too, at setup time, is what lets the cascade resolve once per node
// instance regardless of which named slot template ends up actually rendering.
const attrs = useAttrs() as unknown as {
  fieldMetadata?: FieldCascadeFieldMetadata & {
    path?: string
    minOccurs?: number
    restriction?: unknown
    validation?: unknown
  }
  settings?: FieldCascadeSettings
  disabled?: boolean
};

const { effectiveReadonly, effectiveDisabled, effectiveSkipValidation } = useFieldCascade(
  () => attrs.fieldMetadata,
  () => attrs.settings,
  () => attrs.disabled,
);

// A field that is both readonly and disabled renders readonly: it must stay legible and
// selectable, so it never carries the dimmed `is-disabled` look.
const visualDisabled = computed(() => effectiveDisabled.value && !effectiveReadonly.value);

// Dev-only guardrail: a readonly field that is not effectively skip-validated can still fail a
// rule the user has no visible control left to fix. Keyed by path at module scope, matching the
// existing warn-once convention elsewhere in the codebase, so it fires once per field regardless
// of how many times this component instance re-renders.
const warnedReadonlyPaths = new Set<string>();

watchEffect(() => {
  if (!import.meta.env.DEV)
    return;

  const path = attrs.fieldMetadata?.path;
  if (!path || !effectiveReadonly.value || effectiveSkipValidation.value || warnedReadonlyPaths.has(path))
    return;

  const stillValidated = (attrs.fieldMetadata?.minOccurs ?? 0) >= 1
    || !!attrs.fieldMetadata?.restriction
    || !!attrs.fieldMetadata?.validation;
  if (!stillValidated)
    return;

  warnedReadonlyPaths.add(path);
  console.warn(`[vue-dynamic-form-starter] "${path}" is readonly but its effective skipValidation is not true, so it can still fail a validation rule with no visible control left to fix it. Set skipValidation on the field, an ancestor, or settings.skipValidation.`);
});
// #endregion readonly-disabled-cascade

// #region text-mode-inputs
// Settings as the number/date formatting path reads them; the full settings object carries more.
interface LocaleSettings { activePack?: StarterLanguagePack | StarterPackLookup, locale?: string }

function numberLocale(s: { settings: LocaleSettings }): string {
  return resolvePackLocale(s.settings);
}

// Passes the raw string from the input event instead of letting vee-validate's handleChange
// read the native input's own value: a native number input hands handleChange a JS number
// (valueAsNumber), which would store a number in the model instead of a string.
function handleTextInput(event: Event, s: { fieldContext: { handleChange: (value: unknown) => void } }): void {
  s.fieldContext.handleChange((event.target as HTMLInputElement).value);
}

// Chrome attributes shared by every text-mode input rendering (plain or locale-number, with or
// without a suffix row), so the four template branches below stay small.
function textModeInputAttrs(s: {
  fieldMetadata: { path: string, description?: string, placeholder?: string, autocomplete?: string, disabled?: boolean }
  fieldContext: { errorMessage: { value: string | undefined }, meta: { valid: boolean, touched: boolean } }
  settings: { showValidState?: boolean }
  disabled?: boolean
}) {
  const hasError = !!s.fieldContext.errorMessage.value;
  return {
    'id': s.fieldMetadata.path,
    'dataTestid': `${s.fieldMetadata.path}-input`,
    'autocomplete': s.fieldMetadata.autocomplete,
    'disabled': visualDisabled.value,
    'errorMessage': s.fieldContext.errorMessage.value,
    'placeholder': s.fieldMetadata.placeholder,
    'aria-describedby': ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, hasError),
    'data-field-state': s.settings.showValidState ? inputFieldState(s.fieldContext.meta, hasError) : undefined,
    'class': { 'is-valid': s.settings.showValidState && inputFieldState(s.fieldContext.meta, hasError) === 'valid' },
  };
}
// #endregion text-mode-inputs

// #region wizard-step-errors
const formErrors = useFormErrors();

// A wizard page is in error when any registered field at or under its path currently has a
// validation error.
function pageHasErrors(pagePath: string): boolean {
  return Object.entries(formErrors.value).some(([path, message]) =>
    !!message && isPathInSection(path, pagePath));
}
// #endregion wizard-step-errors

// #region input-field-state
// A field is pristine until touched once; after that it is either invalid (an error message
// is showing) or valid.
function inputFieldState(meta: { valid: boolean, touched: boolean }, hasError: boolean): 'pristine' | 'invalid' | 'valid' {
  if (hasError)
    return 'invalid';
  if (meta.touched && meta.valid)
    return 'valid';
  return 'pristine';
}
// #endregion input-field-state

// #region aria-describedby
// Builds the aria-describedby value for a field, chaining its description id then its error
// id, in the fixed order a screen reader should read them, and leaving out any part that is
// not actually rendered so the attribute never points at an id that does not exist.
function ariaDescribedby(path: string, hasDescription: boolean, hasError: boolean): string | undefined {
  const tokens: string[] = [];
  if (hasDescription)
    tokens.push(`${path}-desc`);
  if (hasError)
    tokens.push(`${path}-error`);
  return tokens.length ? tokens.join(' ') : undefined;
}
// #endregion aria-describedby

// #region array-remove-focus
interface RemovableArrayItem {
  fieldMetadata: { path: string }
  index: number
  removeItem: () => void
}

function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Every remove button directly under an array item of `arrayPath`, in DOM order. Excludes
// deeper, nested arrays, since their remove buttons carry extra path segments after the index.
function removeButtonsOf(container: HTMLElement, arrayPath: string): HTMLElement[] {
  const pattern = new RegExp(`^${escapeForRegExp(arrayPath)}\\[\\d+\\]-remove-button$`);
  return Array.from(container.querySelectorAll<HTMLElement>('[data-testid]'))
    .filter(el => pattern.test(el.getAttribute('data-testid') ?? ''));
}

// The section's one obvious "add another" button, found by structure rather than by
// data-testid: the empty-state and the footer button share the same testid, and only one of
// them is the right target depending on whether the list is now empty.
function canonicalAddButtonOf(container: HTMLElement): HTMLElement | undefined {
  return firstFocusableWithin(container.querySelector<HTMLElement>('.sft-empty'))
    ?? firstFocusableWithin(container.querySelector<HTMLElement>('.sft-array-footer'));
}

// Moves focus to a sensible place after an item disappears from an array section: the previous
// item's remove button, the section's own add button when there is no previous item, or the
// first focusable element in the section as a last resort (covers a choice-array section, which
// has one add button per option rather than a single one).
function focusAfterArrayRemove(sectionRoot: HTMLElement | null, arrayPath: string, removedIndex: number): void {
  if (!sectionRoot)
    return;

  const remainingRemoveButtons = removeButtonsOf(sectionRoot, arrayPath);
  const target = (removedIndex > 0 ? remainingRemoveButtons[removedIndex - 1] : undefined)
    ?? canonicalAddButtonOf(sectionRoot)
    ?? firstFocusableWithin(sectionRoot);
  target?.focus();
}

// Looks up the chrome root for a data-testid, scoped to the triggering button first (via
// closest()) so two forms rendering the same array path never cross-contaminate, falling back to
// a document-wide lookup only when there is no focused triggering element to start from.
function sectionRootByTestid(testid: string): HTMLElement | null {
  return (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(`[data-testid="${testid}"]`)
    ?? document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
}

// A choice array's item path is branch-scoped (e.g. channels.email), but only the section itself
// (channels) carries a data-testid: there is no element for the branch alone. Retrying with that
// trailing branch segment stripped recovers the section root for this shape, in both the
// activeElement-scoped lookup and the document-wide fallback. The branch-scoped arrayPath is
// still what gets passed on to focusAfterArrayRemove, so the previous-occurrence math there keeps
// working inside the wider section.
function handleRemoveItem(item: RemovableArrayItem): void {
  const arrayPath = item.fieldMetadata.path.replace(/\[\d+\]$/, '');
  const unscopedArrayPath = arrayPath.replace(/\.[^.]+$/, '');
  const sectionRoot = sectionRootByTestid(arrayPath)
    ?? (unscopedArrayPath !== arrayPath ? sectionRootByTestid(unscopedArrayPath) : null);
  const removedIndex = item.index;

  item.removeItem();

  nextTick(() => focusAfterArrayRemove(sectionRoot, arrayPath, removedIndex));
}
// #endregion array-remove-focus

// #region language-pack
interface PackSettings { settings: { activePack?: StarterLanguagePack | StarterPackLookup } }

// Shorthand for the template's chrome bindings: active pack, else the built-in default.
function packText(s: PackSettings, key: string, fallback?: string, params?: Record<string, string | undefined>): string | undefined {
  return resolvePackText(undefined, s.settings.activePack, key, fallback, params);
}

// password.strengthLabels is the one object-valued chrome string. A lookup-function pack is
// asked per tier; a tier left undefined falls through to the strength bar's own default.
function resolveStrengthLabels(s: PackSettings) {
  const pack = s.settings.activePack;
  return typeof pack === 'function'
    ? {
        weak: pack('password.strengthLabels.weak'),
        fair: pack('password.strengthLabels.fair'),
        good: pack('password.strengthLabels.good'),
        strong: pack('password.strengthLabels.strong'),
      }
    : pack?.password?.strengthLabels;
}

// Threads the active pack's locale and checkbox boolean labels into formatReadonlyValue, so a
// readonly date-ish value and a readonly checkbox stay in step with whatever pack/locale the
// rest of the chrome is currently showing.
function readonlyPack(s: { settings: LocaleSettings }): ReadonlyDisplayPack {
  return {
    locale: numberLocale(s),
    checkboxTrueLabel: packText(s, 'checkbox.trueLabel', 'Yes'),
    checkboxFalseLabel: packText(s, 'checkbox.falseLabel', 'No'),
  };
}
// #endregion language-pack

// #region password-strength-announce
// PasswordStrengthBar has no way to see the real <input>'s blur itself, so the template
// forwards it through this exposed announce() method. Keyed by field path rather than a single
// shared ref, since a form can render more than one password field and a shared ref would make
// the second field's blur announce the first field's bar.
const strengthBarRefs = new Map<string, { announce: () => void }>();

function setStrengthBarRef(path: string, el: unknown): void {
  if (el)
    strengthBarRefs.set(path, el as { announce: () => void });
  else
    strengthBarRefs.delete(path);
}

function announcePasswordStrength(path: string): void {
  strengthBarRefs.get(path)?.announce();
}
// #endregion password-strength-announce

// Only reachable when a consumer wraps this template in their own component and supplies
// `#icon` there: `DynamicForm` never forwards its own `#icon` slot to a bare `:template` usage.
provide(iconOverrideKey, slots.icon ? (iconProps: IconOverrideProps) => slots.icon!(iconProps) : undefined);

// `default` collides with the engine's own unnamed slot, always present on this component
// (DynamicFormItem gives every per-node template instance a default slot for its content),
// so checking it directly would make bare usage mistake the engine's render for a consumer
// override. Gate it behind `input`, a name only a wrapper ever supplies, instead. `heading`
// and `checkbox` have no such collision: the engine never uses those names itself.
function chromeSlotName(name: 'default' | 'heading' | 'checkbox' | 'grid') {
  if (name === 'default')
    return slots.input ? 'default' : '';
  return slots[name] ? name : '';
}

// Every name the explicit blocks below consult, plus the reserved names: `input` and
// `attributes` carry the engine's renders, `icon` is the wrapper-only glyph override.
const handledSlotNames = new Set([
  'default',
  'heading',
  'checkbox',
  'default-array',
  'heading-array',
  'heading-array-item',
  'grid',
  'default-choice',
  'heading-choice',
  'heading-choice-array',
  'default-choice-array-item',
  'default-input',
  'decimal-input',
  'select-input',
  'textarea-input',
  'radio-input',
  'file-input',
  'checkbox-input',
  'password-input',
  'default-wizard',
  'default-wizard-page',
  'wizardSummaryPage',
  'input',
  'attributes',
  'icon',
]);

// A scalar choice-array occurrence (no children of its own) renders straight into an "-input"
// dispatch with no FormField wrapper in between, since the RepeaterCard title already carries
// its label; this is the readonly value for that one shape, computed once per render instead of
// recomputing it for the text, and each of the three modifier classes.
function scalarItemReadonlyValue(s: { fieldMetadata: ReadonlyDisplayFieldMetadata, fieldContext: { value: { value: unknown } }, settings: LocaleSettings }) {
  return formatReadonlyValue(s.fieldMetadata, s.fieldContext.value.value, readonlyPack(s));
}

// Any other consumer slot (a per-type slot like `richText-input`, or a dedicated slot for a
// built-in type like `text-input`) must be handed to the dispatcher itself, or it would never
// be considered and the field would silently fall back to the built-in markup. Resolved at
// render time, so a slot the consumer adds after mounting is picked up too.
function passthroughSlotNames() {
  return Object.keys(slots).filter(name => !handledSlotNames.has(name));
}
</script>

<template>
  <DynamicFormTemplate :metadataConfiguration="metadata">
    <template #default="s">
      <slot :name="chromeSlotName('default')" v-bind="s">
        <GroupField
          v-if="s.fieldMetadata.children?.length"
          v-show="!s.fieldMetadata.hide"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :required="s.required"
          :showRequiredOrOptional="s.settings.showRequiredOrOptional"
          :optionalText="packText(s, 'optionalText')"
          :disabled="visualDisabled"
          :canAddItems="!effectiveReadonly && s.canAddItems"
          :canRemoveItems="!effectiveReadonly && s.canRemoveItems"
          :addButtonText="packText(s, 'array.groupAddButtonText')"
          :removeButtonText="packText(s, 'array.removeButtonText')"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
          @add="s.addItem"
          @remove="handleRemoveItem(s)"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </GroupField>
        <!-- A childless branch with a presenceValue is fully represented by its picker card:
        selecting it writes the presence value, so there is nothing left to render here. -->
        <FormField
          v-else-if="s.fieldMetadata.presenceValue === undefined"
          v-show="!s.fieldMetadata.hide"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :disabled="visualDisabled"
          :readonly="effectiveReadonly"
          :readonlyValue="formatReadonlyValue(s.fieldMetadata, s.fieldContext.value.value, readonlyPack(s))"
          :inputId="s.fieldMetadata.path"
          :groupLabel="s.fieldMetadata.type === 'radio' || s.fieldMetadata.type === 'file'"
          :dataTestid="s.fieldMetadata.path"
          :description="s.fieldMetadata.description"
          :label="toValue(s.fieldContext.label)"
          :required="s.required"
          :showRequiredOrOptional="s.settings.showRequiredOrOptional"
          :optionalText="packText(s, 'optionalText')"
          :removeButtonText="packText(s, 'array.removeButtonText')"
          :dependentOnMessage="s.fieldMetadata.dependentOnMessage"
          :errorMessage="s.fieldContext.errorMessage.value"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </FormField>
      </slot>
    </template>

    <template #heading="s">
      <slot :name="chromeSlotName('heading')" v-bind="s">
        <SectionCard
          v-if="s.fieldMetadata.children?.length"
          v-show="!s.fieldMetadata.hide"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </SectionCard>
        <!-- Same presence rule as the default slot above: the picker card already says it all.
        FormField is per-column by nature (it wraps inputs), so this heading usage opts into
        the full row here instead of inside the component. -->
        <FormField
          v-else-if="s.fieldMetadata.presenceValue === undefined"
          v-show="!s.fieldMetadata.hide"
          class="sft-span-full"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :readonly="effectiveReadonly"
          :readonlyValue="formatReadonlyValue(s.fieldMetadata, s.fieldContext.value.value, readonlyPack(s))"
          :inputId="s.fieldMetadata.path"
          :dataTestid="s.fieldMetadata.path"
          :description="s.fieldMetadata.description"
          :label="toValue(s.fieldContext.label)"
          :errorMessage="s.fieldContext.errorMessage.value"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </FormField>
      </slot>
    </template>

    <!-- A bare layout container: children in a plain CSS-grid div, no card chrome. -->
    <template #grid="s">
      <slot :name="chromeSlotName('grid')" v-bind="s">
        <div
          v-show="!s.fieldMetadata.hide"
          class="sft-grid-plain sft-span-full"
          :class="[gridColumnsClasses(s.fieldMetadata.columns), gridItemClasses(s.fieldMetadata.colSpan, s.fieldMetadata.colStart)]"
          :data-testid="s.fieldMetadata.path"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </div>
      </slot>
    </template>

    <template #default-array="s">
      <slot name="default-array" v-bind="s">
        <ArrayField
          v-show="!s.fieldMetadata.hide"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :disabled="visualDisabled"
          :readonly="effectiveReadonly"
          :canAddItems="!effectiveReadonly && s.canAddItems"
          :itemsLength="(s.fieldContext.value.value as unknown[] | undefined)?.length ?? 0"
          :itemsName="s.fieldMetadata.array?.itemName"
          :itemsNamePlural="s.fieldMetadata.array?.itemNamePlural"
          :addButtonText="packText(s, 'array.addButtonText')"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
          @add="s.addItem"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </ArrayField>
      </slot>
    </template>

    <template #heading-array="s">
      <slot name="heading-array" v-bind="s">
        <ArraySectionCard
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :noItemsMessage="s.fieldMetadata.array?.noItemsMessage"
          :noItemsTitle="packText(s, 'array.noItemsTitle', undefined, { itemNamePlural: s.fieldMetadata.array?.itemNamePlural ?? 'items' })"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
          :readonly="effectiveReadonly"
          :canAddItems="!effectiveReadonly && s.canAddItems"
          :itemsCount="(s.fieldContext.value.value as unknown[] | undefined)?.length ?? 0"
          :itemsName="s.fieldMetadata.array?.itemName"
          :itemsNamePlural="s.fieldMetadata.array?.itemNamePlural"
          :addButtonText="packText(s, 'array.sectionAddButtonText', undefined, { itemName: s.fieldMetadata.array?.itemName ?? 'item' })"
          :addFirstButtonText="packText(s, 'array.addFirstButtonText', undefined, { itemName: s.fieldMetadata.array?.itemName ?? 'item' })"
          @addItem="s.addItem"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </ArraySectionCard>
      </slot>
    </template>

    <template #heading-array-item="s">
      <slot name="heading-array-item" v-bind="s">
        <RepeaterCard
          class="sft-hide-tag"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :index="s.index"
          :title="s.fieldMetadata.array?.itemFieldForTitle && (s.fieldContext.value.value as any)?.[s.fieldMetadata.array?.itemFieldForTitle]"
          :placeholderTitle="packText(s, 'array.newItemTitle', 'New {itemName}', { itemName: s.fieldMetadata.array?.itemName ?? 'item' })"
          :readonly="effectiveReadonly"
          :canRemove="s.canRemoveItems"
          :removeButtonText="packText(s, 'array.removeButtonText')"
          :removeAriaLabel="packText(s, 'array.removeAriaLabel')"
          :dataTestid="s.fieldMetadata.path"
          @remove="handleRemoveItem(s)"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </RepeaterCard>
      </slot>
    </template>

    <template #default-choice="s">
      <slot name="default-choice" v-bind="s">
        <ChoiceField
          v-show="!s.fieldMetadata.hide"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :required="s.required"
          :showRequiredOrOptional="s.settings.showRequiredOrOptional"
          :optionalText="packText(s, 'optionalText')"
          :disabled="visualDisabled"
          :readonly="effectiveReadonly"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </ChoiceField>
      </slot>
    </template>

    <template #heading-choice="s">
      <slot name="heading-choice" v-bind="s">
        <ChoiceSectionCard
          v-slot="{ selectedOption }"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
          :options="(s.fieldMetadata.choicePicker?.show || effectiveReadonly) ? s.fieldMetadata.choice.map((x: any) => ({ value: x.name, title: toValue(x.fieldOptions?.label), description: x.choicePicker?.description ?? x.description, icon: x.iconName, disabled: x.disabled })) : undefined"
          :activeChoiceOccurrences="s.activeChoiceOccurrences"
          :addChoiceOccurrence="s.addChoiceOccurrence"
          :removeChoiceOccurrence="s.removeChoiceOccurrence"
          :ariaLabel="packText(s, 'choicePicker.ariaLabel')"
          :disabled="visualDisabled"
          :readonly="effectiveReadonly"
        >
          <slot name="input" :selectedOption v-bind="s.slotProps ?? {}">
            <slot :selectedOption v-bind="s.slotProps ?? {}" />
          </slot>
        </ChoiceSectionCard>
      </slot>
    </template>

    <template #heading-choice-array="s">
      <slot name="heading-choice-array" v-bind="s">
        <ChoiceArraySectionCard
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
          :options="s.fieldMetadata.choicePicker?.show ? s.fieldMetadata.choice.map((x: any) => ({ value: x.name, title: toValue(x.fieldOptions?.label), description: x.choicePicker?.description ?? x.description, icon: x.iconName })) : undefined"
          :addChoiceOccurrence="s.addChoiceOccurrence"
          :canAddChoiceOccurrence="s.canAddChoiceOccurrence"
          :usedChoiceOccurrences="s.usedChoiceOccurrences"
          :maxOccurs="s.fieldMetadata.maxOccurs"
          :addButtonText="packText(s, 'choicePicker.addButtonText')"
          :limitReachedText="packText(s, 'choicePicker.limitReachedText')"
          :readonly="effectiveReadonly"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </ChoiceArraySectionCard>
      </slot>
    </template>

    <template #default-choice-array-item="s">
      <slot name="default-choice-array-item" v-bind="s">
        <RepeaterCard
          class="sft-hide-tag"
          :columns="s.fieldMetadata.columns"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :index="s.index"
          :displayNumber="s.globalIndex + 1"
          :title="toValue(s.fieldContext.label)"
          :placeholderTitle="packText(s, 'array.newItemTitle', 'New {itemName}', { itemName: String(s.branchKey) })"
          :readonly="effectiveReadonly"
          :canRemove="s.canRemoveItems"
          :removeButtonText="packText(s, 'array.removeButtonText')"
          :removeAriaLabel="packText(s, 'array.removeAriaLabel')"
          :dataTestid="s.fieldMetadata.path"
          @remove="handleRemoveItem(s)"
        >
          <!-- A scalar branch occurrence (no children of its own) renders straight into an
          "-input" dispatch with no FormField wrapper in between, since the RepeaterCard title
          above already carries its label; readonly must therefore render here directly rather
          than relying on a FormField readonly branch further down that this shape never reaches. -->
          <p
            v-if="effectiveReadonly && !s.fieldMetadata.children?.length"
            class="sft-readonly-value"
            :class="{ 'is-empty': scalarItemReadonlyValue(s).isEmpty, 'is-multiline': scalarItemReadonlyValue(s).isMultiline, 'is-mono': scalarItemReadonlyValue(s).isMono }"
          >
            {{ scalarItemReadonlyValue(s).text }}
          </p>
          <slot v-else name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </RepeaterCard>
      </slot>
    </template>

    <template #checkbox="s">
      <slot :name="chromeSlotName('checkbox')" v-bind="s">
        <CheckboxField
          v-show="!s.fieldMetadata.hide"
          :inputId="s.fieldMetadata.path"
          :colSpan="s.fieldMetadata.colSpan"
          :colStart="s.fieldMetadata.colStart"
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :required="s.required"
          :showRequiredOrOptional="s.settings.showRequiredOrOptional"
          :optionalText="packText(s, 'optionalText')"
          :disabled="visualDisabled"
          :readonly="effectiveReadonly"
          :readonlyValue="formatReadonlyValue(s.fieldMetadata, s.fieldContext.value.value, readonlyPack(s))"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </CheckboxField>
      </slot>
    </template>

    <!--
      Passes the raw string from the input event instead of letting vee-validate's handleChange
      read the native input's own value: a native number input hands handleChange a JS number
      (valueAsNumber), which would store a number in the model instead of a string.
    -->
    <template #default-input="s">
      <slot name="default-input" v-bind="s">
        <div v-if="s.fieldMetadata.suffix" class="sft-input-suffix-row">
          <TextInput
            v-bind="textModeInputAttrs(s)"
            :value="s.fieldContext.value.value"
            :type="s.fieldMetadata.type"
            :min="s.fieldMetadata.number?.min ?? s.fieldMetadata.date?.min"
            :max="s.fieldMetadata.number?.max ?? s.fieldMetadata.date?.max"
            :step="s.fieldMetadata.number?.step"
            class="sft-input-suffix-input"
            @input="handleTextInput($event, s)"
            @blur="s.fieldContext.handleBlur($event)"
          />
          <span class="sft-input-suffix">{{ s.fieldMetadata.suffix }}</span>
        </div>
        <TextInput
          v-else
          v-bind="textModeInputAttrs(s)"
          :value="s.fieldContext.value.value"
          :type="s.fieldMetadata.type"
          :min="s.fieldMetadata.number?.min ?? s.fieldMetadata.date?.min"
          :max="s.fieldMetadata.number?.max ?? s.fieldMetadata.date?.max"
          :step="s.fieldMetadata.number?.step"
          @input="handleTextInput($event, s)"
          @blur="s.fieldContext.handleBlur($event)"
        />
      </slot>
    </template>

    <!--
      A decimal field owns the locale-aware number display through NumberInput: grouped and
      locale-decimal while blurred, the user's own typed text while focused, with the model
      holding the canonical period-decimal string at every moment.
    -->
    <template #decimal-input="s">
      <slot name="decimal-input" v-bind="s">
        <div v-if="s.fieldMetadata.suffix" class="sft-input-suffix-row">
          <NumberInput
            v-bind="textModeInputAttrs(s)"
            :value="s.fieldContext.value.value"
            :locale="numberLocale(s)"
            :restriction="s.fieldMetadata.restriction"
            class="sft-input-suffix-input"
            @update:value="s.fieldContext.handleChange($event)"
            @blur="s.fieldContext.handleBlur($event)"
          />
          <span class="sft-input-suffix">{{ s.fieldMetadata.suffix }}</span>
        </div>
        <NumberInput
          v-else
          v-bind="textModeInputAttrs(s)"
          :value="s.fieldContext.value.value"
          :locale="numberLocale(s)"
          :restriction="s.fieldMetadata.restriction"
          @update:value="s.fieldContext.handleChange($event)"
          @blur="s.fieldContext.handleBlur($event)"
        />
      </slot>
    </template>

    <template #select-input="s">
      <slot name="select-input" v-bind="s">
        <SelectInput
          :id="s.fieldMetadata.path"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :value="s.fieldContext.value.value"
          :options="s.fieldMetadata.options"
          :autocomplete="s.fieldMetadata.autocomplete"
          :placeholder="resolvePackText(s.fieldMetadata.placeholder, s.settings.activePack, 'select.placeholder')"
          :disabled="visualDisabled"
          :errorMessage="s.fieldContext.errorMessage.value"
          :aria-describedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          :data-field-state="s.settings.showValidState ? inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) : undefined"
          :class="{ 'is-valid': s.settings.showValidState && inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) === 'valid' }"
          @change="s.fieldContext.handleChange"
          @blur="s.fieldContext.handleBlur"
        />
      </slot>
    </template>

    <template #textarea-input="s">
      <slot name="textarea-input" v-bind="s">
        <Textarea
          :id="s.fieldMetadata.path"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :value="s.fieldContext.value.value"
          :disabled="visualDisabled"
          :errorMessage="s.fieldContext.errorMessage.value"
          :placeholder="s.fieldMetadata.placeholder"
          :autocomplete="s.fieldMetadata.autocomplete"
          :aria-describedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          :data-field-state="s.settings.showValidState ? inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) : undefined"
          :class="{ 'is-valid': s.settings.showValidState && inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) === 'valid' }"
          @input="s.fieldContext.handleChange(($event.target as HTMLTextAreaElement).value)"
          @blur="s.fieldContext.handleBlur"
        />
      </slot>
    </template>

    <template #radio-input="s">
      <slot name="radio-input" v-bind="s">
        <RadioGroup
          :id="s.fieldMetadata.path"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :value="s.fieldContext.value.value"
          :options="s.fieldMetadata.options"
          :disabled="visualDisabled"
          :errorMessage="s.fieldContext.errorMessage.value"
          :aria-labelledby="`${s.fieldMetadata.path}-label`"
          :aria-describedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          @change="s.fieldContext.handleChange"
          @blur="s.fieldContext.handleBlur"
        />
      </slot>
    </template>

    <template #file-input="s">
      <slot name="file-input" v-bind="s">
        <FileInput
          :id="s.fieldMetadata.path"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :value="s.fieldContext.value.value"
          :accept="s.fieldMetadata.file?.accept"
          :chooseButtonText="packText(s, 'file.chooseButtonText')"
          :changeButtonText="packText(s, 'file.changeButtonText')"
          :noFileText="packText(s, 'file.noFileText')"
          :clearAriaLabel="packText(s, 'file.clearAriaLabel')"
          :disabled="visualDisabled"
          :errorMessage="s.fieldContext.errorMessage.value"
          :ariaLabelledby="`${s.fieldMetadata.path}-label`"
          :ariaDescribedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          @change="s.fieldContext.handleChange"
          @blur="s.fieldContext.handleBlur"
        />
      </slot>
    </template>

    <template #checkbox-input="s">
      <slot name="checkbox-input" v-bind="s">
        <ToggleSwitch
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :checked="s.fieldContext.value.value"
          :label="toValue(s.fieldContext.label)"
          :disabled="visualDisabled"
          :falseAsUndefined="s.fieldMetadata.checkbox?.falseAsUndefined"
          :ariaInvalid="s.fieldContext.errorMessage.value ? true : undefined"
          :ariaDescribedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          @change="s.fieldContext.handleChange"
          @blur="s.fieldContext.handleBlur"
        />
      </slot>
    </template>

    <template #password-input="s">
      <slot name="password-input" v-bind="s">
        <PasswordInput
          :id="s.fieldMetadata.path"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :value="s.fieldContext.value.value"
          :disabled="visualDisabled"
          :errorMessage="s.fieldContext.errorMessage.value"
          :placeholder="s.fieldMetadata.placeholder"
          :autocomplete="s.fieldMetadata.autocomplete"
          :showPasswordAriaLabel="packText(s, 'password.showAriaLabel')"
          :hidePasswordAriaLabel="packText(s, 'password.hideAriaLabel')"
          :aria-describedby="ariaDescribedby(s.fieldMetadata.path, !!s.fieldMetadata.description, !!s.fieldContext.errorMessage.value)"
          :data-field-state="s.settings.showValidState ? inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) : undefined"
          :class="{ 'is-valid': s.settings.showValidState && inputFieldState(s.fieldContext.meta, !!s.fieldContext.errorMessage.value) === 'valid' }"
          @input="s.fieldContext.handleChange"
          @blur="s.fieldContext.handleBlur(); announcePasswordStrength(s.fieldMetadata.path)"
        />
        <PasswordStrengthBar
          v-if="s.fieldMetadata.password?.showStrengthBar"
          :ref="(el: unknown) => setStrengthBarRef(s.fieldMetadata.path, el)"
          :dataTestid="`${s.fieldMetadata.path}-input`"
          :password="s.fieldContext.value.value"
          :labels="resolveStrengthLabels(s)"
          announce="blur"
        />
      </slot>
    </template>

    <template #default-wizard="s">
      <slot name="default-wizard" v-bind="s">
        <FormWizard
          :title="toValue(s.fieldContext.label)"
          :subTitle="s.fieldMetadata.description"
          :dataTestid="s.fieldMetadata.path"
          :steps="s.pages.map((page: any) => ({ title: toValue(page.fieldOptions?.label) ?? page.name, description: page.helpText, hasError: pageHasErrors(page.path) }))"
          :currentStepIndex="s.currentStepIndex"
          :isFirst="s.isFirst"
          :isLast="s.isLast"
          :isValidating="s.isValidating"
          :allowForwardJump="s.wizardConfig.allowForwardJump"
          :next="s.next"
          :prev="s.prev"
          :gotoStep="s.gotoStep"
          :nextButton="packText(s, 'wizardTexts.nextButtonText')"
          :prevButton="packText(s, 'wizardTexts.prevButtonText')"
          :submitButton="packText(s, 'wizardTexts.submitButtonText')"
          :stepText="packText(s, 'wizardTexts.stepText')"
          :stepErrorsText="packText(s, 'wizardTexts.stepErrorsText')"
          :stepperAriaLabel="packText(s, 'wizardTexts.stepperAriaLabel')"
          :stepAriaLabel="packText(s, 'wizardTexts.stepAriaLabel')"
        >
          <slot name="input" v-bind="s.slotProps ?? {}">
            <slot v-bind="s.slotProps ?? {}" />
          </slot>
        </FormWizard>
      </slot>
    </template>

    <!--
      Shape-agnostic visibility wrapper for a single wizard page: gates with v-show (never v-if,
      or navigating away deregisters the page's fields from vee-validate, so submit sends them
      unvalidated; it also clears their values unless keepValuesOnUnmount is set, but the
      deregistration happens regardless, so v-show stays required for any page with fields).
      Binds gotoStep onto its slot so it lands in the page content's slotProps (used below by
      the summary page's edit links).
    -->
    <template #default-wizard-page="s">
      <slot name="default-wizard-page" v-bind="s">
        <div
          v-show="s.isCurrent"
          :data-page="s.pageIndex"
          :data-testid="`${s.fieldMetadata.path}-page`"
        >
          <slot name="input" :gotoStep="s.gotoStep">
            <slot :gotoStep="s.gotoStep" />
          </slot>
        </div>
      </slot>
    </template>

    <template #wizardSummaryPage="s">
      <slot name="wizardSummaryPage" v-bind="s">
        <SectionCard
          :label="toValue(s.fieldContext.label)"
          :description="s.fieldMetadata.description"
          :errorMessage="s.fieldContext.errorMessage.value"
          :dataTestid="s.fieldMetadata.path"
        >
          <ReviewGroup
            v-for="(group, i) in (s.fieldMetadata.wizardSummary?.groups ?? [])"
            :key="group.title"
            v-bind="group"
            @edit="s.slotProps?.gotoStep?.(i)"
          />
          <div v-if="s.fieldMetadata.wizardSummary?.confirmation" class="sft-confirm">
            <p class="sft-confirm-strong">
              {{ packText(s, 'wizardSummary.confirmationTitle', 'Ready to submit?') }}
            </p>
            <p>
              {{ s.fieldMetadata.wizardSummary?.confirmation }}
            </p>
          </div>
        </SectionCard>
      </slot>
    </template>

    <template v-for="name in passthroughSlotNames()" :key="name" #[name]="s">
      <slot :name="name" v-bind="s" />
    </template>
  </DynamicFormTemplate>
</template>
