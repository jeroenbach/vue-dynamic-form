<script lang="ts" setup>
import { ref } from 'vue';
import AppButton from '@/AppButton.vue';
import SectionCard from '@/SectionCard.vue';
import StarterIcon from '@/StarterIcon.vue';

/** One step in the "what happens next" timeline of the success screen. */
export interface TimelineItem {
  /** Unique key of this step. */
  id: string
  /** Text of this step. */
  label: string
  /** `'done'` shows a check mark, `'pending'` a spinner. */
  status: 'done' | 'pending'
}

/** The screen shown after a successful submit: a check badge, reference code, optional timeline, and a restart button. */
export interface Props {
  /** Main heading, e.g. "Thank you!". */
  title?: string
  /** Reference code of the submission, shown under the heading. */
  referenceCode?: string
  /** Label in front of the reference code. Defaults to "Reference". */
  referenceLabel?: string
  /** Heading above the timeline. */
  timelineTitle?: string
  /** "What happens next" steps. Without them no timeline is shown. */
  timeline?: TimelineItem[]
  /** The submitted values as a JSON string, viewable behind a toggle. Without it no toggle is shown. */
  submittedJson?: string
  /** Label of the toggle while the JSON is hidden. Defaults to "View submitted JSON". */
  viewJsonText?: string
  /** Label of the toggle while the JSON is visible. Defaults to "Hide submitted JSON". */
  hideJsonText?: string
  /** Label of the restart button. Defaults to "Start a new onboarding". */
  resetButtonText?: string
  /** Value of the `data-testid` attribute, for finding the screen in tests. */
  dataTestid?: string
}

const {
  referenceLabel = 'Reference',
  viewJsonText = 'View submitted JSON',
  hideJsonText = 'Hide submitted JSON',
  resetButtonText = 'Start a new onboarding',
} = defineProps<Props>();
defineEmits<{
  /** Fired when the restart button is clicked, e.g. to reset the form and start over. */
  reset: []
}>();

const showJson = ref(false);
</script>

<template>
  <SectionCard :dataTestid="dataTestid">
    <div class="sft-success-hero">
      <div class="sft-success-badge">
        <StarterIcon name="check" :size="32" />
      </div>
      <h2 class="sft-success-title">
        {{ title }}
      </h2>
      <p class="sft-success-ref">
        {{ referenceLabel }}
        <code>{{ referenceCode }}</code>
      </p>
    </div>

    <div v-if="timeline?.length" class="sft-timeline">
      <p class="sft-timeline-title">
        {{ timelineTitle }}
      </p>
      <ul>
        <li v-for="item in timeline" :key="item.id" :class="{ 'is-pending': item.status === 'pending' }">
          <span class="sft-timeline-dot" :class="item.status === 'done' ? 'is-done' : 'is-pending'">
            <StarterIcon v-if="item.status === 'done'" name="checkCircle" :size="20" />
            <StarterIcon v-else name="loader" :size="18" class="sft-spin" />
          </span>
          <span>{{ item.label }}</span>
        </li>
      </ul>
    </div>

    <div class="sft-success-actions">
      <AppButton variant="ghost" :dataTestid="dataTestid ? `${dataTestid}-toggle-json-button` : undefined" @click="showJson = !showJson">
        <span class="sft-json-chevron" :class="{ 'is-open': showJson }">
          <StarterIcon name="chevronRight" :size="14" />
        </span>
        {{ showJson ? hideJsonText : viewJsonText }}
      </AppButton>
      <AppButton variant="primary" :dataTestid="dataTestid ? `${dataTestid}-reset-button` : undefined" @click="$emit('reset')">
        <StarterIcon name="refreshCw" />
        {{ resetButtonText }}
      </AppButton>
    </div>
    <Transition name="sft-reveal">
      <pre v-if="showJson" class="sft-span-full sft-json">{{ submittedJson }}</pre>
    </Transition>
  </SectionCard>
</template>
