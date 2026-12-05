<script lang="ts" setup>
import type { NumberFieldRestriction } from '@/numberFormat';
import { computed, ref } from 'vue';
import { canonicalNumberString, formatNumberForDisplay, formatNumberForFocusDisplay, parseLocaleNumberToCanonical } from '@/numberFormat';
import TextInput from '@/TextInput.vue';

/**
 * A text input with locale-aware number display for a field whose model value is a canonical,
 * period-decimal string. Grouped with the locale's own separators while blurred, the user's own
 * typed text while focused. The model stays canonical at every moment: focusing never writes to
 * it, and every keystroke emits the canonical parse of the typed text, never the raw text.
 */
export interface Props {
  /** The model value: a canonical period-decimal string (a JS number seeded by an API payload is tolerated). */
  value?: unknown
  /** BCP 47 tag driving the grouping and decimal separator. */
  locale: string
  restriction?: NumberFieldRestriction
}

// Non-prop attrs (id, placeholder, class, aria, ...) land on the inner TextInput via $attrs.
defineOptions({ inheritAttrs: false });

const { value, locale, restriction } = defineProps<Props>();

const emit = defineEmits<{
  /** The canonical, period-decimal form of what was typed; fired on every keystroke. */
  'update:value': [value: string]
  'blur': [event: Event]
}>();

/**
 * The display string while this field is focused, with the canonical value it parses back to.
 * `null` while blurred. The display is never re-derived from the model on a render, so a group
 * separator the user is mid-typing is never mistaken for the canonical decimal point. The
 * canonical copy guards against an outside model change while focused (a form reset, a
 * setFieldValue): the entry only counts while it still matches the model, otherwise the input
 * shows the current model value instead of the stale typed text.
 */
const focused = ref<{ display: string, canonical: string } | null>(null);

const canonicalValue = computed(() => canonicalNumberString(value));

const displayValue = computed(() => {
  const canonical = canonicalValue.value;
  if (canonical === undefined)
    return value;

  return focused.value && focused.value.canonical === canonical
    ? focused.value.display
    : formatNumberForDisplay(canonical, locale, restriction);
});

// Seeds the focused display from the stored canonical value, once, as the field gains focus.
// Display-only: simply focusing (with no typing) never emits, so it can never write to the
// model or re-trigger validation, regardless of the locale's decimal separator.
function onFocus(): void {
  const canonical = canonicalValue.value ?? '';
  focused.value = { display: formatNumberForFocusDisplay(canonical, locale), canonical };
}

// The tracked display stays exactly what the user typed (an incomplete value stays visible
// until it is complete); the emitted value is its canonical parse. An input event outside a
// focus session (browser autofill, a programmatic value set) passes the raw string through
// unparsed, same as a plain text field.
function onInput(event: Event): void {
  const raw = (event.target as HTMLInputElement).value;
  if (!focused.value) {
    emit('update:value', raw);
    return;
  }

  const canonical = parseLocaleNumberToCanonical(raw, locale);
  focused.value = { display: raw, canonical };
  emit('update:value', canonical);
}

// The model already holds the canonical value from the last keystroke (or is untouched if the
// user never typed), so blur only drops the focused display and hands the event on.
function onBlur(event: Event): void {
  focused.value = null;
  emit('blur', event);
}
</script>

<template>
  <!--
    inputmode gives phones a numeric keyboard. Note iOS's decimal layout has no minus key, so a
    field that must accept negative values should be overridden through the slot.
  -->
  <TextInput
    v-bind="$attrs"
    :value="displayValue"
    type="text"
    inputmode="decimal"
    @input="onInput"
    @focus="onFocus"
    @blur="onBlur"
  />
</template>
