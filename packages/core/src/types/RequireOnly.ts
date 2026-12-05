/**
 * Makes the given properties of a type required, while keeping the rest unchanged.
 *
 * @example
 * // A FieldMetadata where `name` and `type` must be filled in:
 * type NamedField = RequireOnly<FieldMetadata, 'name' | 'type'>;
 */
export type RequireOnly<T, K extends keyof T> = Omit<T, K>
  & Required<Pick<T, K>>;
