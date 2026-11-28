<script lang="ts" setup>
import { computed } from 'vue';

/**
 * The solid square glyph used by StarterFormTemplateImplementation to prove the #icon slot
 * override reaches every icon. Its own component instance, so each one can size itself with a
 * CSS custom property instead of an inline style.
 */
const { size } = defineProps<{
  name: string
  size: number
}>();

const sizePx = computed(() => `${size}px`);
</script>

<template>
  <span
    class="iconOverrideGlyph"
    data-testid="icon-override-glyph"
    :data-name="name"
  />
</template>

<style scoped>
.iconOverrideGlyph {
  display: inline-block;
  width: v-bind(sizePx);
  height: v-bind(sizePx);
  background-color: currentColor;
  border-radius: 2px;
}
</style>
