<script setup lang="ts">
import type { Metadata } from './AdvancedForm.vue';
import { useDynamicForm } from '@bach.software/vue-dynamic-form';
import AdvancedForm from './AdvancedForm.vue';

// #region metadata
const metadata: Metadata[] = [
  {
    name: 'employee',
    type: 'heading',
    fieldOptions: { label: 'Edit team member' },
    description: 'Some fields are set by the system or locked by your role.',
    children: [
      // Editable, pristine: untouched, so it shows neither an error nor the valid border.
      { name: 'fullName', type: 'text', fieldOptions: { label: 'Full name' } },

      // Editable, invalid: fails its pattern restriction, and the demo marks it touched up
      // front so the error is visible without the reader having to interact first.
      {
        name: 'workEmail',
        type: 'email',
        fieldOptions: { label: 'Work email' },
        restriction: { pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' },
      },

      // Editable, valid: a real value plus showValidState below gives it the success border.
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

      // Readonly, system-assigned. skipValidation keeps it out of validation entirely.
      {
        name: 'employeeId',
        type: 'text',
        minOccurs: 0,
        readonly: true,
        skipValidation: true,
        fieldOptions: { label: 'Employee ID' },
        description: 'Assigned by the system when the account was created.',
      },

      // Readonly date, shown locale-formatted (en-US by default; follows the active pack otherwise).
      {
        name: 'startDate',
        type: 'date',
        minOccurs: 0,
        readonly: true,
        skipValidation: true,
        fieldOptions: { label: 'Start date' },
        description: 'Set in the hiring record. Contact HR to change it.',
      },

      // Disabled: unavailable until an approval workflow unlocks it. Greyed out, not readonly.
      {
        name: 'accessLevel',
        type: 'select',
        minOccurs: 0,
        disabled: true,
        skipValidation: true,
        fieldOptions: { label: 'Access level' },
        description: 'Unlocks once the role change is approved.',
        options: [{ key: 'standard', value: 'Standard' }],
      },

      // Disabled toggle: only an administrator can flip it.
      {
        name: 'accountSuspended',
        type: 'checkbox',
        minOccurs: 0,
        disabled: true,
        skipValidation: true,
        fieldOptions: { label: 'Account suspended' },
        description: 'Only an administrator can change this.',
      },
    ],
  },
];
// #endregion metadata

// validateOnMount shows the work email error and the role field's valid state right away,
// without requiring the reader to interact with the demo first.
useDynamicForm({
  validateOnMount: true,
  initialTouched: { 'employee.role': true },
  initialValues: {
    employee: {
      fullName: 'Amelia Hartman',
      workEmail: 'amelia.hartman@',
      role: 'manager',
      employeeId: 'EMP-20471',
      startDate: '2026-03-02',
      accessLevel: 'standard',
      accountSuspended: true,
    },
  },
});
</script>

<template>
  <div class="form-demo flex flex-col gap-6 max-w-3xl mx-auto">
    <AdvancedForm :metadata :settings="{ showValidState: true }" />
  </div>
</template>
