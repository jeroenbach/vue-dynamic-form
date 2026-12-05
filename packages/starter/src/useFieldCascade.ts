import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue';
import { computed, inject, provide, toValue } from 'vue';

/** The slice of a field's metadata the cascade reads at every node. */
export interface FieldCascadeFieldMetadata {
  readonly?: boolean
  disabled?: boolean
  skipValidation?: boolean
}

/** The slice of the form settings the cascade falls back to once no node has an explicit value. */
export interface FieldCascadeSettings {
  readonly?: boolean
  skipValidation?: boolean
}

/**
 * The combined explicit value an ancestor node hands down to its descendants. Only ever holds
 * explicit `true`/`false`, never a resolved default, so `undefined` keeps meaning "inherit" at
 * every level: a descendant's own explicit `false` still wins over an inherited `true`.
 */
export interface FieldCascadeOverride {
  readonly?: boolean
  disabled?: boolean
  skipValidation?: boolean
}

export const fieldCascadeKey: InjectionKey<ComputedRef<FieldCascadeOverride>> = Symbol('fieldCascade');

export interface FieldCascadeResult {
  effectiveReadonly: ComputedRef<boolean>
  effectiveDisabled: ComputedRef<boolean>
  effectiveSkipValidation: ComputedRef<boolean>
}

/**
 * Resolves `readonly`/`disabled`/`skipValidation` for the current field through a
 * nearest-explicit-value cascade (own value, then nearest ancestor's, then the form setting,
 * then the default), and re-provides the combined explicit value for descendants.
 *
 * Must be called once per rendered field node, inside the template component's own setup, not
 * inside a swappable chrome component: that is what lets the cascade follow the real rendered
 * component tree (so a `computedProps`-driven ancestor value still reaches descendants) and
 * keeps working no matter which chrome a consumer overrides.
 */
export function useFieldCascade(
  fieldMetadata: MaybeRefOrGetter<FieldCascadeFieldMetadata | undefined>,
  settings: MaybeRefOrGetter<FieldCascadeSettings | undefined>,
  engineDisabled: MaybeRefOrGetter<boolean | undefined>,
): FieldCascadeResult {
  const parentOverride = inject(fieldCascadeKey, undefined);

  const effectiveReadonly = computed(() =>
    toValue(fieldMetadata)?.readonly
    ?? parentOverride?.value.readonly
    ?? toValue(settings)?.readonly
    ?? false);

  const effectiveDisabled = computed(() =>
    (toValue(fieldMetadata)?.disabled
      ?? parentOverride?.value.disabled
      ?? false)
    || !!toValue(engineDisabled));

  const effectiveSkipValidation = computed(() =>
    toValue(fieldMetadata)?.skipValidation
    ?? parentOverride?.value.skipValidation
    ?? toValue(settings)?.skipValidation
    ?? false);

  provide(fieldCascadeKey, computed<FieldCascadeOverride>(() => ({
    readonly: toValue(fieldMetadata)?.readonly ?? parentOverride?.value.readonly,
    disabled: toValue(fieldMetadata)?.disabled ?? parentOverride?.value.disabled,
    skipValidation: toValue(fieldMetadata)?.skipValidation ?? parentOverride?.value.skipValidation,
  })));

  return { effectiveReadonly, effectiveDisabled, effectiveSkipValidation };
}
