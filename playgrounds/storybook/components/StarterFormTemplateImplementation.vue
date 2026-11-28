<script lang="ts" setup>
import { StarterFormTemplate } from '@bach.software/vue-dynamic-form-starter';
import IconOverrideGlyph from './IconOverrideGlyph.vue';
</script>

<template>
  <StarterFormTemplate>
    <!-- Hands the engine's field render to the built-in chrome. -->
    <template #input="s">
      <slot v-bind="s" />
    </template>

    <!-- Swaps every Lucide glyph for a visibly distinct solid square, proving the #icon slot reaches every glyph site. -->
    <template #icon="{ name, size }">
      <IconOverrideGlyph :name="name" :size="size" />
    </template>
  </StarterFormTemplate>
</template>
