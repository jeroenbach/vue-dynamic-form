import type { FieldMetadata } from '@/types/FieldMetadata';
import type { MetadataConfiguration } from '@/types/MetadataConfiguration';

/**
 * Gets the `FieldMetadata` type that belongs to your `defineMetadata()` configuration.
 *
 * Use it to type the metadata tree you pass to `DynamicForm`, so you get
 * autocomplete for your own field types and extra properties.
 *
 * @example
 * const config = defineMetadata<{ text: string }, { label?: string }>();
 * const metadata: GetMetadataType<typeof config>[] = [
 *   { name: 'firstName', type: 'text', label: 'First name' },
 * ];
 */
export type GetMetadataType<T extends MetadataConfiguration> = FieldMetadata<
  T['fieldTypes'][number],
  T['extendedProperties']
>;
