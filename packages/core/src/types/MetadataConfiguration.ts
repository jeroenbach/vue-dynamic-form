/**
 * The configuration object created by `defineMetadata()`.
 *
 * You normally don't build this object yourself: call `defineMetadata()` and pass
 * the result to your template component and to the types below
 * (`GetMetadataType`, `GetDynamicFormSettingsType`). It only carries type
 * information; the runtime values are empty placeholders.
 */
export interface MetadataConfiguration {
  /** All field type names your form supports (e.g. 'text', 'checkbox', 'heading'). */
  fieldTypes: readonly string[]
  /** Extra properties available on every field's metadata (e.g. `label`, `options`). */
  extendedProperties: object
  /** The shape of `slotProps`, the data a parent slot can pass down to child slots. */
  slotProperties: object
  /** Extra properties available on the form's settings object. */
  extendedSettingsProperties: object
  /** Maps each field type name to the value type it holds (e.g. `text: string`). */
  valueTypes: Record<string, any>
}
