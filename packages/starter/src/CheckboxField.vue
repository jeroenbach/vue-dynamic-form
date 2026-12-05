<script lang="ts" setup>
import type { MaybeRefOrGetter } from 'vue';
import type { GridColumnCount, Responsive } from '@/metadata';
import type { ReadonlyDisplayValue } from '@/readonlyDisplay';
import ErrorMessage from '@/ErrorMessage.vue';
import { gridItemClasses } from '@/gridClasses';
import OptionalRequiredTag from '@/OptionalRequiredTag.vue';

export interface Props {
  label?: MaybeRefOrGetter<string | undefined>
  description?: string
  inputId?: string
  required?: boolean
  showRequiredOrOptional?: 'optional' | 'required'
  optionalText?: string
  disabled?: boolean
  errorMessage?: string
  dataTestid?: string
  /** Parent-grid columns this field spans; the `colSpan` field property. */
  colSpan?: Responsive<GridColumnCount | 'full'>
  /** Parent-grid column line this field starts on; the `colStart` field property. */
  colStart?: Responsive<GridColumnCount>
  /** Renders the Yes/No display value as plain text instead of the slotted switch. */
  readonly?: boolean
  readonlyValue?: ReadonlyDisplayValue
}

export interface Emits {
  (e: 'click'): void
}

defineProps<Props>();
const emits = defineEmits<Emits>();
</script>

<template>
  <div
    :data-testid="dataTestid"
    class="sft-switch-field"
    :class="[{ 'is-disabled': disabled, 'is-invalid': !!errorMessage }, gridItemClasses(colSpan, colStart)]"
  >
    <div class="sft-switch-field-text">
      <span v-if="readonly" :id="inputId ? `${inputId}-label` : undefined">
        <p class="sft-readonly-label">
          {{ label }}
        </p>
      </span>
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -- the slotted control (e.g. ToggleSwitch) is not a native labelable element, so this label's own click is the only way to relay "label was activated" to it; the slotted control still has its own keyboard handling. -->
      <label v-else :for="inputId" @click="emits('click')">
        <p class="sft-switch-field-label">
          {{ label }}
          <OptionalRequiredTag :required :showRequiredOrOptional :optionalText />
        </p>
      </label>
      <p v-if="description" :id="inputId ? `${inputId}-desc` : undefined" class="sft-switch-field-desc">
        {{ description }}
      </p>
      <ErrorMessage :id="errorMessage && inputId ? `${inputId}-error` : undefined" :errorMessage="errorMessage" :dataTestid="dataTestid" />
    </div>
    <p
      v-if="readonly"
      class="sft-readonly-value"
      :class="{ 'is-empty': readonlyValue?.isEmpty }"
      :aria-labelledby="inputId ? `${inputId}-label` : undefined"
    >
      {{ readonlyValue?.text }}
    </p>
    <slot v-else />
  </div>
</template>
