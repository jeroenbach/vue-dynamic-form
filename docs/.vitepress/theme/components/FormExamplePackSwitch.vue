<script setup lang="ts">
import type { ReviewGroupProps } from '@bach.software/vue-dynamic-form-starter';
import type { Metadata } from './AdvancedForm.vue';
import { removeNullValues, useDynamicForm } from '@bach.software/vue-dynamic-form';
import { enStarterPack, focusFirstInvalid, formatLocaleDate, starterMessages, SubmissionSuccess } from '@bach.software/vue-dynamic-form-starter';
import { computed, ref } from 'vue';
import AdvancedForm from './AdvancedForm.vue';
import { nlStarterPack } from './nlStarterPack';

// #region pack-toggle
const packChoice = ref<'en' | 'nl'>('en');
const activePack = computed(() => (packChoice.value === 'en' ? enStarterPack : nlStarterPack));
// #endregion pack-toggle

export interface RegistrationValues {
  attendee?: {
    fullName?: string
    arrivalDate?: string
    password?: string
    ticketPrice?: string
    termsAccepted?: boolean
  }
  participants?: { fullName?: string }[]
}

// termsAccepted is readonly and recorded at signup, so it starts with a fixed value: its
// Yes/No-style label is sourced from the active pack, the same as every other readonly checkbox.
const { values, meta, handleSubmit, resetForm } = useDynamicForm<RegistrationValues>({
  initialValues: { attendee: { termsAccepted: true } },
});
const submitted = ref<RegistrationValues | undefined>(undefined);
const formRoot = ref<HTMLElement>();

const en = {
  formTitle: 'Conference registration',
  formDescription: 'Register your team for the conference.',
  attendee: 'Your details',
  attendeeDescription: 'Who is the lead attendee?',
  fullName: 'Full name',
  arrivalDate: 'Arrival date',
  vatNumber: 'VAT number',
  vatPlaceholder: 'Leave blank if not applicable',
  ticketPrice: 'Price per ticket',
  password: 'Account password',
  termsAccepted: 'Terms accepted at signup',
  participants: 'Other participants',
  participantsDescription: 'Everyone this registration covers, besides the lead attendee.',
  participant: 'participant',
  participantsPlural: 'participants',
  participantsStep: 'Participants',
  tickets: 'Tickets',
  ticketsDescription: 'Add at least one ticket; VIP tickets are capped at one per registration.',
  standardTicket: 'Standard ticket',
  vipTicket: 'VIP ticket',
  quantity: 'Quantity',
  review: 'Review & submit',
  reviewStep: 'Review',
  reviewDescription: 'Check everything before you register. Jump to any step to make a change.',
  confirmation: 'We will email your tickets once payment is confirmed.',
  attendeeGroup: 'Attendee',
  participantsGroup: 'Participants',
  participantsRow: 'Besides the lead attendee',
  editButton: 'Edit',
  successTitle: 'Registration received',
  referenceLabel: 'Reference',
  timelineTitle: 'What happens next',
  timelineEmail: 'Confirmation email sent',
  timelineTickets: 'Tickets are being generated',
  viewJson: 'Show submitted JSON',
  hideJson: 'Hide submitted JSON',
  resetButton: 'Start a new registration',
};

const nl: typeof en = {
  formTitle: 'Congresregistratie',
  formDescription: 'Meld je team aan voor het congres.',
  attendee: 'Jouw gegevens',
  attendeeDescription: 'Wie is de hoofddeelnemer?',
  fullName: 'Volledige naam',
  arrivalDate: 'Aankomstdatum',
  vatNumber: 'Btw-nummer',
  vatPlaceholder: 'Laat leeg indien niet van toepassing',
  ticketPrice: 'Prijs per ticket',
  password: 'Accountwachtwoord',
  termsAccepted: 'Voorwaarden geaccepteerd bij aanmelding',
  participants: 'Overige deelnemers',
  participantsDescription: 'Iedereen die onder deze registratie valt, naast de hoofddeelnemer.',
  participant: 'deelnemer',
  participantsPlural: 'deelnemers',
  participantsStep: 'Deelnemers',
  tickets: 'Tickets',
  ticketsDescription: 'Voeg minstens één ticket toe; vip-tickets zijn beperkt tot één per registratie.',
  standardTicket: 'Standaardticket',
  vipTicket: 'Vip-ticket',
  quantity: 'Aantal',
  review: 'Controleren & versturen',
  reviewStep: 'Controle',
  reviewDescription: 'Controleer alles voordat je registreert. Spring naar een stap om iets te wijzigen.',
  confirmation: 'We mailen je tickets zodra de betaling is bevestigd.',
  attendeeGroup: 'Deelnemer',
  participantsGroup: 'Deelnemers',
  participantsRow: 'Naast de hoofddeelnemer',
  editButton: 'Wijzigen',
  successTitle: 'Registratie ontvangen',
  referenceLabel: 'Referentie',
  timelineTitle: 'Wat er nu gebeurt',
  timelineEmail: 'Bevestigingsmail verzonden',
  timelineTickets: 'Tickets worden aangemaakt',
  viewJson: 'Verzonden JSON tonen',
  hideJson: 'Verzonden JSON verbergen',
  resetButton: 'Nieuwe registratie starten',
};

// #region consumer-texts
// The pack only covers the template's own chrome. Your content (labels, descriptions, step
// names) is yours to translate, from the `en`/`nl` dictionaries above. Labels are refs
// (`fieldOptions.label` accepts one) and the other texts are set in `computedProps`, so
// everything switches in place: the metadata tree never changes and the form is not rebuilt.
const texts = computed(() => (packChoice.value === 'en' ? en : nl));
const label = (key: keyof typeof en) => computed(() => texts.value[key]);
// #endregion consumer-texts

// #region review-date
// The review rows are your own content too. The exported formatLocaleDate renders the stored
// YYYY-MM-DD value under the active pack's locale ("January 15, 2026" / "15 januari 2026").
const wizardSummary = computed<ReviewGroupProps[]>(() => [
  {
    title: texts.value.attendeeGroup,
    editButtonText: texts.value.editButton,
    rows: [
      [texts.value.fullName, values?.attendee?.fullName || '—'],
      [
        texts.value.arrivalDate,
        values?.attendee?.arrivalDate ? formatLocaleDate(values.attendee.arrivalDate, activePack.value.locale) : '—',
      ],
    ],
  },
  {
    title: texts.value.participantsGroup,
    editButtonText: texts.value.editButton,
    rows: [[texts.value.participantsRow, String(values?.participants?.length ?? 0)]],
  },
]);
// #endregion review-date

const metadata: Metadata[] = [
  {
    name: 'registration',
    path: '',
    wizard: { allowForwardJump: true },
    fieldOptions: { label: label('formTitle') },
    computedProps: [(field) => {
      field.description = texts.value.formDescription;
    }],
    children: [
      {
        name: 'attendee',
        type: 'heading',
        fieldOptions: { label: label('attendee') },
        computedProps: [(field) => {
          field.description = texts.value.attendeeDescription;
          field.helpText = texts.value.attendee;
        }],
        children: [
          { name: 'fullName', fieldOptions: { label: label('fullName') }, restriction: { minLength: 2 }, colSpan: 'full' },
          {
            name: 'arrivalDate',
            type: 'date',
            fieldOptions: { label: label('arrivalDate') },
            date: { min: '2026-01-01', max: '2026-12-31' },
            minOccurs: 0,
            colSpan: 'full',
          },
          {
            name: 'vatNumber',
            fieldOptions: { label: label('vatNumber') },
            minOccurs: 0,
            colSpan: 'full',
            computedProps: [(field) => {
              field.placeholder = texts.value.vatPlaceholder;
            }],
          },
          {
            // Locale-aware number formatting live: switching packs reformats this value
            // between en-US (1,234.56) and nl-NL (1.234,56) grouping/decimal styles.
            name: 'ticketPrice',
            type: 'decimal',
            fieldOptions: { label: label('ticketPrice') },
            restriction: { fractionDigits: 2 },
            suffix: 'EUR',
            // Password managers treat the text field right above a password input as the
            // username; autocomplete tells them not to.
            autocomplete: 'off',
            minOccurs: 0,
            colSpan: 'full',
          },
          {
            name: 'password',
            type: 'password',
            fieldOptions: { label: label('password') },
            restriction: { minLength: 8 },
            password: { showStrengthBar: true },
            autocomplete: 'new-password',
            colSpan: 'full',
          },
          // Readonly, recorded at signup: its Yes/No-style label switches with the active
          // pack too, the same channel every other chrome string in this example uses.
          {
            name: 'termsAccepted',
            type: 'checkbox',
            fieldOptions: { label: label('termsAccepted') },
            readonly: true,
            skipValidation: true,
            colSpan: 'full',
          },
        ],
      },
      {
        name: 'participants',
        type: 'heading',
        fieldOptions: { label: label('participants') },
        minOccurs: 0,
        maxOccurs: 5,
        array: { itemFieldForTitle: 'fullName' },
        computedProps: [(field) => {
          field.description = texts.value.participantsDescription;
          field.helpText = texts.value.participantsStep;
          field.array = { ...field.array, itemName: texts.value.participant, itemNamePlural: texts.value.participantsPlural };
        }],
        children: [
          { name: 'fullName', fieldOptions: { label: label('fullName') }, restriction: { minLength: 2 } },
        ],
      },
      {
        name: 'tickets',
        type: 'heading',
        fieldOptions: { label: label('tickets') },
        minOccurs: 1,
        maxOccurs: 4,
        explicitChoiceSelection: true,
        choicePicker: { show: true },
        computedProps: [(field) => {
          field.description = texts.value.ticketsDescription;
          field.helpText = texts.value.tickets;
        }],
        choice: [
          {
            name: 'standard',
            maxOccurs: 4,
            fieldOptions: { label: label('standardTicket') },
            children: [
              { name: 'quantity', type: 'number', fieldOptions: { label: label('quantity') }, number: { min: 1 } },
            ],
          },
          {
            name: 'vip',
            maxOccurs: 1,
            maxOccursTotal: 1,
            fieldOptions: { label: label('vipTicket') },
            children: [
              { name: 'quantity', type: 'number', fieldOptions: { label: label('quantity') }, number: { min: 1 } },
            ],
          },
        ],
      },
      {
        name: 'summaryPage',
        type: 'wizardSummaryPage',
        fieldOptions: { label: label('review') },
        minOccurs: 0,
        computedProps: [(field) => {
          field.description = texts.value.reviewDescription;
          field.helpText = texts.value.reviewStep;
          field.wizardSummary = {
            groups: wizardSummary.value,
            confirmation: texts.value.confirmation,
          };
        }],
      },
    ],
  },
];

// #region settings
const settings = computed(() => ({
  showRequiredOrOptional: 'optional' as const,
  activePack: activePack.value,
  messages: { ...starterMessages(activePack.value.messages) },
}));
// #endregion settings

function reset() {
  resetForm();
  submitted.value = undefined;
}

function onSubmit(event?: Event) {
  handleSubmit(
    (formValues) => { submitted.value = removeNullValues(formValues); },
    () => focusFirstInvalid(formRoot.value),
  )(event);
}
</script>

<template>
  <div class="form-demo flex flex-col gap-6 max-w-3xl mx-auto">
    <div class="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
      <span class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Active pack</span>
      <div role="radiogroup" aria-label="Active language pack" class="inline-flex shrink-0 overflow-hidden rounded-md border border-slate-300 dark:border-slate-600">
        <button
          type="button"
          role="radio"
          :aria-checked="packChoice === 'en'"
          data-testid="pack-english"
          class="px-3 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          :class="packChoice === 'en'
            ? 'bg-sky-600 text-white'
            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
          @click="packChoice = 'en'"
        >
          English
        </button>
        <button
          type="button"
          role="radio"
          :aria-checked="packChoice === 'nl'"
          data-testid="pack-dutch"
          class="border-l border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          :class="packChoice === 'nl'
            ? 'bg-sky-600 text-white'
            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
          @click="packChoice = 'nl'"
        >
          Nederlands
        </button>
      </div>
      <p class="text-sm text-slate-500 dark:text-slate-400">
        Switching does not remount the form: type something, then switch packs.
      </p>
    </div>

    <div ref="formRoot">
      <AdvancedForm v-if="!submitted" :metadata :settings @submit="onSubmit" />
      <SubmissionSuccess
        v-else
        :title="texts.successTitle"
        referenceCode="CONF-2026-0481"
        :referenceLabel="texts.referenceLabel"
        :timelineTitle="texts.timelineTitle"
        :timeline="[
          { id: 'email', label: texts.timelineEmail, status: 'done' },
          { id: 'tickets', label: texts.timelineTickets, status: 'pending' },
        ]"
        :viewJsonText="texts.viewJson"
        :hideJsonText="texts.hideJson"
        :resetButtonText="texts.resetButton"
        :submittedJson="JSON.stringify(submitted, null, 2)"
        @reset="reset"
      />
    </div>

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
