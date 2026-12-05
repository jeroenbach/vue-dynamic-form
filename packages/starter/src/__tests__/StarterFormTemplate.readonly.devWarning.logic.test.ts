import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountInForm } from './fixtures/mountInForm';

describe('component StarterFormTemplate - readonly-without-effective-skipValidation dev warning', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Each case uses its own field name: the warn-once guard is keyed by path, and tests in this
  // file share that module-level state, so reusing one name across cases would let an earlier
  // case's warning silently suppress a later case that genuinely should (or should not) warn.

  it('warns once, naming the field, for a readonly field that still carries validation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await mountInForm({
      metadata: { name: 'warnCase1', type: 'text', fieldOptions: { label: 'Case 1' }, readonly: true, minOccurs: 1 },
    });

    const matching = warn.mock.calls.filter(call => String(call[0]).includes('"warnCase1"'));
    expect(matching).toHaveLength(1);
  });

  it('does not fire for the whole-form view recipe: form-level readonly plus form-level skipValidation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await mountInForm({
      metadata: { name: 'warnCase2', type: 'text', fieldOptions: { label: 'Case 2' }, minOccurs: 1 },
      settings: { readonly: true, skipValidation: true },
    });

    expect(warn).not.toHaveBeenCalled();
  });

  it('does not fire for a field under a statically skip-validated readonly ancestor section', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const metadata = {
      name: 'warnCase3Section',
      fieldOptions: { label: 'Section' },
      readonly: true,
      skipValidation: true,
      children: [
        { name: 'warnCase3Street', type: 'text', fieldOptions: { label: 'Street' }, minOccurs: 1 },
        { name: 'warnCase3City', type: 'text', fieldOptions: { label: 'City' }, minOccurs: 1 },
      ],
    };

    await mountInForm({ metadata });

    expect(warn).not.toHaveBeenCalled();
  });

  it('does not fire for a readonly field with no validation left to carry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await mountInForm({
      metadata: { name: 'warnCase4', type: 'text', fieldOptions: { label: 'Case 4' }, readonly: true, minOccurs: 0 },
    });

    expect(warn).not.toHaveBeenCalled();
  });
});
