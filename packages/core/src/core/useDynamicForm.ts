import type {
  FlattenAndSetPathsType,
  FormContext,
  GenericObject,
  Path,
  PathValue,
  FormOptions as VeeFormOptions,
} from 'vee-validate';
import type { MaybeRef, MaybeRefOrGetter, Ref } from 'vue';
import {
  useFieldValue as _useFieldValue,
  useForm,
} from 'vee-validate';
import { trackNonValidatingWrites } from '@/core/useIsValidationSuppressed';
import { useValidatePartialForm } from '@/core/useValidatePartialForm';

/** Options forwarded directly to vee-validate's `useForm()`. */
export interface FormOptions<TValues extends GenericObject> {
  /** The values the form starts with, e.g. previously saved data you want to edit. */
  initialValues?: VeeFormOptions<TValues>['initialValues']
  /** Error messages to show right away, keyed by field path (e.g. errors returned by a server). */
  initialErrors?: FlattenAndSetPathsType<TValues, string | undefined>
  /** Which fields start as "touched" (treated as if the user already interacted with them), keyed by field path. */
  initialTouched?: FlattenAndSetPathsType<TValues, boolean>
  /** Validate the whole form immediately when it appears, instead of waiting for user input. */
  validateOnMount?: boolean
  /** Keep a field's value in the form values when its input disappears from the page. By default the value is removed. */
  keepValuesOnUnmount?: MaybeRef<boolean>
  /** A name for this form, useful when multiple forms exist in the same component tree. */
  name?: string
}

/**
 * Typed wrapper around vee-validate's `useForm()`. Adds:
 * - `useFieldValue(path)` — path-aware field value accessor with full `TValues` type inference,
 *   avoiding the need to manually cast `PathValue`.
 * - `validateSection(path)` — validates only the fields registered under the given path prefix,
 *   useful for multi-step wizard validation.
 */
export function useDynamicForm<TValues extends GenericObject = GenericObject>(opts?: FormOptions<TValues>): FormContext<TValues> & {
  useFieldValue: <TPath extends Path<TValues>>(path?: MaybeRefOrGetter<TPath>) => Ref<PathValue<TValues, TPath>>
  validateSection: ReturnType<typeof useValidatePartialForm>['validateSection']
} {
  const useFieldValue = <TPath extends Path<TValues>>(path?: MaybeRefOrGetter<TPath>) => {
    return _useFieldValue<PathValue<TValues, TPath>>(path);
  };

  const form = useForm<TValues>(opts);
  trackNonValidatingWrites(form);
  const { validateSection } = useValidatePartialForm();

  return {
    ...form,
    useFieldValue,
    validateSection,
  };
}
