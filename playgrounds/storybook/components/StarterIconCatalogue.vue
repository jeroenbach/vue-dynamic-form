<script lang="ts" setup>
import { StarterIcon, starterIconNames } from '@bach.software/vue-dynamic-form-starter';
import '@bach.software/vue-dynamic-form-starter/style.css';
</script>

<template>
  <section class="icon-grid">
    <div v-for="name in starterIconNames" :key="name" class="icon-cell">
      <StarterIcon :name="name" :size="24" />
      <span class="icon-name">{{ name }}</span>
    </div>
  </section>
</template>

<style scoped>
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 1.5rem;
  max-width: 56rem;
  margin: 2rem auto;
}

.icon-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.icon-name {
  font-size: 0.75rem;
}
</style>
