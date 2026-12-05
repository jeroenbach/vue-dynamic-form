<script
  lang="ts"
  setup
  generic="InternalMetadata extends InternalFieldMetadata<FieldMetadata>"
>
import type { GenericValidateFunction } from 'vee-validate';
import type { ComputedRef } from 'vue';
import type { LimitedFieldContext } from '@/components/DynamicFormTemplate.vue';
import type { DynamicFormItemProps } from '@/types/DynamicFormItemProps';
import type { DynamicFormSettings } from '@/types/DynamicFormSettings';
import type { FieldMetadata } from '@/types/FieldMetadata';
import type { InternalFieldMetadata } from '@/types/InternalFieldMetadata';
import { useField, useSubmitCount, useValidateField } from 'vee-validate';
import { computed, inject, ref, watch, watchEffect } from 'vue';
import DynamicFormItem from '@/components/DynamicFormItem.vue';
import { useFieldArrayExtended } from '@/core/useFieldArrayExtended';
import { useIsValidationSuppressed } from '@/core/useIsValidationSuppressed';
import { dynamicFormSettingsKey } from '@/types/DynamicFormSettings';
import { createValidation } from '@/utils/createValidation';
import { normalizePath } from '@/utils/normalizePath';
import { overridePath } from '@/utils/overridePath';
import { splitToValidationFunctions } from '@/utils/splitValidationFunctions';

// #region Interfaces
export interface Emit {
  /** Emitted whenever array values change (item added, removed, or updated); payload is the full array value. */
  (e: 'update:modelValue', value: unknown): void
  /** Bubbled up from child `DynamicFormItem` instances; carries the updated computed field metadata. */
  (e: 'update:computedField', field: InternalFieldMetadata<FieldMetadata>): void
}
type Props = DynamicFormItemProps<InternalMetadata>;
// #endregion

// #region Props, Emits and inject
// skipValidationOverride defaults to undefined explicitly: Vue casts an absent optional boolean
// prop to `false` unless it has an explicit default, which would collapse the undefined/false
// distinction this cascade depends on ("inherit" vs "opt out").
const { fieldMetadata, pathOverride, minOccursOverride, maxOccursOverride, skipValidationOverride = undefined, partOfChoiceField } = defineProps<Props>();
const emits = defineEmits<Emit>();
const settings = inject<ComputedRef<DynamicFormSettings>>(dynamicFormSettingsKey);
// #endregion

// #region Internal tracking
// Plain variables (not reactive) to avoid triggering renders when measuring analytics.
// eslint-disable-next-line prefer-const
let _analytics_renderCount = 0;
let _analytics_constructValidationCount = 0;
let _analytics_fieldChangedCount = 0;
// #endregion

// #region Computed state

// --- Path ---

const field = computed(() => {
  _analytics_fieldChangedCount++;
  return fieldMetadata;
});

const path = computed(() => {
  if (!field.value?.path)
    return '';

  return overridePath(field.value.path, pathOverride);
});

const normalizedPath = computed(() => normalizePath(path.value));

// --- Vee-Validate field array ---

const validate = useValidateField(normalizedPath);
const { remove, push, fields, update, values, replace } = useFieldArrayExtended(normalizedPath);
const isValidationSuppressed = useIsValidationSuppressed(normalizedPath);

// --- Occurrence limits ---

// minOccurs determines how many items must exist at minimum.
const minOccurs = computed(() =>
  minOccursOverride !== undefined
    ? minOccursOverride
    : (field.value?.minOccurs ?? 1),
);

// maxOccurs determines how many items may exist at maximum.
const maxOccurs = computed(() =>
  maxOccursOverride !== undefined
    ? maxOccursOverride
    : (field.value?.maxOccurs ?? 1),
);

const disabled = computed(() => maxOccurs.value === 0);
const required = computed(() => minOccurs.value >= 1 && !disabled.value);

// Each individual array item is rendered as a single-occurrence field, not another array.
const _maxOccursOverride = computed(() =>
  maxOccurs.value === 0 ? 0 : 1,
);

// Same nearest-explicit-value cascade as DynamicFormItem.vue: this array's own explicit value
// wins, else the threaded ancestor override, else the form-wide default. `field` here is the
// owning DynamicFormItem's own computedField, so a computedProps-driven value is observed too.
const effectiveSkipValidation = computed(() =>
  field.value?.skipValidation ?? skipValidationOverride ?? settings?.value?.skipValidation ?? false,
);

// Threaded to each item, mirroring skipValidationOverrideForDescendants in DynamicFormItem.vue.
const _skipValidationOverride = computed(() =>
  field.value?.skipValidation ?? skipValidationOverride,
);

const _canAddItems = computed(() => maxOccurs.value > fields.value?.length);
const _canRemoveItems = computed(() => {
  // Choice-field children can be removed down to 0.
  if (partOfChoiceField)
    return fields.value?.length > 0;

  // Or when we choose to not automatically add items
  if (field.value?.autoAddMinOccurs === false)
    return fields.value?.length > 0;

  // Otherwise, keep at least minOccurs items and never go below 1.
  return fields.value?.length > minOccurs.value && fields.value?.length > 1;
});

// --- Validation ---

// Validation is built as a computed (not watchEffect) because there is no circular dependency
// to break here — the array field does not depend on its own validation value.
const combinedValidation = computed<GenericValidateFunction[]>(() => {
  _analytics_constructValidationCount++;

  // "Not validated, period": suppresses xsd_minOccurs and xsd_maxOccurs alike.
  if (effectiveSkipValidation.value)
    return [];

  const _validations: GenericValidateFunction[] = [];
  const _messages = settings?.value?.messages;

  if (required.value)
    _validations.push(createValidation('xsd_minOccurs', minOccurs.value, _messages?.minOccurs));

  // Skipped for malformed metadata (minOccurs > maxOccurs): auto-add fills to minOccurs and
  // removal is blocked below it, so the rule could never be satisfied and would brick the form.
  // Such metadata stays silently tolerated, as it always was.
  if (!disabled.value && maxOccurs.value >= minOccurs.value)
    _validations.push(createValidation('xsd_maxOccurs', maxOccurs.value, _messages?.maxOccurs));

  if (field.value?.validation)
    _validations.push(...splitToValidationFunctions(field.value?.validation));

  return _validations;
});

// Kept as its own binding, read from live (rather than destructuring its validate up front), so
// the array's own meta.valid stays reachable and its field-level validate (distinct from the
// zero-argument validate above, and the one that accepts { mode: 'silent' }) keeps resolving
// through this same object even if it is ever replaced on the instance.
const arrayField = useField(normalizedPath, combinedValidation, {
  ...(field.value?.fieldOptions ?? {}),
  validateOnValueUpdate: false, // validation timing is owned by this component
});
const { label, errors, errorMessage, handleBlur } = arrayField;
const fieldContext: LimitedFieldContext = { label, errors, errorMessage, value: values };

// Delay validation until after the first real value is set — empty placeholder items
// (added to satisfy minOccurs) should not trigger errors before the user has interacted.
const submitCount = useSubmitCount();
const firstValueSet = ref(false);
const shouldValidateOnValueUpdate = computed(() => {
  if (!firstValueSet.value)
    return;

  const validateOnValueUpdateAfterSubmit = settings?.value?.validateOnValueUpdateAfterSubmit === true
    ? (submitCount.value > 0 && settings?.value?.validateOnValueUpdateAfterSubmit)
    : undefined;

  const validateWhenInError = settings?.value?.validateWhenInError && fieldContext?.errors.value?.length > 0
    ? true
    : undefined;

  // Priority: field-level option → in-error state → after-submit setting → global setting
  return field.value?.fieldOptions?.validateOnValueUpdate
    ?? validateWhenInError
    ?? validateOnValueUpdateAfterSubmit
    ?? settings?.value?.validateOnValueUpdate;
});

// #endregion

// #region Watchers and lifecycle events

watch(
  values,
  (v) => {
    // Skipped while a programmatic write that asked not to validate is flushing: a
    // resetForm/resetField (its value change would write the just-cleared errors back)
    // or a setFieldValue/setValues call with shouldValidate: false.
    if (!isValidationSuppressed()) {
      if (shouldValidateOnValueUpdate.value) {
        validate();
      }
      else {
        // Keeps the array's own meta.valid live on every add/remove/value change even when
        // validateOnValueUpdate is off: this field has no fieldContext in DynamicFormItem (it is
        // a stub there), so nothing else refreshes its validity once the mount-time check has
        // run. The full validate above already refreshes meta.valid, so only one of the two runs.
        arrayField.validate({ mode: 'silent' });
      }
    }
    emits('update:modelValue', v);
  },
  { immediate: true },
);

// Auto-add empty placeholder items to satisfy minOccurs.
// Skipped for choice-field children — the choice manages their count.
// Skipped when autoAddMinOccurs is explicitly set to false.
watchEffect(() => {
  if (partOfChoiceField)
    return;

  if (field.value?.autoAddMinOccurs === false)
    return;

  if (fields.value?.length < 1 || fields.value?.length < minOccurs.value) {
    _addItem();
  }
});

// #endregion

// #region Methods

function _addItem() {
  push(null); // empty placeholder
  emits('update:modelValue', values.value);
}

function _removeItem(index?: number) {
  if (_canRemoveItems.value) {
    remove(index ?? fields.value.length - 1);
  }
  else {
    // Below the allowed minimum — clear the item instead of removing it.
    replace(values.value?.map((x, i) => i === index ? null : x));
  }

  emits('update:modelValue', values.value);
}

function guardAndNotifyItemUpdate(value: any, index: number) {
  if (!firstValueSet.value) {
    // Now that a real value exists, enable validation going forward.
    firstValueSet.value = true;
    if (shouldValidateOnValueUpdate.value && !isValidationSuppressed()) {
      validate();
    }
  }

  // Workaround: when an array item has attributes, the complexType wrapper may retain
  // attribute values even after the main value is cleared. This causes checkTreeHasValue()
  // to return true and bypasses required validation. Explicitly calling update() with undefined
  // ensures vee-validate clears the entry and required validation can fire correctly.
  if (value === undefined && index >= 0) {
    update(index, undefined);
  }

  emits('update:modelValue', values.value);
};

// #endregion
</script>

<template>
  <div v-if="settings?.analytics" v-show="false">
    <span :data-testid="`${path}-analytics-render-count`">{{
      ++_analytics_renderCount
    }}</span>
  </div>
  <component
    :is="template"
    :type="`${fieldMetadata.type}-array`"
    :fieldMetadata
    :fieldContext
    :slotProps
    :settings
    :required
    :disabled
    :index
    :canAddItems="_canAddItems"
    :canRemoveItems="_canRemoveItems"
    :addItem="_addItem"
    :removeItem="_removeItem"
  >
    <template #default="slotProps">
      <DynamicFormItem
        v-for="({ key }, arrayIndex) in fields ?? []"
        :key="key"
        :fieldMetadata
        :pathOverride="`${path}[${arrayIndex}]`"
        :index="arrayIndex"
        :template="template"
        :slotProps
        :maxOccursOverride="_maxOccursOverride"
        :skipValidationOverride="_skipValidationOverride"
        :canAddItems="_canAddItems"
        :canRemoveItems="_canRemoveItems"
        :addItem="_addItem"
        :removeItem="() => _removeItem(arrayIndex)"
        partOfArrayField
        isArrayOverride="single"

        @update:modelValue="guardAndNotifyItemUpdate($event, arrayIndex)"
        @update:computedField="emits('update:computedField', $event)"
        @blur="handleBlur"
      />
    </template>
  </component>
</template>
