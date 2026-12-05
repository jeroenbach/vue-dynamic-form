import type { Ref } from 'vue';
import type { FieldMetadata } from '@/types/FieldMetadata';
import type { GetMetadataType } from '@/types/GetMetadataType';
import { describe, expectTypeOf, it } from 'vitest';
import { defineMetadata } from '@/core/defineMetadata';
import { mapEachMetadataItem } from '@/utils/mapEachMetadataItem';

const config = defineMetadata<
  {
    text: string
    age: number
    checkbox: boolean
    heading: never
  },
  { label?: string }
>();

type Metadata = GetMetadataType<typeof config>;

describe('getMetadataType', () => {
  it('carries the declared value types on the configuration object', () => {
    expectTypeOf(config.valueTypes.text).toEqualTypeOf<string>();
    expectTypeOf(config.valueTypes.age).toEqualTypeOf<number>();
    expectTypeOf(config.valueTypes.default).toEqualTypeOf<string>();
  });

  it('types the computedProps fieldValue from the declared value type', () => {
    const metadata: Metadata[] = [
      {
        name: 'firstName',
        type: 'text',
        computedProps: [(_field, value) => {
          expectTypeOf(value).toEqualTypeOf<Ref<string | undefined>>();
        }],
      },
      {
        name: 'years',
        type: 'age',
        computedProps: [(_field, value) => {
          expectTypeOf(value).toEqualTypeOf<Ref<number | undefined>>();
        }],
      },
    ];

    expectTypeOf(metadata).toBeArray();
  });

  it('widens the fieldValue to a list when maxOccurs is set', () => {
    const metadata: Metadata = {
      name: 'emails',
      type: 'text',
      maxOccurs: 5,
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | string[] | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('widens the fieldValue even for maxOccurs 1, since a type cannot compare numbers', () => {
    // The engine only repeats a field when maxOccurs is greater than 1, but the
    // type widens for any set maxOccurs. Leave it unset to keep the single form.
    const metadata: Metadata = {
      name: 'email',
      type: 'text',
      maxOccurs: 1,
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | string[] | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the fieldValue unknown on a node without a type', () => {
    const metadata: Metadata = {
      name: 'person',
      children: [{ name: 'firstName', type: 'text' }],
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<unknown>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the declared value type on a complex type with attributes', () => {
    // The engine stores a complex type's own value at a nested value property,
    // so the field still holds the declared scalar.
    const metadata: Metadata = {
      name: 'verifiedEmail',
      type: 'text',
      attributes: [{ name: 'verified', type: 'checkbox' }],
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('gives a display-only (never) type no usable value', () => {
    const metadata: Metadata = {
      name: 'title',
      type: 'heading',
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('checks writes to the fieldValue against the declared value type', () => {
    const metadata: Metadata = {
      name: 'years',
      type: 'age',
      computedProps: [(_field, value) => {
        value.value = 42;
        value.value = undefined;
        // @ts-expect-error a string is not a valid age value
        value.value = 'not a number';
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the declared field types and extended properties on the field parameter', () => {
    const metadata: Metadata = {
      name: 'firstName',
      type: 'text',
      computedProps: [(field) => {
        expectTypeOf(field.type).toEqualTypeOf<'text' | 'age' | 'checkbox' | 'heading' | 'default' | undefined>();
        expectTypeOf(field.label).toEqualTypeOf<string | undefined>();
        // @ts-expect-error 'txet' is not a declared field type
        field.type = 'txet';
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps a required extended property required on the field parameter', () => {
    const strictConfig = defineMetadata<{ text: string }, { label: string }>();
    expectTypeOf(strictConfig.extendedProperties).toEqualTypeOf<{ label: string }>();

    const metadata: GetMetadataType<typeof strictConfig>[] = [
      {
        name: 'firstName',
        type: 'text',
        label: 'First name',
        computedProps: [(field, value) => {
          field.label = value.value ?? '';
          // @ts-expect-error label is required and cannot be unset
          field.label = undefined;
        }],
      },
    ];

    const base: FieldMetadata[] = metadata;

    expectTypeOf(base).toBeArray();
  });

  it('stays assignable to a plain FieldMetadata prop, like a wrapper component declares', () => {
    const metadata: Metadata[] = [
      {
        name: 'firstName',
        type: 'text',
        children: [{ name: 'inner', type: 'checkbox' }],
        computedProps: [(field, value) => {
          field.label = value.value;
        }],
      },
    ];

    const base: FieldMetadata[] = metadata;

    expectTypeOf(base).toBeArray();
  });

  it('round-trips through mapEachMetadataItem without losing the typed tree', () => {
    const metadata: Metadata[] = [
      { name: 'firstName', type: 'text' },
      { name: 'person', children: [{ name: 'years', type: 'age' }] },
    ];

    const mapped = mapEachMetadataItem(metadata, item => item);
    expectTypeOf(mapped).toEqualTypeOf<Metadata[]>();

    const collected: Metadata[] = [];
    mapEachMetadataItem(metadata, (item) => {
      collected.push(item);
      return item;
    });

    expectTypeOf(collected).toEqualTypeOf<Metadata[]>();
  });

  it('still provides the extended properties and rejects unknown field types', () => {
    const metadata: Metadata = {
      name: 'firstName',
      type: 'text',
      label: 'First name',
    };

    // @ts-expect-error 'bogus' is not a declared field type
    const invalid: Metadata = { name: 'x', type: 'bogus' };

    expectTypeOf(metadata).toBeObject();
    expectTypeOf(invalid).toBeObject();
  });
});
