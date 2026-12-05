import type { DynamicFormSettings } from './DynamicFormSettings';
import type { MetadataConfiguration } from '@/types/MetadataConfiguration';

/**
 * Gets the `DynamicFormSettings` type that belongs to your `defineMetadata()` configuration.
 *
 * Use it to type the settings object you pass to `DynamicForm`, including any
 * extra settings properties you added in `defineMetadata()`.
 *
 * @example
 * const config = defineMetadata<{ text: string }, object, object, { compact?: boolean }>();
 * const settings: GetDynamicFormSettingsType<typeof config> = { compact: true };
 */
export type GetDynamicFormSettingsType<T extends MetadataConfiguration> = DynamicFormSettings<T['extendedSettingsProperties']>;
