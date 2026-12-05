<!-- #region client-onboarding-planner-example -->
<script setup lang="ts">
import type { ReviewGroupProps, TimelineItem } from '@bach.software/vue-dynamic-form-starter';
import type { Metadata } from './AdvancedForm.vue';
import { removeNullValues, useDynamicForm } from '@bach.software/vue-dynamic-form';
import { enStarterPack, SubmissionSuccess } from '@bach.software/vue-dynamic-form-starter';
import { computed, onMounted, ref, watch } from 'vue';
import AdvancedForm from './AdvancedForm.vue';

// #region shared-types
export interface SelectOption {
  key: string
  value: string
}

export interface OptionStore {
  industry: SelectOption[]
  teamSize: SelectOption[]
  role: SelectOption[]
  trainingFormat: SelectOption[]
}

export type OptionName = keyof OptionStore;

export type LaunchApproach = 'selfServe' | 'guidedRollout';

export interface LoadOptionsParams {
  industry?: string
}

export interface ClientOnboardingPlannerValues {
  company?: {
    companyName?: string
    industry?: string
    teamSize?: string
    requiresMigration?: boolean
    migrationDeadline?: string
  }
  projectContacts?: {
    fullName?: string
    email?: string
    role?: string
  }[]
  launchApproach?: {
    selfServe?: {
      goLiveDate?: string
      internalOwner?: string
    }
    guidedRollout?: {
      kickoffDate?: string
      needsTraining?: boolean
      trainingFormat?: string
    }
  }
  systems?: {
    saasTool?: {
      systemName?: string
      purpose?: string
      order?: number
    }[]
    apiEndpoint?: {
      url?: string
      purpose?: string
      order?: number
    }[]
  }
}
// #endregion shared-types

// #region Props & Emits
const { optionStore } = defineProps<{
  optionStore: OptionStore
}>();

const emit = defineEmits<{
  loadOptions: [optionName: OptionName, params?: LoadOptionsParams]
}>();
// #endregion Props & Emits

// #region local-state
const { values, meta, useFieldValue, handleSubmit, resetForm } = useDynamicForm<ClientOnboardingPlannerValues>({ keepValuesOnUnmount: true });

const formName = 'Client Onboarding';
const industryValue = useFieldValue('company.industry');
const submitted = ref<ClientOnboardingPlannerValues | undefined>(undefined);

/**
 * Emits an option-loading request.
 */
function requestOptions(optionName: OptionName, params?: LoadOptionsParams) {
  emit('loadOptions', optionName, params);
}

onMounted(() => {
  requestOptions('industry');
  requestOptions('role');
  requestOptions('trainingFormat');
});

const requiresMigration = computed(() =>
  Boolean(values?.company?.requiresMigration),
);

const needsTraining = computed(() =>
  Boolean(values?.launchApproach?.guidedRollout?.needsTraining),
);

// Derived from the submitted-data-shaped `values`, not engine-internal selection state (no
// composable-level read access to the current choice selection exists). By the time the summary
// page reads this, the active branch's own required field is populated (xsd_choiceMinOccurs plus
// the branch's own required fields must pass before the wizard lets the user reach this page), so
// checking that leaf directly is unambiguous: it does not need to know about the mid-selection,
// not-yet-filled-in state the engine tracks for `activeChoiceOccurrences`.
const currentLaunchApproach = computed<LaunchApproach | undefined>(() => {
  if (values?.launchApproach?.selfServe?.goLiveDate)
    return 'selfServe';
  if (values?.launchApproach?.guidedRollout?.kickoffDate)
    return 'guidedRollout';
  return undefined;
});

const industryLabel = computed(() =>
  optionStore.industry.find(o => o.key === industryValue.value)?.value,
);
// #endregion local-state

// #region validation
function dateValidation(value: unknown) {
  if (!value)
    return true;
  return /^(?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])\/\d{4}$/.test(String(value)) || 'Please enter a valid date (dd/mm/yyyy)';
}
// #endregion validation

// #region summary information
const wizardSummary = computed<ReviewGroupProps[]>(() => {
  const launchRows = (): ReviewGroupProps['rows'] => {
    if (currentLaunchApproach.value === 'selfServe') {
      return [
        ['Approach', 'Self-serve launch'],
        ['Go-live date', values?.launchApproach?.selfServe?.goLiveDate || '—'],
        ['Client-side owner', values?.launchApproach?.selfServe?.internalOwner || '—'],
      ];
    }
    if (currentLaunchApproach.value === 'guidedRollout') {
      return [
        ['Approach', 'Guided rollout'],
        ['Kickoff', values?.launchApproach?.guidedRollout?.kickoffDate || '—'],
        ['Training', values?.launchApproach?.guidedRollout?.needsTraining ? (values?.launchApproach?.guidedRollout?.trainingFormat || 'Yes') : 'Not included'],
      ];
    }
    return [['Approach', 'Not chosen']];
  };

  // Both branches collapse into one list sorted on the `order` the engine wrote at add time
  // (preserveOrder), so the summary shows the systems in the sequence they were added.
  const systemRows = (): ReviewGroupProps['rows'] => {
    const systems = [
      ...(values?.systems?.saasTool ?? []).map(s => ({
        order: s.order ?? 0,
        text: `${s.systemName || 'Unnamed tool'}${s.purpose ? ` (${s.purpose})` : ''}`,
      })),
      ...(values?.systems?.apiEndpoint ?? []).map(s => ({
        order: s.order ?? 0,
        text: `${s.url || 'Unnamed API'}${s.purpose ? ` (${s.purpose})` : ''}`,
      })),
    ].sort((a, b) => a.order - b.order);

    return systems.length === 0
      ? [['Systems', 'None']]
      : systems.map((s, i): [string, string] => [`System ${i + 1}`, s.text]);
  };

  const dataMigrationLabel = (): string => {
    if (!values?.company?.requiresMigration)
      return 'No';
    if (!values?.company?.migrationDeadline)
      return 'Yes';
    return `Yes (by ${values.company.migrationDeadline})`;
  };

  return [
    {
      title: 'Company',
      rows: [
        ['Company name', values?.company?.companyName || '—'],
        ['Industry', industryLabel.value || '—'],
        ['Team size', values?.company?.teamSize || '—'],
        ['Data migration', dataMigrationLabel()],
      ],
    },
    {
      title: 'Systems',
      rows: systemRows(),
    },
    {
      title: 'Contacts',
      rows: (values?.projectContacts?.length ?? 0) === 0
        ? [['Contacts', '—']]
        : values!.projectContacts!.map((c, i): [string, string] => [
            `Contact ${i + 1}`,
            [c.fullName || '—', c.role, c.email].filter(Boolean).join(' · '),
          ]),
    },
    {
      title: 'Launch approach',
      rows: launchRows(),
    },
  ];
});
// #endregion summary information

// #region metadata
const metadata: Metadata[] = [
  {
    name: 'wizard',
    path: '',
    wizard: true,
    fieldOptions: { label: formName },
    description: 'New client setup',
    children: [
      {
        name: 'company',
        type: 'heading',
        fieldOptions: { label: 'Company details' },
        description: 'Core account information for the rollout.',
        helpText: 'Who are we onboarding?',
        children: [
          {
            name: 'companyName',
            fieldOptions: { label: 'Company name' },
            restriction: { minLength: 2 },
            colSpan: 'full',
          },
          {
            name: 'industry',
            type: 'select',
            fieldOptions: { label: 'Industry' },
            description: 'Options are requested from an external source.',
            computedProps: [(field, value) => {
              field.options = optionStore.industry;

              // Load the teamSize options, depending on the selected industry
              requestOptions('teamSize', { industry: value.value as string });
            }],
          },
          {
            name: 'teamSize',
            type: 'select',
            fieldOptions: { label: 'Team size' },
            minOccurs: 0,
            computedProps: [(field) => {
              const industry = industryValue.value;
              field.options = optionStore.teamSize;

              if (industry)
                field.minOccurs = 1; // Make the field mandatory
              if (!industry) {
                field.dependentOnMessage = 'Choose an industry to see team size options';
              }
              field.description = `Available options for the ${industry} industry are loaded by an external source using an extra parameter.`;
            }],
          },
          {
            name: 'requiresMigration',
            type: 'checkbox',
            minOccurs: 0,
            fieldOptions: { label: 'Migrate existing customer data' },
            description: 'Turn this on when records need to be imported from another system.',
            colSpan: 'full',
          },
          // #region conditional-field
          {
            name: 'migrationDeadline',
            fieldOptions: {
              label: 'Migration deadline',
            },
            description: 'When must all historical records be live in the new system?',
            minOccurs: 0,
            colSpan: 'full',
            validation: dateValidation,
            placeholder: 'dd/mm/yyyy',
            computedProps: [(field) => {
              if (requiresMigration.value)
                field.minOccurs = 1; // make the field mandatory
              if (!requiresMigration.value)
                field.hide = true;
            }],
          },
          // #endregion conditional-field
        ],
      },
      {
        name: 'systems',
        type: 'heading',
        fieldOptions: { label: 'Systems to connect' },
        description: `Add the external tools we'll integrate with, in the order they should be set up. Each one gets a number in the order you add it, and that order is submitted with the data.`,
        helpText: 'What needs to connect?',
        minOccurs: 0,
        maxOccurs: 4,
        colSpan: 'full',
        explicitChoiceSelection: true,
        choicePicker: { show: true },
        displayOrder: 'added',
        preserveOrder: true,
        choice: [
          {
            name: 'saasTool',
            maxOccurs: 1,
            maxOccursTotal: 3,
            colSpan: 'full',
            fieldOptions: { label: 'SaaS tool' },
            description: 'An off-the-shelf tool we connect through an existing integration.',
            iconName: 'grid',
            children: [
              {
                name: 'systemName',
                fieldOptions: { label: 'System name' },
                placeholder: 'e.g. Salesforce, HubSpot',
              },
              {
                name: 'purpose',
                fieldOptions: { label: 'Purpose in the rollout' },
                placeholder: 'e.g. source of CRM records',
              },
            ],
          },
          {
            name: 'apiEndpoint',
            maxOccurs: 1,
            maxOccursTotal: 3,
            colSpan: 'full',
            fieldOptions: { label: 'Custom API' },
            description: 'An in-house system we reach through a custom endpoint.',
            iconName: 'zap',
            children: [
              {
                name: 'url',
                fieldOptions: { label: 'Endpoint URL' },
                placeholder: 'https://example.com/webhook',
              },
              {
                name: 'purpose',
                fieldOptions: { label: 'Purpose in the rollout' },
                placeholder: 'e.g. push provisioning events',
              },
            ],
          },
        ],
      },
      {
        name: 'projectContacts',
        type: 'heading',
        fieldOptions: { label: 'Project contacts' },
        description: 'Anyone who should be looped in on the rollout.',
        helpText: 'Who should we work with?',
        array: {
          itemName: 'contact',
          itemNamePlural: 'contacts',
          itemFieldForTitle: 'fullName',
        },
        minOccurs: 1,
        maxOccurs: 3,
        colSpan: 'full',
        children: [
          {
            name: 'fullName',
            fieldOptions: { label: 'Full name' },
          },
          {
            name: 'email',
            fieldOptions: { label: 'Work email' },
            restriction: { pattern: String.raw`^.+@.+\..+$` },
          },
          {
            name: 'role',
            type: 'select',
            colSpan: 'full',
            fieldOptions: { label: 'Role' },
            computedProps: [(field) => {
              field.options = optionStore.role;
            }],
          },
        ],
      },
      {
        name: 'launchApproach',
        type: 'heading',
        fieldOptions: { label: 'Launch approach' },
        description: 'Pick one. Only the selected option ends up in the submitted values, but what you filled in for the other option is kept and restored when you switch back.',
        helpText: 'How will we go live?',
        colSpan: 'full',
        choicePicker: { show: true },
        explicitChoiceSelection: true,
        preserveOnSwitch: true,
        choice: [
          {
            name: 'selfServe',
            fieldOptions: { label: 'Self-serve launch' },
            description: 'The client drives the rollout themselves. Fastest path to go-live.',
            iconName: 'zap',
            colSpan: 'full',
            children: [
              {
                name: 'goLiveDate',
                fieldOptions: { label: 'Target go-live date' },
                validation: dateValidation,
                placeholder: 'dd/mm/yyyy',
              },
              {
                name: 'internalOwner',
                fieldOptions: { label: 'Client-side owner' },
              },
            ],
          },
          {
            name: 'guidedRollout',
            fieldOptions: { label: 'Guided rollout' },
            description: 'We run kickoff, training, and launch alongside the client team.',
            iconName: 'users',
            colSpan: 'full',
            children: [
              {
                name: 'kickoffDate',
                fieldOptions: { label: 'Kickoff call date' },
                colSpan: 'full',
                validation: dateValidation,
                placeholder: 'dd/mm/yyyy',
              },
              {
                name: 'needsTraining',
                type: 'checkbox',
                minOccurs: 0,
                fieldOptions: { label: 'Include team training' },
                description: 'Turn on to schedule a training session during onboarding.',
                colSpan: 'full',
                checkbox: { falseAsUndefined: true },
              },
              {
                name: 'trainingFormat',
                type: 'select',
                minOccurs: 0,
                fieldOptions: {
                  label: 'Training format',
                },
                description: 'Required because guided rollout includes team training.',
                colSpan: 'full',
                computedProps: [(field) => {
                  field.options = optionStore.trainingFormat;
                  if (needsTraining.value)
                    field.minOccurs = 1; // Make the field mandatory
                  if (!needsTraining.value)
                    field.hide = true;
                }],
              },
            ],
          },
        ],
      },
      {
        name: 'summaryPage',
        type: 'wizardSummaryPage',
        fieldOptions: { label: 'Review & submit' },
        description: 'Quick recap before we kick this off. Anything needs tweaking? Jump back to the step.',
        helpText: 'Check and submit',
        minOccurs: 0,
        computedProps: [(field) => { field.wizardSummary = { groups: wizardSummary.value, confirmation: 'We\'ll create the onboarding workspace and email each contact an invite.' }; }],
      },
    ],
  },
];
// #endregion metadata

// #region timeline
const timeline = ref<TimelineItem[]>([]);

watch(submitted, async (submittedValues) => {
  if (!submittedValues) {
    timeline.value = [];
    return;
  }

  const contactCount = submittedValues.projectContacts?.length ?? 0;
  const systemCount = (submittedValues.systems?.saasTool?.length ?? 0)
    + (submittedValues.systems?.apiEndpoint?.length ?? 0);

  timeline.value = [
    { id: 'workspace', label: 'Workspace created', status: 'pending' },
    { id: 'invites', label: `Invites sent to ${contactCount} contact${contactCount !== 1 ? 's' : ''}`, status: 'pending' },
    { id: 'kickoff', label: 'Kickoff being scheduled', status: 'pending' },
    { id: 'integrations', label: `${systemCount} system integration${systemCount !== 1 ? 's' : ''} added to backlog`, status: 'pending' },
  ];

  for (const item of timeline.value) {
    // Sequential by design: each step must wait for the previous one's delay to stagger the reveal.
    await new Promise(resolve => setTimeout(resolve, 800)); // NOSONAR
    item.status = 'done';
  }
});
// #endregion timeline

// A one-off submit label for this form: spread the English pack and change the one string.
const settings = {
  activePack: {
    ...enStarterPack,
    wizardTexts: { ...enStarterPack.wizardTexts, submitButtonText: 'Submit onboarding' },
  },
};

// #region Helper methods
function reset() {
  resetForm();
  submitted.value = undefined;
}

// Submit stays consumer-owned: the wizard's last-page button is a native type="submit" control,
// so AdvancedForm forwards the form's own submit event here for handleSubmit to take over.
function onSubmit(event?: Event) {
  handleSubmit(
    (values) => {
      // removeNullValues prunes the `undefined`-residue vee-validate leaves behind after a
      // choice branch switch: the deselected branch's key stays present in `values` with
      // `undefined` children until this cleanup runs.
      // Note the "View submitted JSON" panel on this page cannot prove this by itself:
      // JSON.stringify drops undefined-valued keys either way, so a clean-looking JSON view
      // is not evidence that this call ran. Verify against the live `submitted` object instead.
      submitted.value = removeNullValues(values);
    },
    () => {},
  )(event);
}
// #endregion Helper methods
</script>

<template>
  <div class="form-demo flex flex-col gap-6 max-w-3xl mx-auto">
    <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4">
      <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
        {{ formName }}
      </h2>
      <p class="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
        A concrete demo for a SaaS team collecting everything needed to onboard a new client.
        It highlights reusable templates, grouped fields, repeatable contacts, a repeatable choice of systems shown and submitted in the order they were added, mutually exclusive launch paths, and computed fields that become required only when they matter.
      </p>
    </div>
    <AdvancedForm v-if="!submitted" :metadata :settings @submit="onSubmit" />
    <SubmissionSuccess
      v-else
      :title="`Onboarding kicked off for ${submitted?.company?.companyName}`"
      referenceCode="ONB-20260430-R7ME"
      timelineTitle="What happens next"
      :submittedJson="JSON.stringify(submitted, null, 2) "
      :timeline
      @reset="reset"
    />

    <pre
      v-if="!submitted"
      class="bg-gray-100 dark:bg-slate-800 p-4 rounded-lg text-sm overflow-auto"
    >
IsDirty: {{ meta.dirty }}
Touched: {{ meta.touched }}
Valid: {{ meta.valid }}

// form values:
{{ JSON.stringify(values, null, 2) }}
    </pre>
  </div>
</template>
