<script lang="ts" setup>
import type { Props as SectionCardProps } from '@/SectionCard.vue';
import AppButton from '@/AppButton.vue';
import SectionCard from '@/SectionCard.vue';
import StarterIcon from '@/StarterIcon.vue';

export interface Props extends /* @vue-ignore */ SectionCardProps {
  canAddItems?: boolean
  itemsCount?: number
  itemsName?: string
  itemsNamePlural?: string
  noItemsMessage?: string
  /** Empty-state title. Defaults to "No {itemsNamePlural} added yet". */
  noItemsTitle?: string
  /** Label of the footer add button. Defaults to "Add {itemsName}". */
  addButtonText?: string
  /** Label of the empty-state add button. Defaults to "Add a {itemsName}". */
  addFirstButtonText?: string
  dataTestid?: string
  /**
   * Wraps occurrences in `.sft-readonly-items` with no add/remove affordance; an empty
   * collection shows the `—` placeholder instead of the editable empty-state card.
   */
  readonly?: boolean
}

defineProps<Props>();
defineEmits<{ addItem: [] }>();
</script>

<template>
  <SectionCard
    v-bind="$props"
    :tag="`${itemsCount} ${itemsCount === 1 ? (itemsName ?? 'item') : (itemsNamePlural ?? 'items')}`"
  >
    <template #default>
      <p v-if="readonly && itemsCount === 0" class="sft-readonly-value is-empty sft-span-full">
        —
      </p>
      <div v-else-if="readonly" class="sft-readonly-items sft-span-full">
        <slot />
      </div>
      <div v-else-if="itemsCount === 0" class="sft-span-full sft-empty">
        <StarterIcon class="sft-empty-icon" name="grid" :size="32" />
        <p class="sft-empty-title">
          {{ noItemsTitle ?? `No ${itemsNamePlural ?? 'items'} added yet` }}
        </p>
        <p v-if="noItemsMessage" class="sft-empty-hint">
          {{ noItemsMessage }}
        </p>
        <AppButton variant="primary" :dataTestid="dataTestid ? `${dataTestid}-add-button` : undefined" @click="$emit('addItem')">
          <StarterIcon name="plus" />
          {{ addFirstButtonText ?? `Add a ${itemsName ?? 'item'}` }}
        </AppButton>
      </div>
      <slot v-else />
    </template>
    <template v-if="!readonly" #footer>
      <div class="sft-array-footer">
        <AppButton :disabled="!canAddItems" :dataTestid="dataTestid ? `${dataTestid}-add-button` : undefined" @click="$emit('addItem')">
          <StarterIcon name="plus" />
          <slot name="add-label">
            {{ addButtonText ?? `Add ${itemsName ?? 'item'}` }}
          </slot>
        </AppButton>
      </div>
    </template>
  </SectionCard>
</template>
