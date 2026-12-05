<script
  lang="ts"
  setup
  generic="TMetadataConfiguration extends MetadataConfiguration"
>
import type { FieldContext as _FieldContext } from 'vee-validate';
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type { DynamicFormSettings } from '@/types/DynamicFormSettings';
import type { ReadOnlyFieldType, WizardConfig, WizardGotoStepOptions } from '@/types/FieldMetadata';
import type { MetadataConfiguration } from '@/types/MetadataConfiguration';
import { computed, useAttrs } from 'vue';
import { camelize } from '@/utils/camelize';

// #region Interfaces

export interface FieldContext<TValue = unknown> extends _FieldContext<TValue> {
  /**
   * Whether this field (or any of its descendants) has a value.
   * Lazily evaluated — only computed when accessed, so safe to use on deep field trees.
   */
  hasValue: ComputedRef<boolean>
}

export interface DynamicFormConfigurationProps<
  TMetadataConfiguration extends MetadataConfiguration,
> {
  /**
   * Use defineMetadata to create a strongly-typed metadata configuration.
   * This metadata configuration can be provided here to type the DynamicFormTemplate component.
   */
  metadataConfiguration: TMetadataConfiguration
}

/**
 * A small, read-only field context for slots that wrap other fields (arrays,
 * choices, wizards). It only exposes what a wrapper needs to display state;
 * the inner fields manage their own values.
 */
export interface LimitedFieldContext<TValue = unknown> {
  /** The field's current value. */
  value: ComputedRef<TValue>
  /** All current validation error messages for the field. */
  errors: Ref<string[]>
  /** The first validation error message, or `undefined` when the field is valid. */
  errorMessage: Ref<string | undefined>
  /** The field's display label, when one was configured. */
  label?: MaybeRefOrGetter<string | undefined>
}

/**
 * Props passed to the template component by the library internals.
 * Defined as an interface (rather than actual props) so they don't appear in the
 * public prop signature of the user-facing DynamicFormTemplate component.
 */
export interface Attributes<
  TMetadataConfiguration extends MetadataConfiguration,
> {
  /** The field's type, or one of the `default-*` fallbacks when it has no dedicated slot. Decides which slot renders the field. */
  type: TMetadataConfiguration['fieldTypes'][number] | 'default' | 'default-array' | 'default-array-item' | 'default-choice' | 'default-choice-array' | 'default-choice-array-item' | 'default-wizard' | 'default-wizard-page'
  /** The metadata you configured for this field. */
  fieldMetadata: ReadOnlyFieldType<
    TMetadataConfiguration['fieldTypes'][number],
    TMetadataConfiguration['extendedProperties']
  >
  /** Whether the field is required. */
  required: boolean
  /** Whether the field is disabled (maxOccurs = 0). */
  disabled: boolean
  /** The position of this item within its parent, that can be its position in the children or choice collection or its index in an array field. */
  index: number
  /**
   * Whether a new array item can be added.
   * False when the current count has already reached maxOccurs.
   */
  canAddItems: boolean
  /**
   * Whether an array item can be removed.
   * False when the current count has already reached minOccurs.
   */
  canRemoveItems: boolean
  /** Adds a new item to the parent array field. */
  addItem: () => void
  /** Removes this item from the parent array field. */
  removeItem: () => void
  /**
   * The user defined properties that are passed between templates by adding attributes on the <slot /> elements.
   * With these properties you can set values that can be read by components "living" further down the tree.
   */
  slotProps: TMetadataConfiguration['slotProperties']
  /**
   * The form settings
   */
  settings: DynamicFormSettings<TMetadataConfiguration['extendedSettingsProperties']>
}

export interface ItemAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
  FieldType extends string = string,
> extends Attributes<TMetadataConfiguration> {
  /**
   * The extended vee-validate field context from useField.
   * Includes a `hasValue` computed that is true when this field or any descendant has a value.
   */
  fieldContext: FieldContext<FieldType extends keyof TMetadataConfiguration['valueTypes']
    ? TMetadataConfiguration['valueTypes'][FieldType]
    : unknown>
}

/** Slot props for an array wrapper slot (`<type>-array` / `default-array`). */
export interface ArrayChoiceAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
> extends Attributes<TMetadataConfiguration> {
  /** Read-only context of the array as a whole: its items, errors and label. */
  fieldContext: LimitedFieldContext<unknown[]>
}

/** An active branch occurrence, as reported by `activeChoiceOccurrences`. */
export interface ChoiceOccurrence {
  /** The choice branch's `name` (e.g. 'selfServe', 'apiEndpoint'). */
  branchKey: string
  /** 0 for maxOccurs:1; the occurrence's index within its branch for maxOccurs > 1. */
  index: number
}

/**
 * Slot props for a choice slot (`<type>-choice` / `default-choice` and their
 * `-choice-array` variants): everything a template needs to show the branches
 * and let the user pick, add or remove them.
 */
export interface ChoiceAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
> extends ArrayChoiceAttributes<TMetadataConfiguration> {
  /** Mark a branch active (maxOccurs:1) or add one occurrence of it (maxOccurs > 1). No-op when canAddChoiceOccurrence is false. */
  addChoiceOccurrence: (branchKey: string) => void
  /** Remove a previously added occurrence. index is required in maxOccurs > 1; ignored (optional) in maxOccurs:1 where it deselects the active branch. */
  removeChoiceOccurrence: (branchKey: string, index?: number) => void
  /** Per-branch guard: false when this branch's own maxOccurs or the choice's shared occurrence budget is exhausted, or when the choice is disabled. */
  canAddChoiceOccurrence: (branchKey: string) => boolean
  /** The currently active occurrences the template iterates for counts/selector state. */
  activeChoiceOccurrences: ChoiceOccurrence[]
  /**
   * Choice slots currently consumed, in choice-occurrence units rather than raw item count.
   * For a repeatable branch (its own `maxOccurs > 1`), every group of up to that many items
   * counts as one slot, the same unit `maxOccurs` on the choice itself is measured in, so a
   * template can show an accurate "N of maxOccurs" without re-deriving the batching math.
   */
  usedChoiceOccurrences: number
}

/**
 * Slot props for a single occurrence of a repeatable explicit choice (`maxOccurs > 1`), rendered
 * through the `*-choice-array-item` / `default-choice-array-item` slot. Mirrors `ItemAttributes`
 * (the same shape `*-array-item` receives) plus `branchKey`, the occurrence's branch name (drives
 * a "kind" badge in the template).
 */
export interface ChoiceArrayItemAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
  FieldType extends string = string,
> extends ItemAttributes<TMetadataConfiguration, FieldType> {
  /** The choice branch this occurrence belongs to (the child's `name`). Drives the "kind" badge. */
  branchKey: string
  /**
   * This occurrence's zero-based position across every branch's active occurrences, in the same
   * order `activeChoiceOccurrences` reports them (grouped by branch declaration order, then by
   * index within branch). Renumbers live when an occurrence is removed; never stored.
   */
  globalIndex: number
  /**
   * This occurrence's ephemeral, instance-local add-order position (1-based, in add-press order
   * across every branch), set only when it was added via `addChoiceOccurrence` this session.
   * `undefined` for an occurrence that already existed when the form mounted (loaded saved data).
   * Gone on remount; never stored in form values.
   */
  insertionOrder?: number
}

/**
 * Slot props for the wizard container (`<type>-wizard` / `default-wizard`). `pages` is the
 * engine's resolved page list (the corrected page metadata nodes, in page order): the single
 * source of truth for a stepper, so a template never re-derives `fieldMetadata.children` itself.
 */
export interface WizardAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
> extends Attributes<TMetadataConfiguration> {
  /** Read-only context of the wizard field as a whole: its value, errors and label. */
  fieldContext: LimitedFieldContext
  /** Zero-based index of the page currently shown. */
  currentStepIndex: number
  /** The wizard's pages in order. Use this to render a stepper. */
  pages: ReadOnlyFieldType<TMetadataConfiguration['fieldTypes'][number], TMetadataConfiguration['extendedProperties']>[]
  /** Total number of pages. */
  pageCount: number
  /** True when the first page is shown (hide or disable a "previous" button). */
  isFirst: boolean
  /** True when the last page is shown (show a "submit" instead of "next" button). */
  isLast: boolean
  /** True while a page is being validated during navigation (e.g. to show a spinner). */
  isValidating: boolean
  /** The wizard's navigation config with defaults applied, so a stepper reflects the resolved mode (e.g. enable forward jumps when `allowForwardJump`) without re-reading `fieldMetadata.wizard` or re-deriving defaults. */
  wizardConfig: Required<WizardConfig>
  /** Go to the next page. In a linear wizard this validates the current page first and stays put when it is invalid. */
  next: () => Promise<void>
  /** Go back one page. Never validates. */
  prev: () => void
  /** Jump to a page by index. Backward jumps always work; forward jumps follow the wizard's config unless `options` overrides it. */
  gotoStep: (index: number, options?: WizardGotoStepOptions) => Promise<void> | void
}

/**
 * Slot props for a single wizard page (`<type>-wizard-page` / `default-wizard-page`). Delivered
 * for every page, not only the current one; the template gates visibility with `isCurrent`
 * (`v-show`, never `v-if`: `v-if` deregisters the page's fields from vee-validate regardless of
 * `keepValuesOnUnmount`, and also clears their values unless that flag is set, so `v-show` stays
 * required for any page with fields).
 */
export interface WizardPageAttributes<
  TMetadataConfiguration extends MetadataConfiguration,
> extends Attributes<TMetadataConfiguration> {
  /** True when this page is the one currently shown. Toggle visibility with `v-show`, not `v-if`. */
  isCurrent: boolean
  /** Zero-based index of this page within the wizard. */
  pageIndex: number
  /** Zero-based index of the page currently shown. */
  currentStepIndex: number
  /** True when this page is the wizard's first page. */
  isFirst: boolean
  /** True when this page is the wizard's last page. */
  isLast: boolean
  /** The wizard's navigation config with defaults applied (same object as the container slot), so a page can build its own mode-aware controls. */
  wizardConfig: Required<WizardConfig>
  /** Go to the next page. In a linear wizard this validates the current page first and stays put when it is invalid. */
  next: () => Promise<void>
  /** Go back one page. Never validates. */
  prev: () => void
  /** Jump to a page by index. Backward jumps always work; forward jumps follow the wizard's config unless `options` overrides it. */
  gotoStep: (index: number, options?: WizardGotoStepOptions) => Promise<void> | void
}

type Props = DynamicFormConfigurationProps<TMetadataConfiguration>;
type SlotProps<FieldType extends string = string> = ItemAttributes<TMetadataConfiguration, FieldType>;
type ArrayChoiceSlotProps = ArrayChoiceAttributes<TMetadataConfiguration>;
type ChoiceSlotProps = ChoiceAttributes<TMetadataConfiguration>;
type ChoiceArrayItemSlotProps<FieldType extends string = string> = ChoiceArrayItemAttributes<TMetadataConfiguration, FieldType>;
type WizardSlotProps = WizardAttributes<TMetadataConfiguration>;
type WizardPageSlotProps = WizardPageAttributes<TMetadataConfiguration>;

type SlotsFromMetadata = {
  /** Fallback slot for field types that don't have a dedicated slot. */
  default: (props: SlotProps) => any
} & {
  /** Fallback slot for input components that don't have a dedicated slot. */
  'default-input': (props: SlotProps) => any
} & {
  /** Fallback slot for components that are array's but don't have a dedicated slot. */
  'default-array': (props: ArrayChoiceSlotProps) => any
} & {
  /**
   * Fallback slot for components that are array items but don't have a dedicated slot.
   * Also the final family fallback for repeatable-choice occurrences without any -choice-array-item slot.
   */
  'default-array-item': (props: SlotProps) => any
} & {
  /**
   * Fallback slot for components that are single (maxOccurs: 1) choice fields but don't have a dedicated slot.
   * Also the final family fallback for repeatable choices without any -choice-array slot.
   */
  'default-choice': (props: ChoiceSlotProps) => any
} & {
  /** Fallback slot for components that are repeatable (maxOccurs > 1) choice fields but don't have a dedicated slot. */
  'default-choice-array': (props: ChoiceSlotProps) => any
} & {
  /** Fallback slot for components that are repeatable-choice occurrence items but don't have a dedicated slot. */
  'default-choice-array-item': (props: ChoiceArrayItemSlotProps) => any
} & {
  /** Fallback slot for the wizard container. */
  'default-wizard': (props: WizardSlotProps) => any
} & {
  /** Fallback slot for a single wizard page. */
  'default-wizard-page': (props: WizardPageSlotProps) => any
} & {
  /** One slot per field type defined in the metadata configuration. */
  [K in TMetadataConfiguration['fieldTypes'][number]]: (props: SlotProps<K>) => any;
} & {
  /** One input slot per field type (e.g. "text-input") for rendering just the inner control. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-input`]: (props: SlotProps<K extends `${infer FieldType}-input` ? FieldType : never>) => any;
} & {
  /** One array slot per field type (e.g. "text-array") for defining how to render the type when it is an array. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-array`]: (props: ArrayChoiceSlotProps) => any;
} & {
  /** One array item slot per field type (e.g. "text-array-item") for defining how to render the type when it is an array item. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-array-item`]: (props: SlotProps<K extends `${infer FieldType}-input` ? FieldType : never>) => any;
} & {
  /** One choice slot per field type (e.g. "text-choice") for defining how to render the type when it is a single (maxOccurs: 1) choice. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-choice`]: (props: ChoiceSlotProps) => any;
} & {
  /** One choice-array slot per field type (e.g. "text-choice-array") for defining how to render the type when it is a repeatable (maxOccurs > 1) choice. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-choice-array`]: (props: ChoiceSlotProps) => any;
} & {
  /** One choice-array-item slot per field type (e.g. "text-choice-array-item") for rendering a single occurrence of a repeatable explicit choice branch. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-choice-array-item`]: (props: ChoiceArrayItemSlotProps<K extends `${infer FieldType}-choice-array-item` ? FieldType : never>) => any;
} & {
  /** One wizard container slot per field type (e.g. "text-wizard") for rendering the wizard's chrome. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-wizard`]: (props: WizardSlotProps) => any;
} & {
  /** One wizard page slot per field type (e.g. "text-wizard-page") for rendering a single page's visibility wrapper. */
  [K in `${TMetadataConfiguration['fieldTypes'][number]}-wizard-page`]: (props: WizardPageSlotProps) => any;
};

// #endregion

// #region State
defineOptions({ name: 'DynamicFormTemplate', inheritAttrs: false });
defineProps<Props>();
const slots = defineSlots<SlotsFromMetadata>();

// Attributes are passed in as kebab-case HTML attributes by Vue; convert them to camelCase
// so slot consumers receive consistent camelCase props regardless of how they were bound.
const rawAttrs = useAttrs();
const attrs = computed(() => {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(rawAttrs)) {
    result[camelize(key)] = value;
  }
  return result as unknown as SlotProps;
});

type RegularSlotName = keyof SlotsFromMetadata;

// Resolve which slot to render: prefer a dedicated per-type slot, fall back to
// 'default-input' for input variants, and finally to 'default' for everything else.
const typeWithFallback = computed((): RegularSlotName => {
  const type = attrs.value.type;
  if (type && slots[type as RegularSlotName]) {
    return type as RegularSlotName;
  }

  if (type?.endsWith('-input')) {
    return slots['default-input'] ? 'default-input' : 'default';
  }
  // The -choice-array families must be checked before the plain -array families: a
  // "text-choice-array" also ends with "-array" (and "text-choice-array-item" with "-array-item"),
  // so the reversed order would wrongly resolve them to the array fallbacks.
  //
  // A repeatable-choice occurrence is an array item at heart (ChoiceArrayItemAttributes is a
  // superset of ItemAttributes), so past its own dedicated tiers it falls back into the
  // -array-item family: a template with a generic array-item card renders occurrences for free.
  if (type?.endsWith('-choice-array-item')) {
    if (slots['default-choice-array-item'])
      return 'default-choice-array-item';
    const arrayItemSlot = `${type.slice(0, -'-choice-array-item'.length)}-array-item` as RegularSlotName;
    if (slots[arrayItemSlot])
      return arrayItemSlot;
    return slots['default-array-item'] ? 'default-array-item' : 'default';
  }
  // A repeatable choice is still a choice (both families receive the same ChoiceAttributes), so
  // past its own dedicated tiers it falls back into the -choice family; templates written before
  // the -choice-array family existed keep rendering repeatable choices through their -choice slot.
  if (type?.endsWith('-choice-array')) {
    if (slots['default-choice-array'])
      return 'default-choice-array';
    const choiceSlot = `${type.slice(0, -'-choice-array'.length)}-choice` as RegularSlotName;
    if (slots[choiceSlot])
      return choiceSlot;
    return slots['default-choice'] ? 'default-choice' : 'default';
  }
  if (type?.endsWith('-array')) {
    return slots['default-array'] ? 'default-array' : 'default';
  }
  if (type?.endsWith('-array-item')) {
    return slots['default-array-item'] ? 'default-array-item' : 'default';
  }
  if (type?.endsWith('-choice')) {
    return slots['default-choice'] ? 'default-choice' : 'default';
  }
  // Checked before -wizard so a per-page type ending in "-wizard-page" resolves its own tier
  // rather than being captured by the (non-overlapping, but checked first for clarity) -wizard tier.
  if (type?.endsWith('-wizard-page')) {
    return slots['default-wizard-page'] ? 'default-wizard-page' : 'default';
  }
  if (type?.endsWith('-wizard')) {
    return slots['default-wizard'] ? 'default-wizard' : 'default';
  }
  return 'default';
});

// #endregion
</script>

<template>
  <template v-if="attrs.fieldMetadata">
    <slot v-if="attrs.type?.endsWith('-choice-array')" :name="typeWithFallback" v-bind="(attrs as unknown as ChoiceSlotProps)" />
    <slot v-else-if="attrs.type?.endsWith('-array')" :name="typeWithFallback" v-bind="(attrs as unknown as ArrayChoiceSlotProps)" />
    <slot v-else-if="attrs.type?.endsWith('-choice')" :name="typeWithFallback" v-bind="(attrs as unknown as ChoiceSlotProps)" />
    <slot v-else-if="attrs.type?.endsWith('-wizard-page')" :name="typeWithFallback" v-bind="(attrs as unknown as WizardPageSlotProps)" />
    <slot v-else-if="attrs.type?.endsWith('-wizard')" :name="typeWithFallback" v-bind="(attrs as unknown as WizardSlotProps)" />
    <slot v-else :name="typeWithFallback" v-bind="attrs" />
  </template>
</template>
