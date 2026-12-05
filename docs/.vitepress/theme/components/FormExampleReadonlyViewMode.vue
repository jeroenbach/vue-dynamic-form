<script setup lang="ts">
import type { Metadata } from './AdvancedForm.vue';
import { useDynamicForm } from '@bach.software/vue-dynamic-form';
import AdvancedForm from './AdvancedForm.vue';

// File is a Node global from version 20 on, but guard it anyway so this component never throws
// during the docs site's server-side render on an older runtime.
const contract = typeof File !== 'undefined' ? new File(['contract'], 'amelia-hartman-contract.pdf') : undefined;

// #region metadata
const metadata: Metadata[] = [
  {
    name: 'record',
    type: 'heading',
    fieldOptions: { label: 'Team member record' },
    description: 'Submitted on 24 Nov 2026. Read-only, cannot be edited here.',
    children: [
      { name: 'fullName', type: 'text', fieldOptions: { label: 'Full name' } },
      { name: 'workEmail', type: 'email', fieldOptions: { label: 'Work email' } },
      {
        name: 'role',
        type: 'select',
        fieldOptions: { label: 'Role' },
        description: 'Determines the default access level.',
        options: [
          { key: 'manager', value: 'Engineering manager' },
          { key: 'engineer', value: 'Software engineer' },
          { key: 'designer', value: 'Product designer' },
        ],
      },
      {
        name: 'employmentType',
        type: 'radio',
        fieldOptions: { label: 'Employment type' },
        options: [{ key: 'full', value: 'Full time' }, { key: 'part', value: 'Part time' }],
      },
      { name: 'startDate', type: 'date', fieldOptions: { label: 'Start date' } },
      { name: 'lastReviewAt', type: 'datetime-local', fieldOptions: { label: 'Last performance review' } },
      { name: 'middleName', type: 'text', minOccurs: 0, fieldOptions: { label: 'Middle name' } },
      { name: 'bio', type: 'textarea', fieldOptions: { label: 'Short bio' } },
      { name: 'newsletter', type: 'checkbox', fieldOptions: { label: 'Receives newsletter' } },
      { name: 'contract', type: 'file', fieldOptions: { label: 'Signed contract' } },
      {
        name: 'temporaryAccessCode',
        type: 'password',
        fieldOptions: { label: 'Temporary access code' },
        description: 'Issued for first login. Masked here, the same as in the editable control.',
      },
      // A single explicit choice: only the selected branch renders, as plain text, with the
      // selected branch's own label replacing the picker cards.
      {
        name: 'preferredContact',
        type: 'heading',
        fieldOptions: { label: 'Preferred contact method' },
        explicitChoiceSelection: true,
        choicePicker: { show: true },
        choice: [
          { name: 'email', type: 'email', fieldOptions: { label: 'Email' } },
          { name: 'phone', type: 'tel', fieldOptions: { label: 'Phone' } },
        ],
      },
      // A small repeatable section: each occurrence is a read-only row, with no add/remove affordance.
      {
        name: 'certifications',
        type: 'heading',
        fieldOptions: { label: 'Certifications' },
        minOccurs: 1,
        maxOccurs: 3,
        children: [
          { name: 'title', type: 'text', fieldOptions: { label: 'Title' } },
          { name: 'issuedOn', type: 'date', fieldOptions: { label: 'Issued on' } },
        ],
      },
    ],
  },
];
// #endregion metadata

// #region settings
const settings = { readonly: true, skipValidation: true };
// #endregion settings

// The whole-form view recipe: readonly turns every field into plain text, skipValidation
// makes sure the page stays submittable even though nothing here can be fixed by the reader.
useDynamicForm({
  initialValues: {
    record: {
      fullName: 'Amelia Hartman',
      workEmail: 'amelia.hartman@northwind.co',
      role: 'manager',
      employmentType: 'full',
      startDate: '2026-03-02',
      lastReviewAt: '2026-01-15T09:30',
      middleName: undefined,
      bio: 'Joined Northwind in 2021. Leads the billing platform team.\nPreviously built payment tooling at two fintech startups.',
      newsletter: true,
      contract,
      temporaryAccessCode: 'first-login-temp-code',
      preferredContact: { phone: '+1 415 555 0187' },
      certifications: [
        { title: 'AWS Certified Solutions Architect', issuedOn: '2024-05-14' },
        { title: 'Project Management Professional', issuedOn: '2022-09-01' },
      ],
    },
  },
});
</script>

<template>
  <div class="form-demo flex flex-col gap-6 max-w-3xl mx-auto">
    <AdvancedForm :metadata :settings />
  </div>
</template>
