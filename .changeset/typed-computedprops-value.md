---
"@bach.software/vue-dynamic-form": minor
---

Reading or writing a field's value inside `computedProps` no longer needs a cast. When the metadata tree is typed with `GetMetadataType`, the `value` parameter is typed from your `defineMetadata()` value map: a field declared `text: string` receives `Ref<string | undefined>`, a field that sets `maxOccurs` also allows the array form (the engine repeats a field only when `maxOccurs` is greater than 1, so leave it unset on single fields), and a node without a `type` keeps `Ref<unknown>`. The `field` parameter keeps your declared field type names and extended properties, so a typo'd `field.type` or an `undefined` write into a required property stays a compile error, and `mapEachMetadataItem` now returns the same typed tree it was given instead of widening it to plain `FieldMetadata`.

For existing code: on plain `FieldMetadata` trees the `value` parameter is now `Ref<any>` instead of `Ref<unknown>`, so old narrowing casts can simply be removed. Typed trees stay assignable to components that accept `FieldMetadata[]`; the reverse direction (assigning a plain `FieldMetadata` tree to a `GetMetadataType`-typed variable) is not supported. In typed trees the `childFields` entries expose extended properties as optional.
