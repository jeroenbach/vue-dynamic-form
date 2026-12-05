<script lang="ts" setup>
import AppButton from '@/AppButton.vue';
import StarterIcon from '@/StarterIcon.vue';

/** A card that lists label/value pairs for review, with an edit button. Used by the wizard's summary page. */
export interface Props {
  /** Heading of the card. */
  title: string
  /** The label/value pairs to show, e.g. `[['Name', 'Ada'], ['Email', 'ada@example.com']]`. An empty value renders as "—". */
  rows: [label: string, value: string][]
  /** Label of the edit button. Defaults to "Edit". */
  editButtonText?: string
  /** Value of the `data-testid` attribute, for finding the card in tests. */
  dataTestid?: string
}

const { editButtonText = 'Edit' } = defineProps<Props>();
defineEmits<{
  /** Fired when the edit button is clicked, e.g. to jump back to the matching wizard page. */
  edit: []
}>();
</script>

<template>
  <div :data-testid="dataTestid" class="sft-review-group">
    <header class="sft-review-header">
      <p class="sft-review-title">
        {{ title }}
      </p>
      <AppButton variant="danger-light" :dataTestid="dataTestid ? `${dataTestid}-edit-button` : undefined" @click="$emit('edit')">
        <StarterIcon name="pencil" :size="13" />
        {{ editButtonText }}
      </AppButton>
    </header>
    <dl class="sft-review-list">
      <div v-for="[k, v] in rows" :key="k" class="sft-review-row">
        <dt class="sft-review-key">
          {{ k }}
        </dt>
        <dd class="sft-review-val">
          {{ v || '—' }}
        </dd>
      </div>
    </dl>
  </div>
</template>
