import type { WizardGotoStepOptions } from '@bach.software/vue-dynamic-form';
import type { StarterLanguagePack, StarterPackLookup } from '@/languagePack';

/** Independently written value types of the built-in catalogue. Drift in the source types must fail a test. */
export interface GoldenValueTypes {
  'wizardSummaryPage': never
  'heading': never
  'grid': never
  'text': string
  'select': string
  'checkbox': boolean | undefined
  'password': string
  'textarea': string
  'radio': string
  'number': string
  'decimal': string
  'email': string
  'tel': string
  'url': string
  'date': string
  'time': string
  'datetime-local': string
  'file': File | undefined
}

/** Independently written mirror of the responsive-value shape. */
type GoldenResponsive<T> = T | { base?: T, md?: T, lg?: T };

/** Independently written extended field properties of the built-in catalogue. */
export interface GoldenFieldProperties {
  description?: string
  helpText?: string
  dependentOnMessage?: string
  placeholder?: string
  suffix?: string
  autocomplete?: string
  options?: { key: string, value: string }[]
  iconName?: string
  columns?: GoldenResponsive<1 | 2 | 3 | 4 | 5 | 6>
  colSpan?: GoldenResponsive<1 | 2 | 3 | 4 | 5 | 6 | 'full'>
  colStart?: GoldenResponsive<1 | 2 | 3 | 4 | 5 | 6>
  disabled?: boolean
  hide?: boolean
  readonly?: boolean
  array?: {
    itemName?: string
    itemNamePlural?: string
    itemFieldForTitle?: string
    noItemsMessage?: string
  }
  choicePicker?: {
    show?: boolean
    description?: string
  }
  password?: {
    showStrengthBar?: boolean
  }
  checkbox?: {
    falseAsUndefined?: boolean
  }
  number?: {
    min?: number
    max?: number
    step?: number
  }
  date?: {
    min?: string
    max?: string
  }
  file?: {
    accept?: string
  }
  wizardSummary?: {
    groups?: { title: string, rows: [label: string, value: string][], editButtonText?: string, dataTestid?: string }[]
    confirmation?: string
  }
}

/** Independently written slot properties of the built-in catalogue. */
export interface GoldenSlotProperties {
  gotoStep?: (index: number, options?: WizardGotoStepOptions) => Promise<void> | void
}

/** Independently written settings properties of the built-in catalogue. */
export interface GoldenSettingsProperties {
  showRequiredOrOptional?: 'optional' | 'required'
  showValidState?: boolean
  activePack?: StarterLanguagePack | StarterPackLookup
  locale?: string
  readonly?: boolean
}

type IsEqual<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

/**
 * Per key of `Golden`, whether `Actual` has that key with exactly the same type.
 * Comparing with `AllTrue<Golden>` fails for a missing, renamed, or retyped key.
 */
export type KeyByKeyEquality<Actual, Golden, Skip extends PropertyKey = never> = {
  [K in Exclude<keyof Golden, Skip>]: K extends keyof Actual ? IsEqual<Actual[K], Golden[K]> : false
};

export type AllTrue<Golden, Skip extends PropertyKey = never> = {
  [K in Exclude<keyof Golden, Skip>]: true
};
