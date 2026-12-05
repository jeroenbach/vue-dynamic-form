<script setup lang="ts">
import type { Metadata } from './AdvancedForm.vue';
import { useDynamicForm } from '@bach.software/vue-dynamic-form';
import AdvancedForm from './AdvancedForm.vue';

// #region metadata
const metadata: Metadata[] = [
  {
    name: 'record',
    type: 'heading',
    fieldOptions: { label: 'Team member details' },
    description: 'All fields editable.',
    children: [
      { name: 'fullName', type: 'text', fieldOptions: { label: 'Full name' } },
      { name: 'workEmail', type: 'email', fieldOptions: { label: 'Work email' } },
      {
        name: 'role',
        type: 'select',
        fieldOptions: { label: 'Role' },
        options: [
          { key: 'manager', value: 'Engineering manager' },
          { key: 'engineer', value: 'Software engineer' },
          { key: 'designer', value: 'Product designer' },
        ],
      },
      { name: 'startDate', type: 'date', fieldOptions: { label: 'Start date' } },
    ],
  },
];
// #endregion metadata

// Today's baseline rendering, shown only for contrast with the readonly sections.
useDynamicForm({
  initialValues: {
    record: {
      fullName: 'Amelia Hartman',
      workEmail: 'amelia.hartman@northwind.co',
      role: 'manager',
      startDate: '2026-03-02',
    },
  },
});
</script>

<template>
  <div class="form-demo flex flex-col gap-6 max-w-3xl mx-auto">
    <AdvancedForm :metadata />
  </div>
</template>
