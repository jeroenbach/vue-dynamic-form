import type { FieldMetadata } from '@/types/FieldMetadata';

/**
 * Recursively walks `FieldMetadata` trees (visiting `children` and `choice`) and applies
 * `callbackFunc` to every node, returning the transformed result.
 *
 * Accepts either a single root node or an array of root nodes (the shape you pass to
 * `DynamicForm`) and returns the same shape it was given.
 *
 * The callback receives a shallow clone of each node, so mutations inside the callback do not
 * affect the original metadata. `children` and `choice` on the returned node are replaced with
 * the recursively-mapped results after the callback runs.
 */
export function mapEachMetadataItem<
  ExtendedFieldTypes extends string = string,
  ExtendedProperties extends object = object,
>(
  metadata: FieldMetadata<ExtendedFieldTypes, ExtendedProperties>[],
  callbackFunc: (item: FieldMetadata<ExtendedFieldTypes, ExtendedProperties>) => FieldMetadata<ExtendedFieldTypes, ExtendedProperties>,
): FieldMetadata<ExtendedFieldTypes, ExtendedProperties>[];
/**
 * Single-node variant: walks one `FieldMetadata` tree (visiting `children` and `choice`),
 * applies `callbackFunc` to every node, and returns the transformed root node.
 * The callback receives a shallow clone, so the original metadata is not changed.
 */
export function mapEachMetadataItem<
  ExtendedFieldTypes extends string = string,
  ExtendedProperties extends object = object,
>(
  metadata: FieldMetadata<ExtendedFieldTypes, ExtendedProperties>,
  callbackFunc: (item: FieldMetadata<ExtendedFieldTypes, ExtendedProperties>) => FieldMetadata<ExtendedFieldTypes, ExtendedProperties>,
): FieldMetadata<ExtendedFieldTypes, ExtendedProperties>;
export function mapEachMetadataItem<
  ExtendedFieldTypes extends string = string,
  ExtendedProperties extends object = object,
>(
  metadata: FieldMetadata<ExtendedFieldTypes, ExtendedProperties> | FieldMetadata<ExtendedFieldTypes, ExtendedProperties>[],
  callbackFunc: (item: FieldMetadata<ExtendedFieldTypes, ExtendedProperties>) => FieldMetadata<ExtendedFieldTypes, ExtendedProperties>,
): FieldMetadata<ExtendedFieldTypes, ExtendedProperties> | FieldMetadata<ExtendedFieldTypes, ExtendedProperties>[] {
  if (!metadata || !callbackFunc)
    return metadata;

  if (Array.isArray(metadata))
    return metadata.map(x => mapEachMetadataItem(x, callbackFunc));

  metadata = callbackFunc?.({ ...metadata });
  metadata.children = metadata?.children?.map(x => mapEachMetadataItem(x, callbackFunc));
  metadata.choice = metadata?.choice?.map(x => mapEachMetadataItem(x, callbackFunc));
  return metadata;
}
