<script setup lang="ts">
import type { MaybeRefOrGetter } from 'vue';
import type { GridColumnCount, Responsive } from '@/metadata';
import { computed } from 'vue';
import AppButton from '@/AppButton.vue';
import { gridColumnsClasses, gridItemClasses } from '@/gridClasses';
import { interpolatePackText } from '@/languagePack';
import StarterIcon from '@/StarterIcon.vue';

interface Props {
  index: number
  /** Overrides the badge/aria-label number; falls back to `index + 1` when omitted. */
  displayNumber?: number
  title?: MaybeRefOrGetter<string | undefined>
  placeholderTitle?: string
  canRemove?: boolean
  removeButtonText?: string
  /** Aria label of the remove button; `{number}` is replaced by the item number. */
  removeAriaLabel?: string
  dataTestid?: string
  /** Column count of the children grid; the `columns` field property. */
  columns?: Responsive<GridColumnCount>
  /** Parent-grid columns this card spans; the `colSpan` field property. */
  colSpan?: Responsive<GridColumnCount | 'full'>
  /** Parent-grid column line this card starts on; the `colStart` field property. */
  colStart?: Responsive<GridColumnCount>
  /** Hides the remove button entirely: this occurrence is a read-only row, not a removable item. */
  readonly?: boolean
}

const {
  index,
  displayNumber,
  title = '',
  placeholderTitle = 'New item',
  canRemove = true,
  removeButtonText = 'Remove',
  removeAriaLabel = 'Remove item {number}',
} = defineProps<Props>();

defineEmits<{
  remove: []
}>();

const removeLabel = computed(() =>
  interpolatePackText(removeAriaLabel, { number: String(displayNumber ?? index + 1) }));
</script>

<template>
  <article :data-testid="dataTestid" class="sft-repeater sft-span-full" :class="gridItemClasses(colSpan, colStart)">
    <header class="sft-repeater-header">
      <div class="sft-repeater-title-group">
        <span class="sft-repeater-badge">
          {{ displayNumber ?? index + 1 }}
        </span>
        <p class="sft-repeater-title">
          {{ title || placeholderTitle }}
        </p>
      </div>
      <AppButton
        v-if="!readonly"
        variant="danger-light"
        :disabled="!canRemove"
        :dataTestid="dataTestid ? `${dataTestid}-remove-button` : undefined"
        :aria-label="removeLabel"
        @click="$emit('remove')"
      >
        <StarterIcon name="trash" />
        {{ removeButtonText }}
      </AppButton>
    </header>
    <div class="sft-grid" :class="gridColumnsClasses(columns)">
      <slot />
    </div>
  </article>
</template>
