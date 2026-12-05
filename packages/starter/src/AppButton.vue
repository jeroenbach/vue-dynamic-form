<script lang="ts" setup>
import type { ButtonHTMLAttributes } from 'vue';
import { computed } from 'vue';

/** The starter's button. Shows `label` (or the default slot) in the chosen visual style. */
export interface Props extends /* @vue-ignore */ ButtonHTMLAttributes {
  /** Text shown on the button. Ignored when the default slot is used. */
  label?: string
  /** Visual style of the button. Defaults to `'default'`. */
  variant?: 'default' | 'danger' | 'danger-light' | 'primary' | 'ghost'
  /** Value of the `data-testid` attribute, for finding the button in tests. */
  dataTestid?: string
}

defineOptions({ inheritAttrs: false });

const { label = undefined, variant = 'default' } = defineProps<Props>();

const variantClass = computed(() => `sft-btn-${variant}`);
</script>

<template>
  <button
    type="button"
    v-bind="$attrs"
    :data-testid="dataTestid"
    class="sft-btn"
    :class="variantClass"
  >
    <slot>
      {{ label }}
    </slot>
  </button>
</template>
