import type { Ref } from 'vue';
import type { ComputedPropsFieldType, FieldMetadata, ReadOnlyFieldType } from '@/types/FieldMetadata';
import type { FieldValueOf, MetadataConfiguration } from '@/types/MetadataConfiguration';

/**
 * Gets the `FieldMetadata` type that belongs to your `defineMetadata()` configuration.
 *
 * Use it to type the metadata tree you pass to `DynamicForm`, so you get
 * autocomplete for your own field types and extra properties. It also types the
 * `fieldValue` parameter of `computedProps` with the value type you declared for
 * the field's `type`: a field typed `text: string` receives `Ref<string | undefined>`.
 *
 * @example
 * const config = defineMetadata<{ text: string }, { label?: string }>();
 * const metadata: GetMetadataType<typeof config>[] = [
 *   { name: 'firstName', type: 'text', label: 'First name' },
 * ];
 */
export type GetMetadataType<T extends MetadataConfiguration> = ValueTypedFieldMetadata<
  T['fieldTypes'][number],
  T['extendedProperties'],
  T['valueTypes']
>;

/**
 * The field a value-typed `computedProps` function receives and may change.
 * Same as `ComputedPropsFieldType`, with one difference: `parent` is typed with
 * plain `string` field types and optional extended properties. The parent is a
 * read-only reference, and this wider shape keeps the whole tree assignable to
 * components that declare their metadata prop as plain `FieldMetadata`.
 */
export type ValueTypedComputedField<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
> = Omit<ComputedPropsFieldType<ExtendedFieldTypes, ExtendedProperties>, 'parent'> & Readonly<{
  parent: FieldMetadata<string, Partial<ExtendedProperties>>
}>;

/**
 * One `computedProps` function whose `fieldValue` is narrowed to `TValue`.
 *
 * Declared as a method and then extracted on purpose: TypeScript compares method
 * parameters more loosely than arrow-function parameters. That looseness is what
 * keeps a function with a narrowed `fieldValue` assignable to the base
 * `FieldMetadata.computedProps` type, while `thisField` still keeps your own
 * field type names and extended properties.
 *
 * `childFields` entries use `string` and optional extended properties instead.
 * They must match the base type in both directions (a `Ref` only accepts an
 * identical shape), and the optional form is the one shape that does.
 */
export type ValueTypedComputedProps<
  TValue,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
> = {
  // eslint-disable-next-line ts/method-signature-style -- the method syntax is load-bearing here, see the comment above
  fn(
    thisField: ValueTypedComputedField<ExtendedFieldTypes, ExtendedProperties>,
    fieldValue: Ref<TValue>,
    childFields: Ref<ReadOnlyFieldType<string, Partial<ExtendedProperties>>[]>,
  ): void
}['fn'];

/**
 * One node of a value-typed metadata tree. Same shape as `FieldMetadata`, except that
 * `computedProps` receives the field's value as `Ref<TValue>` and the nested collections
 * recurse with the value-type map, so child nodes get typed the same way.
 *
 * `type` and `maxOccurs` are left out here: `ValueTypedFieldMetadata` adds them back per
 * variant, because together they decide what `TValue` is.
 */
export type ValueTypedFieldMetadataNode<
  TValue,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
> = Omit<
  FieldMetadata<ExtendedFieldTypes, ExtendedProperties>,
  'type' | 'maxOccurs' | 'parent' | 'computedProps' | 'children' | 'choice' | 'attributes'
> & {
  /**
   * The parent of this field, filled in by the engine. Typed with plain `string`
   * field types and optional extended properties, so the tree stays assignable
   * to a plain `FieldMetadata` prop. See `FieldMetadata.parent`.
   */
  parent?: Readonly<FieldMetadata<string, Partial<ExtendedProperties>>>
  /**
   * Compute field values locally in the component that represents the field.
   * See `FieldMetadata.computedProps`; here `fieldValue` is typed with the value
   * type declared for this field's `type` in `defineMetadata()`.
   *
   * Note that the typing follows `type`, not the tree shape: on a node that also
   * has `children` or `choice`, the runtime value is the group or branch value,
   * not this field's own scalar. Omit `type` on such nodes (then `fieldValue` is
   * `Ref<unknown>`), or leave `fieldValue` unused there.
   */
  computedProps?: ValueTypedComputedProps<TValue, ExtendedFieldTypes, ExtendedProperties>[]
  /** Nested fields rendered inside this field. See `FieldMetadata.children`. */
  children?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes>[]
  /** Mutually exclusive branches. See `FieldMetadata.choice`. */
  choice?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes>[]
  /**
   * Attribute sub-fields of a complex type. See `FieldMetadata.attributes`.
   * Attributes do not change this field's own value type: the engine stores the
   * field's value at a nested value property, so `fieldValue` stays the declared type.
   */
  attributes?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes>[]
};

/**
 * The two variants of a field type `K`: one without `maxOccurs` (a single value)
 * and one with `maxOccurs` set (the value may also be a list).
 *
 * The widening follows the type system, not the runtime: the engine only repeats
 * a field when `maxOccurs` is greater than 1, but a type cannot see whether a
 * `number` is greater than 1. So any set `maxOccurs` widens the value type.
 * Leave `maxOccurs` unset on fields that occur once to keep the single-value type.
 *
 * These are the only two variants per field type on purpose: TypeScript can only
 * infer the callback parameter types of `computedProps` when, for a given `type`,
 * at most these two variants remain. Adding more variants per type breaks that
 * inference and every callback parameter silently becomes `any`.
 */
export type ValueTypedFieldVariants<
  K extends string,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
>
  = | (ValueTypedFieldMetadataNode<
    FieldValueOf<ValueTypes, K> | undefined,
    ExtendedFieldTypes,
    ExtendedProperties,
    ValueTypes
  > & {
    /** The kind of field. See `FieldMetadata.type`. */
    type: K
    /** Not set: the field occurs once, so `computedProps` receives a single value. */
    maxOccurs?: undefined
  })
  | (ValueTypedFieldMetadataNode<
    FieldValueOf<ValueTypes, K> | FieldValueOf<ValueTypes, K>[] | undefined,
    ExtendedFieldTypes,
    ExtendedProperties,
    ValueTypes
  > & {
    /** The kind of field. See `FieldMetadata.type`. */
    type: K
    /** The maximal occurrence of a value. The engine repeats the field only when this is greater than 1. */
    maxOccurs: number
  });

/**
 * A `FieldMetadata` tree where `computedProps` knows the field's value type.
 *
 * It is a union with one variant per declared field type, discriminated by `type`.
 * Writing `type: 'age'` (with `age: number` in the value map) types the `fieldValue`
 * parameter of `computedProps` as `Ref<number | undefined>`. Setting `maxOccurs`
 * widens it to `Ref<number | number[] | undefined>`, because the field may repeat.
 * A node without a `type` keeps `Ref<unknown>`.
 */
export type ValueTypedFieldMetadata<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
>
  = | { [K in ExtendedFieldTypes]: ValueTypedFieldVariants<K, ExtendedFieldTypes, ExtendedProperties, ValueTypes> }[ExtendedFieldTypes]
    | (ValueTypedFieldMetadataNode<unknown, ExtendedFieldTypes, ExtendedProperties, ValueTypes> & {
    /** No `type` set: the node renders through the default slot and its value type is unknown. */
      type?: undefined
      /** The maximal occurrence of a value. See `FieldMetadata.maxOccurs`. */
      maxOccurs?: number
    });
