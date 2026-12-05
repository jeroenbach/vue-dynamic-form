<script lang="ts" setup>
import type { ChoiceOption } from '@/ChoiceSectionCard.vue';
import type { Props as SectionCardProps } from '@/SectionCard.vue';
import { computed } from 'vue';
import AppButton from '@/AppButton.vue';
import { interpolatePackText } from '@/languagePack';
import SectionCard from '@/SectionCard.vue';
import StarterIcon from '@/StarterIcon.vue';

/**
 * Section card for a repeatable (`maxOccurs > 1`) choice: one Add button per branch, each
 * disabled once that branch's own limit or the choice's shared occurrence budget is exhausted.
 * The active occurrences themselves render in the default slot. Its single-select counterpart is
 * `ChoiceSectionCard` (click-to-select cards for `maxOccurs: 1` choices).
 */
export interface Props extends /* @vue-ignore */ SectionCardProps {
  /** The branches the user can add, one Add button each. */
  options?: ChoiceOption[]
  /** Value of the `data-testid` attribute, for finding the card in tests. */
  dataTestid?: string
  /** Adds one occurrence of a branch. */
  addChoiceOccurrence?: (branchKey: string) => void
  /** Per-branch "may add" guard, used to disable a branch's Add button. */
  canAddChoiceOccurrence?: (branchKey: string) => boolean
  /** Choice slots consumed so far, in choice-occurrence units. Renders as the card's count tag alongside maxOccurs. */
  usedChoiceOccurrences?: number
  /** The choice's own maxOccurs, shown as the total in the count tag. */
  maxOccurs?: number
  /** Label of a branch's add button; `{option}` is replaced by the branch title. */
  addButtonText?: string
  /** Helper text next to a disabled add button; `{option}` is replaced by the branch title. */
  limitReachedText?: string
  /** Hides the per-branch add bar and wraps occurrences in `.sft-readonly-items`. */
  readonly?: boolean
}

const {
  maxOccurs,
  usedChoiceOccurrences,
  canAddChoiceOccurrence,
  dataTestid,
  addButtonText = 'Add {option}',
  limitReachedText = 'The limit for {option} has been reached.',
} = defineProps<Props>();

const countTag = computed(() =>
  maxOccurs !== undefined ? `${usedChoiceOccurrences ?? 0} of ${maxOccurs}` : undefined);

function canAdd(value: string): boolean {
  return canAddChoiceOccurrence ? canAddChoiceOccurrence(value) : true;
}

function dataTestidFor(value: string): string | undefined {
  return dataTestid ? `${dataTestid}-add-${value}` : undefined;
}

function addOptionReasonId(value: string): string | undefined {
  return dataTestidFor(value) ? `${dataTestidFor(value)}-reason` : undefined;
}

function optionText(template: string, option: ChoiceOption): string {
  return interpolatePackText(template, { option: option.title ?? option.value });
}
</script>

<template>
  <SectionCard v-bind="$props" :tag="countTag">
    <!--
      A disabled button exposes its reason as visible helper text tied to it through
      aria-describedby, rather than only a title tooltip (not reliably announced by screen
      readers, nor reachable by keyboard).
    -->
    <div v-if="options?.length && !readonly" class="sft-choice-addbar">
      <div v-for="option in options" :key="option.value" class="sft-choice-addbar-item">
        <AppButton
          :disabled="!canAdd(option.value)"
          :dataTestid="dataTestidFor(option.value)"
          :aria-describedby="!canAdd(option.value) ? addOptionReasonId(option.value) : undefined"
          @click="addChoiceOccurrence?.(option.value)"
        >
          <StarterIcon name="plus" />
          {{ optionText(addButtonText, option) }}
        </AppButton>
        <p
          v-if="!canAdd(option.value)"
          :id="addOptionReasonId(option.value)"
          class="sft-choice-addbar-reason"
        >
          {{ optionText(limitReachedText, option) }}
        </p>
      </div>
    </div>

    <p v-if="readonly && !usedChoiceOccurrences" class="sft-readonly-value is-empty sft-span-full">
      —
    </p>
    <div v-else-if="readonly" class="sft-readonly-items sft-span-full">
      <slot />
    </div>
    <slot v-else />
  </SectionCard>
</template>
