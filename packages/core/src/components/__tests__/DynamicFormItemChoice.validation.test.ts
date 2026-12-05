import { flushPromises, mount } from '@vue/test-utils';
import { configure } from 'vee-validate';
import { afterEach, describe, expect, it } from 'vitest';
import TestForm from '@/examples/TestForm.vue';
import { setupState } from './DynamicFormItem.test-helpers';
import { setupState as arraySetupState } from './DynamicFormItemArray.test-helpers';
import {
  canAddChoiceOccurrence,
  combinedValidationCount,
  enablePreserveOnSwitch,
  enablePreserveOrder,
  maxOccursTotalBreach,
  setupState as setupChoiceState,
} from './DynamicFormItemChoice.test-helpers';

describe('component DynamicFormItemChoice', () => {
  afterEach(() => {
    configure({ generateMessage: undefined });
  });

  // TODO: add a check with multiple validations failing at the same time, the error messages should be displayed on the correct item.

  // ─────────────────────────────────────────────────────────────────────────
  // 1. Simple choice — two text inputs (minOccurs=1 default, maxOccurs=1 default)
  // ─────────────────────────────────────────────────────────────────────────
  describe('simple choice — two text inputs (minOccurs=1, maxOccurs=1)', () => {
    function mountSimpleChoice(message = 'Pick at least {min} in {field}') {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: message } },
        },
      });
    }

    it('shows an error when neither child is filled on submit', async () => {
      const wrapper = mountSimpleChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('Pick at least 1 in Pick One');
    });

    it('shows no error when the first child has a value', async () => {
      const wrapper = mountSimpleChoice();

      await wrapper.find('[id="pick.opt1"]').setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('shows no error when the second child has a value', async () => {
      const wrapper = mountSimpleChoice();

      await wrapper.find('[id="pick.opt2"]').setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('error clears when a value is entered and reappears when cleared again', async () => {
      const wrapper = mountSimpleChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);

      await wrapper.find('[id="pick.opt1"]').setValue('hello');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

      await wrapper.find('[id="pick.opt1"]').setValue('');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 2. Custom error messages — {0}, {min}, {field} placeholders + generateMessage
  // ─────────────────────────────────────────────────────────────────────────
  describe('xsd_choiceMinOccurs — custom error messages', () => {
    it.each`
      label       | minOccurs | message                                             | expected
      ${'Picker'} | ${1}      | ${'At least {0} option(s) required for {field}'}   | ${'At least 1 option(s) required for Picker'}
      ${'Picker'} | ${2}      | ${'At least {0} option(s) required for {field}'}   | ${'At least 2 option(s) required for Picker'}
      ${'Picker'} | ${1}      | ${'{field} requires at least {min} selection(s)'}  | ${'Picker requires at least 1 selection(s)'}
      ${'Picker'} | ${2}      | ${'{field} requires at least {min} selection(s)'}  | ${'Picker requires at least 2 selection(s)'}
    `('shows "$expected" for minOccurs=$minOccurs with message "$message"', async ({ label, minOccurs, message, expected }: any) => {
      const maxOccurs = Math.max(3, minOccurs + 1);
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label },
            minOccurs,
            maxOccurs,
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              { name: 'opt3', fieldOptions: { label: 'Option 3' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: message } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain(expected);
    });

    it('falls back to configure.generateMessage when no settings message is provided', async () => {
      configure({
        generateMessage: ctx =>
          `${ctx.field}: needs ${(ctx.rule?.params as unknown[])?.[0]} choice(s)`,
      });

      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Picker' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: {} },
        },
      });

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('Picker: needs 1 choice(s)');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3. Optional choice — minOccurs=0
  // ─────────────────────────────────────────────────────────────────────────
  describe('optional choice — minOccurs=0', () => {
    function mountOptionalChoice() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            minOccurs: 0,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'At least {min} required' } },
        },
      });
    }

    it('shows no error when neither child is filled on submit', async () => {
      const wrapper = mountOptionalChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('shows no error when one child has a value', async () => {
      const wrapper = mountOptionalChoice();

      await wrapper.find('[id="pick.opt1"]').setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4. Disabled choice — maxOccurs=0
  // ─────────────────────────────────────────────────────────────────────────
  describe('disabled choice — maxOccurs=0', () => {
    function mountDisabledChoice() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            maxOccurs: 0,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'At least {min} required' } },
        },
      });
    }

    it('shows no validation error on submit', async () => {
      const wrapper = mountDisabledChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 5. Multi-slot choice — minOccurs=2, maxOccurs=3 (children rendered as arrays)
  // ─────────────────────────────────────────────────────────────────────────
  describe('multi-slot choice — minOccurs=2, maxOccurs=3 (children as arrays)', () => {
    function mountMultiSlotChoice() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick Two' },
            minOccurs: 2,
            maxOccurs: 3,
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'At least {min} of {field} required' } },
        },
      });
    }

    it('shows error when 0 slots are filled (< 2 required)', async () => {
      const wrapper = mountMultiSlotChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('At least 2 of Pick Two required');
    });

    it('shows error when only 1 slot is filled (< 2 required)', async () => {
      const wrapper = mountMultiSlotChoice();
      await flushPromises();

      await wrapper.find('[data-testid="pick.opt1-add-button"]').trigger('click');
      await flushPromises();

      await wrapper.findAll('input')[0].setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('At least 2 of Pick Two required');
    });

    it('shows no error when 2 different children each have a value (2 slots filled)', async () => {
      const wrapper = mountMultiSlotChoice();
      await flushPromises();

      await wrapper.find('[data-testid="pick.opt1-add-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.opt2-add-button"]').trigger('click');
      await flushPromises();

      const inputs = wrapper.findAll('input');
      await inputs[0].setValue('hello');
      await inputs[1].setValue('world');

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('error disappears once minOccurs is met and reappears when a value is cleared', async () => {
      const wrapper = mountMultiSlotChoice();
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);

      await wrapper.find('[data-testid="pick.opt1-add-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.opt2-add-button"]').trigger('click');
      await flushPromises();

      const inputs = wrapper.findAll('input');
      await inputs[0].setValue('hello');
      await inputs[1].setValue('world');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

      await inputs[1].setValue('');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 6. Single child — choice logic bypassed, child validates independently
  // ─────────────────────────────────────────────────────────────────────────
  describe('single child choice — choice logic bypassed', () => {
    it('no choice-level error shown on submit when child is empty', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', fieldOptions: { label: 'Only Option' } }],
          }],
          settings: { messages: { choiceMinOccurs: 'Choice error' } },
        },
      });

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('the single child still validates as required (minOccurs=1)', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', fieldOptions: { label: 'Only Option' } }],
          }],
          settings: {},
        },
      });

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.only-error-message"]').exists()).toBe(true);
    });

    it('no error when the single child has a value', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', fieldOptions: { label: 'Only Option' } }],
          }],
          settings: {},
        },
      });

      await wrapper.find('[id="pick.only"]').setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.only-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 7. Nested choices — choice whose branches are themselves choice fields
  // ─────────────────────────────────────────────────────────────────────────
  describe('nested choices — each branch is itself a choice field', () => {
    function mountNestedChoices() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'outer',
            fieldOptions: { label: 'Outer Choice' },
            choice: [
              {
                name: 'branchA',
                fieldOptions: { label: 'Branch A' },
                choice: [
                  { name: 'a1', fieldOptions: { label: 'A1' } },
                  { name: 'a2', fieldOptions: { label: 'A2' } },
                ],
              },
              {
                name: 'branchB',
                fieldOptions: { label: 'Branch B' },
                choice: [
                  { name: 'b1', fieldOptions: { label: 'B1' } },
                  { name: 'b2', fieldOptions: { label: 'B2' } },
                ],
              },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'At least {min} required in {field}' } },
        },
      });
    }

    it('outer choice shows error when nothing is filled', async () => {
      const wrapper = mountNestedChoices();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer-error-message"]').text())
        .toContain('At least 1 required in Outer Choice');
    });

    it('inner branches show no error on submit when nothing filled — minOccursOverride=0 propagated from outer', async () => {
      const wrapper = mountNestedChoices();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer.branchA-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="outer.branchB-error-message"]').exists()).toBe(false);
    });

    it('filling a1 clears the outer error', async () => {
      const wrapper = mountNestedChoices();

      await wrapper.find('[id="outer.branchA.a1"]').setValue('hello');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 8. Multi-layer — outer choice with group children that contain inner choices
  // ─────────────────────────────────────────────────────────────────────────
  describe('multi-layer — group children each containing an inner choice field', () => {
    function mountMultiLayerChoice() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'outer',
            fieldOptions: { label: 'Outer Choice' },
            choice: [
              {
                name: 'group1',
                fieldOptions: { label: 'Group 1' },
                children: [{
                  name: 'innerA',
                  fieldOptions: { label: 'Inner A' },
                  choice: [
                    { name: 'a1', fieldOptions: { label: 'A1' }, restriction: { minLength: 3 } },
                    { name: 'a2', fieldOptions: { label: 'A2' } },
                  ],
                }],
              },
              {
                name: 'group2',
                fieldOptions: { label: 'Group 2' },
                children: [{
                  name: 'innerB',
                  fieldOptions: { label: 'Inner B' },
                  choice: [
                    { name: 'b1', fieldOptions: { label: 'B1' } },
                    { name: 'b2', fieldOptions: { label: 'B2' } },
                  ],
                }],
              },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'At least {min} required in {field}', minLength: 'Min length of {field} is {length}' } },
        },
      });
    }

    it('outer shows error on submit when nothing is filled', async () => {
      const wrapper = mountMultiLayerChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer-error-message"]').text())
        .toContain('At least 1 required in Outer Choice');
    });

    it('inner choices show no error — minOccursOverride=0 propagates from outer through the group', async () => {
      const wrapper = mountMultiLayerChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      // Both inner choices should be optional (no errors) since their parent groups are optional
      expect(wrapper.find('[data-testid="outer.group1.innerA-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="outer.group2.innerB-error-message"]').exists()).toBe(false);
    });

    it('filling a1 (inside group1.innerA) clears the outer error, but also validates', async () => {
      const wrapper = mountMultiLayerChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await wrapper.find('[id="outer.group1.innerA.a1"]').setValue('h');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer.group1.innerA.a1-error-message"]').text())
        .toContain('Min length of A1 is 3');

      expect(wrapper.find('[data-testid="outer-error-message"]').exists()).toBe(false);

      await wrapper.find('[id="outer.group1.innerA.a1"]').setValue('hello');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer.group1.innerA.a1-error-message"]').exists())
        .toBe(false);
    });

    it('inner choice of the active group shows error when its own selection is missing', async () => {
      // Activate group1 by giving innerA a value, then clear it so innerA has no value
      // but group1 is now the "active" choice (outer knows group1 has values)
      // In this edge case: innerA becomes required (minOccursOverride clears once group1 is active)
      const wrapper = mountMultiLayerChoice();

      // Fill a1 to make group1 active
      await wrapper.find('[id="outer.group1.innerA.a1"]').setValue('hello');
      await flushPromises();

      // Clear a1 — outer still knows group1 "was" selected but now group1.valuesCount=0
      // → outer resets group1's minOccursOverride to 0 (optional again)
      // → innerA becomes optional again (no error shown)
      await wrapper.find('[id="outer.group1.innerA.a1"]').setValue('');
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      // innerA is optional again (outer treats group1 as unchosen), no innerA error
      expect(wrapper.find('[data-testid="outer.group1.innerA-error-message"]').exists()).toBe(false);
      // outer error reappears since no group is chosen
      expect(wrapper.find('[data-testid="outer-error-message"]').exists()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 9. Explicit selection — xsd_choiceMinOccurs parity
  // ─────────────────────────────────────────────────────────────────────────
  describe('explicit selection — xsd_choiceMinOccurs parity', () => {
    function mountExplicitRequiredChoice() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
              { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Pick at least {min} in {field}' } },
        },
      });
    }

    it('shows an error when nothing is selected on submit', async () => {
      const wrapper = mountExplicitRequiredChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('Pick at least 1 in Pick One');
    });

    it('clears the error the moment a branch is selected, even with no field inside it filled in', async () => {
      const wrapper = mountExplicitRequiredChoice();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);

      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('reappears when switching away from the only selected branch', async () => {
      const wrapper = mountExplicitRequiredChoice();

      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

      await wrapper.find('[data-testid="pick.selfServe-remove-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
    });

    it('removing a branch that was active purely via loaded values re-triggers the choice-required error', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
              { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Pick at least {min} in {field}' } },
          initialValues: { pick: { selfServe: 'hello' } },
        },
      });
      await flushPromises();

      // A loaded branch already satisfies the required choice.
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

      await wrapper.find('[data-testid="pick.selfServe-remove-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
    });

    it('the selected branch\'s own required fields still validate independently of the choice-level error', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
              {
                name: 'guidedRollout',
                fieldOptions: { label: 'Guided Rollout' },
                children: [{ name: 'contactEmail', fieldOptions: { label: 'Contact Email' } }],
              },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Choice required' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="pick.guidedRollout-add-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      // Selection alone satisfies the choice-level minimum...
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      // ...but the branch's own required field still enforces its own content independently.
      expect(wrapper.find('[data-testid="pick.guidedRollout.contactEmail-error-message"]').exists()).toBe(true);
    });

    // ───────────────────────────────────────────────────────────────────────
    // maxOccurs > 1, placed beside the maxOccurs:1 cases above so both
    // cardinalities are visible side by side.
    // ───────────────────────────────────────────────────────────────────────
    describe('maxOccurs > 1', () => {
      function mountExplicitRequiredRepeatableChoice() {
        return mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              maxOccurs: 3,
              fieldOptions: { label: 'Pick Several' },
              choice: [
                { name: 'apiEndpoint', maxOccurs: 2, fieldOptions: { label: 'Api Endpoint' } },
                { name: 'crmExport', maxOccurs: 2, fieldOptions: { label: 'Crm Export' } },
              ],
            }],
            settings: { messages: { choiceMinOccurs: 'Pick at least {min} in {field}' } },
          },
        });
      }

      it('shows an error when nothing is added on submit', async () => {
        const wrapper = mountExplicitRequiredRepeatableChoice();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text())
          .toContain('Pick at least 1 in Pick Several');
      });

      it('clears the error the moment an occurrence is added, even with no field inside it filled in', async () => {
        const wrapper = mountExplicitRequiredRepeatableChoice();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);

        await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      });

      it('reappears once the only occurrence is removed again', async () => {
        const wrapper = mountExplicitRequiredRepeatableChoice();

        await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        await wrapper.find('[data-testid="pick.apiEndpoint[0]-remove-choice-button"]').trigger('click');
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      });

      it('the occurrence\'s own required fields still validate independently once the occurrence holds some data', async () => {
        // An occurrence is an array item (part-of-array-field), so — matching plain array-item
        // semantics elsewhere in the codebase — its own children stay optional until the
        // occurrence holds any data at all; once it does, its own required fields enforce their
        // content independently of the (already-satisfied) choice-level minimum.
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              maxOccurs: 3,
              fieldOptions: { label: 'Pick Several' },
              choice: [
                {
                  name: 'apiEndpoint',
                  maxOccurs: 2,
                  fieldOptions: { label: 'Api Endpoint' },
                  children: [
                    { name: 'url', fieldOptions: { label: 'Url' } },
                    { name: 'token', fieldOptions: { label: 'Token' } },
                  ],
                },
                { name: 'crmExport', maxOccurs: 2, fieldOptions: { label: 'Crm Export' } },
              ],
            }],
            settings: { messages: { choiceMinOccurs: 'Choice required' } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
        await flushPromises();
        await wrapper.find('[id="pick.apiEndpoint[0].token"]').setValue('secret');
        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        // Adding the occurrence alone satisfies the choice-level minimum...
        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
        // ...but the occurrence's own required field still enforces its own content, once touched.
        expect(wrapper.find('[data-testid="pick.apiEndpoint[0].url-error-message"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="pick.apiEndpoint[0].token-error-message"]').exists()).toBe(false);
      });

      describe('preserveOrder', () => {
        function objectBranchesMetadata() {
          return [{
            name: 'pick',
            explicitChoiceSelection: true,
            maxOccurs: 3,
            fieldOptions: { label: 'Pick Several' },
            choice: [
              {
                name: 'apiEndpoint',
                maxOccurs: 2,
                fieldOptions: { label: 'Api Endpoint' },
                children: [
                  { name: 'url', fieldOptions: { label: 'Url' } },
                  { name: 'token', fieldOptions: { label: 'Token' } },
                ],
              },
              {
                name: 'crmExport',
                maxOccurs: 2,
                fieldOptions: { label: 'Crm Export' },
                children: [{ name: 'system', fieldOptions: { label: 'System' } }],
              },
            ],
          }];
        }

        it('the occurrence\'s own required field still validates independently once order is written into it', async () => {
          const wrapper = mount(TestForm, {
            attachTo: document.body,
            props: {
              metadata: enablePreserveOrder(objectBranchesMetadata(), 'pick'),
              settings: { messages: { choiceMinOccurs: 'Choice required' } },
            },
          });
          await flushPromises();

          await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
          await flushPromises();
          await wrapper.find('[id="pick.apiEndpoint[0].token"]').setValue('secret');
          await wrapper.find('[data-testid="submit"]').trigger('click');
          await flushPromises();

          // Adding the order-bearing occurrence alone satisfies the choice-level minimum,
          // exactly as it does without preserveOrder...
          expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
          // ...but the occurrence's own required field still enforces its own content.
          expect(wrapper.find('[data-testid="pick.apiEndpoint[0].url-error-message"]').exists()).toBe(true);
          expect(wrapper.find('[data-testid="pick.apiEndpoint[0].token-error-message"]').exists()).toBe(false);
        });

        it('leaves canAddChoiceOccurrence and the choice-level error identical across an identical add/remove sequence, preserveOrder on vs off', async () => {
          function metadata(preserveOrderOn: boolean) {
            const base = objectBranchesMetadata();
            return preserveOrderOn ? enablePreserveOrder(base, 'pick') : base;
          }

          async function runSequence(wrapper: ReturnType<typeof mount>) {
            const observed: { canAdd: boolean, hasError: boolean }[] = [];
            async function record() {
              await wrapper.find('[data-testid="submit"]').trigger('click');
              await flushPromises();
              observed.push({
                canAdd: canAddChoiceOccurrence(wrapper, 'pick', 'apiEndpoint'),
                hasError: wrapper.find('[data-testid="pick-error-message"]').exists(),
              });
            }

            await record();
            await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
            await flushPromises();
            await record();
            await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
            await flushPromises();
            await record();
            await wrapper.find('[data-testid="pick.apiEndpoint[0]-remove-choice-button"]').trigger('click');
            await flushPromises();
            await record();
            return observed;
          }

          const withPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: metadata(true) } });
          const withoutPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: metadata(false) } });
          await flushPromises();

          const withResults = await runSequence(withPreserveOrder);
          const withoutResults = await runSequence(withoutPreserveOrder);

          expect(withResults).toEqual(withoutResults);
        });

        it('marks the occurrence\'s own not-yet-filled required fields as required immediately, since writing order already satisfies checkTreeHasValue', async () => {
          // Not byte-identical to the off case: writing `order` on push already makes the
          // occurrence "have a value" for checkTreeHasValue, the same signal the validation
          // semantics analysis already accepts flips valuesCount from 0 to 1 (Validation
          // semantics of the persisted order field). That same signal also lifts the plain
          // array-item relaxation that otherwise keeps an empty occurrence's own children
          // optional until touched, so its required indicator appears one step earlier than
          // without preserveOrder. This is not a defect; order is real submitted data by
          // design, and xsd_choiceMinOccurs, the shared budget, and submit-time validation
          // itself stay unaffected (see the tests above).
          const withPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: enablePreserveOrder(objectBranchesMetadata(), 'pick') } });
          const withoutPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: objectBranchesMetadata() } });
          await flushPromises();

          await withPreserveOrder.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
          await withoutPreserveOrder.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
          await flushPromises();

          expect(withPreserveOrder.find('label[for="pick.apiEndpoint[0].url"]').text()).toContain('*');
          expect(withoutPreserveOrder.find('label[for="pick.apiEndpoint[0].url"]').text()).not.toContain('*');
        });

        it('renders identical DOM (aside from render-count telemetry) to the preserveOrder-off case once each occurrence\'s own fields hold real data', async () => {
          // Once a field is actually filled in, checkTreeHasValue is already true regardless of
          // preserveOrder, so the required-indicator timing difference above cannot arise. The
          // extra render each field took earlier (optional -> required, then filled) still shows
          // up in the hidden analytics render-count telemetry, so that alone is stripped out
          // before comparing; every other node, attribute and label is byte-identical, since
          // order carries no slot prop and no DOM footprint of its own.
          function withoutRenderCountTelemetry(html: string) {
            return html.replace(/(data-testid="[^"]*-analytics-render-count">)\d+</g, '$1<');
          }

          async function runSequence(wrapper: ReturnType<typeof mount>) {
            await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
            await flushPromises();
            await wrapper.find('[id="pick.apiEndpoint[0].url"]').setValue('https://example.com');
            await flushPromises();
            await wrapper.find('[id="pick.apiEndpoint[0].token"]').setValue('secret');
            await flushPromises();
            await wrapper.find('[data-testid="pick.crmExport-add-choice-button"]').trigger('click');
            await flushPromises();
            await wrapper.find('[id="pick.crmExport[0].system"]').setValue('salesforce');
            await flushPromises();
          }

          const withPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: enablePreserveOrder(objectBranchesMetadata(), 'pick') } });
          const withoutPreserveOrder = mount(TestForm, { attachTo: document.body, props: { metadata: objectBranchesMetadata() } });
          await flushPromises();

          await runSequence(withPreserveOrder);
          await runSequence(withoutPreserveOrder);

          expect(withoutRenderCountTelemetry(withPreserveOrder.html())).toBe(withoutRenderCountTelemetry(withoutPreserveOrder.html()));
        });
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 9a2. presenceValue: effectiveValuesCount sourced from activeChoiceOccurrences
  // ─────────────────────────────────────────────────────────────────────────
  describe('presenceValue: xsd_choiceMinOccurs on reload', () => {
    function mountPresenceValueChoice(initialValues?: Record<string, any>) {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'express', presenceValue: true, fieldOptions: { label: 'Express Checkout' } },
              { name: 'email', type: 'group', fieldOptions: { label: 'Email' }, children: [
                { name: 'address', fieldOptions: { label: 'Email address' } },
              ] },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Pick at least {min} in {field}' } },
          initialValues,
        },
      });
    }

    it('a reloaded presence-marked branch (explicitlySelectedBranch still null) counts toward xsd_choiceMinOccurs and submits without error', async () => {
      const wrapper = mountPresenceValueChoice({ pick: { express: true } });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('is a no-op for the same-session click-selected path, identical to before this story', async () => {
      const wrapper = mountPresenceValueChoice();
      await flushPromises();

      await wrapper.find('[data-testid="pick.express-add-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('still shows the choice-required error when nothing is selected and nothing is loaded', async () => {
      const wrapper = mountPresenceValueChoice();
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 9b. Explicit selection — xsd_choiceMinOccurs counts in choice-occurrence units
  // ─────────────────────────────────────────────────────────────────────────
  describe('explicit selection — xsd_choiceMinOccurs counts in choice-occurrence units', () => {
    function mountChoiceUnitValidation() {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            minOccurs: 2,
            maxOccurs: 5,
            fieldOptions: { label: 'Pick Several' },
            choice: [
              { name: 'apiEndpoint', maxOccurs: 2, fieldOptions: { label: 'Api Endpoint' } },
              { name: 'crmExport', maxOccurs: 2, fieldOptions: { label: 'Crm Export' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Pick at least {min}' } },
        },
      });
    }

    it('2 items of one maxOccurs:2 branch count as 1 choice occurrence, still below minOccurs:2', async () => {
      const wrapper = mountChoiceUnitValidation();
      await flushPromises();

      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('Pick at least 2');
    });

    it('adding an item of a second branch satisfies the minimum', async () => {
      const wrapper = mountChoiceUnitValidation();
      await flushPromises();

      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.crmExport-add-choice-button"]').trigger('click');
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('a third item of the first branch also satisfies the minimum (2 choice slots consumed)', async () => {
      const wrapper = mountChoiceUnitValidation();
      await flushPromises();

      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.apiEndpoint-add-choice-button"]').trigger('click');
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 10. Explicit selection — single-branch degenerate case
  // ─────────────────────────────────────────────────────────────────────────
  describe('explicit selection — single-branch degenerate case', () => {
    it('shows the choice-level required error before selection, then validates the branch\'s own field after selection', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', fieldOptions: { label: 'Only Option' } }],
          }],
          settings: { messages: { choiceMinOccurs: 'Choice required' } },
        },
      });

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('Choice required');
      // A single-branch explicit choice still evaluates combinedValidation (unlike auto mode's
      // singleChild bypass): exactly one rule (xsd_choiceMinOccurs) is present.
      expect(combinedValidationCount(wrapper, 'pick')).toBe(1);

      await wrapper.find('[data-testid="pick.only-add-choice-button"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.only-error-message"]').exists()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 11. Preserve-on-switch — touched/validation reset
  // ─────────────────────────────────────────────────────────────────────────
  describe('preserve-on-switch — touched/validation reset', () => {
    function mountPreserveOnSwitchRequiredChoice() {
      const metadata = enablePreserveOnSwitch([{
        name: 'pick',
        explicitChoiceSelection: true,
        fieldOptions: { label: 'Pick One' },
        choice: [
          { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
          { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
        ],
      }], 'pick');

      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata,
          settings: { messages: { required: '{field} is required' } },
        },
      });
    }

    it('a restored field is a genuinely fresh field registration: touched resets to false, and it is valid with no stale error carried over', async () => {
      const wrapper = mountPreserveOnSwitchRequiredChoice();
      await flushPromises();

      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await flushPromises();

      const input = wrapper.find('[id="pick.selfServe"]');
      await input.setValue('hello');
      await input.trigger('blur');
      await flushPromises();

      const idBeforeSwitch = setupState(wrapper, 'pick.selfServe')?.fieldContext.meta.id;
      expect(setupState(wrapper, 'pick.selfServe')?.fieldContext.meta.touched).toBe(true);

      await wrapper.find('[data-testid="pick.guidedRollout-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await flushPromises();

      // The restored data is present...
      expect((wrapper.find('[id="pick.selfServe"]').element as HTMLInputElement).value).toBe('hello');
      // ...as a genuinely new field registration (a fresh vee-validate field id, not the same
      // instance that was touched before switching away)...
      expect(setupState(wrapper, 'pick.selfServe')?.fieldContext.meta.id).not.toBe(idBeforeSwitch);
      // ...so its own touched flag is fresh, not carried over from before the switch.
      expect(setupState(wrapper, 'pick.selfServe')?.fieldContext.meta.touched).toBe(false);
      // No stale error carries over either: the restored value is valid.
      expect(setupState(wrapper, 'pick.selfServe')?.fieldContext.meta.valid).toBe(true);
      expect(wrapper.find('[data-testid="pick.selfServe-error-message"]').exists()).toBe(false);
    });

    it('companion: restoring a stash where a required field was left empty shows no error immediately after restore', async () => {
      const wrapper = mountPreserveOnSwitchRequiredChoice();
      await flushPromises();

      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await flushPromises();
      // selfServe is left empty on purpose.

      await wrapper.find('[data-testid="pick.guidedRollout-add-choice-button"]').trigger('click');
      await flushPromises();
      await wrapper.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.selfServe-error-message"]').exists()).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 12. Array occurrence maximum inside a choice branch, a regression check.
  // No DynamicFormItemChoice code changes here; the branch renders as a plain
  // DynamicFormItemArray and is validated by that component's own combinedValidation.
  // ─────────────────────────────────────────────────────────────────────────
  describe('branch array loaded over its own maxOccurs', () => {
    it('fails xsd_maxOccurs on the branch\'s own -array slot, the same way a top-level array does', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'apiEndpoint', maxOccurs: 2, fieldOptions: { label: 'Api Endpoint' } },
              { name: 'crmExport', fieldOptions: { label: 'Crm Export' } },
            ],
          }] as any,
          initialValues: { pick: { apiEndpoint: ['a', 'b', 'c'] } },
          settings: { messages: { maxOccurs: 'At most {max} allowed for {field}' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.apiEndpoint-error-message"]').text())
        .toContain('At most 2 allowed for Api Endpoint');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 13. xsd_choiceMaxOccurs: over-limit choice-occurrence count
  // ─────────────────────────────────────────────────────────────────────────
  describe('xsd_choiceMaxOccurs', () => {
    describe('auto mode', () => {
      it('fails when two branches hold values loaded via initialValues, over the default maxOccurs:1', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a', opt2: 'b' } },
            settings: { messages: { choiceMaxOccurs: 'At most {max} in {field}' } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text())
          .toContain('At most 1 in Pick One');
      });

      it('passes at exactly maxOccurs:1 and strictly under (minOccurs:0, no value)', async () => {
        const atCap = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a' } },
          },
        });
        await flushPromises();
        await atCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(atCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        const underCap = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              minOccurs: 0,
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
          },
        });
        await flushPromises();
        await underCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(underCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      });
    });

    describe('explicit selection with maxOccurs:1', () => {
      it('fails when two branches hold values loaded via initialValues, with no addChoiceOccurrence call', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
                { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
              ],
            }],
            initialValues: { pick: { selfServe: 'a', guidedRollout: 'b' } },
            settings: { messages: { choiceMaxOccurs: 'At most {max} in {field}' } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text())
          .toContain('At most 1 in Pick One');
      });

      it('passes at exactly maxOccurs:1 and strictly under (minOccurs:0, nothing selected)', async () => {
        const atCap = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
                { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
              ],
            }],
          },
        });
        await flushPromises();
        await atCap.find('[data-testid="pick.selfServe-add-choice-button"]').trigger('click');
        await flushPromises();
        await atCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(atCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        const underCap = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              minOccurs: 0,
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'selfServe', fieldOptions: { label: 'Self Serve' } },
                { name: 'guidedRollout', fieldOptions: { label: 'Guided Rollout' } },
              ],
            }],
          },
        });
        await flushPromises();
        await underCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(underCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      });
    });

    describe('explicit selection with maxOccurs>1 (batched units)', () => {
      function mountBatchedChoice(initialValues: Record<string, unknown>) {
        return mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              explicitChoiceSelection: true,
              maxOccurs: 3,
              fieldOptions: { label: 'Pick Several' },
              choice: [
                { name: 'branchA', maxOccurs: 2, fieldOptions: { label: 'Branch A' } },
                { name: 'branchB', fieldOptions: { label: 'Branch B' } },
              ],
            }],
            initialValues,
            settings: { messages: { choiceMaxOccurs: 'At most {max} in {field}' } },
          },
        });
      }

      it('fails when the batched choice-occurrence units exceed maxOccurs (5 branchA items + 1 branchB item = 4 units > 3)', async () => {
        const wrapper = mountBatchedChoice({ pick: { branchA: ['a', 'b', 'c', 'd', 'e'], branchB: ['x'] } });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text())
          .toContain('At most 3 in Pick Several');
      });

      it('passes at exactly maxOccurs:3 (6 branchA items batched to 3 units) and strictly under (1 item, 1 unit)', async () => {
        const atCap = mountBatchedChoice({ pick: { branchA: ['a', 'b', 'c', 'd', 'e', 'f'] } });
        await flushPromises();
        await atCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(atCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        const underCap = mountBatchedChoice({ pick: { branchA: ['a'] } });
        await flushPromises();
        await underCap.find('[data-testid="submit"]').trigger('click');
        await flushPromises();
        expect(underCap.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      });
    });

    describe('mutual exclusivity with xsd_choiceMinOccurs', () => {
      it('over-limit: only xsd_choiceMaxOccurs is present, never both', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a', opt2: 'b' } },
            settings: { messages: { choiceMaxOccurs: 'max rule fired', choiceMinOccurs: 'min rule fired' } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(combinedValidationCount(wrapper, 'pick')).toBe(1);
        expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('max rule fired');
      });

      it('under-min: only xsd_choiceMinOccurs is present, never both', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            settings: { messages: { choiceMaxOccurs: 'max rule fired', choiceMinOccurs: 'min rule fired' } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(combinedValidationCount(wrapper, 'pick')).toBe(1);
        expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('min rule fired');
      });
    });

    describe('custom error messages', () => {
      it.each`
        label       | message                                       | expected
        ${'Picker'} | ${'At most {0} option(s) allowed for {field}'} | ${'At most 1 option(s) allowed for Picker'}
        ${'Picker'} | ${'{field} allows at most {max} selection(s)'} | ${'Picker allows at most 1 selection(s)'}
      `('shows "$expected" with message "$message"', async ({ label, message, expected }: any) => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a', opt2: 'b' } },
            settings: { messages: { choiceMaxOccurs: message } },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain(expected);
      });

      it('falls back to configure.generateMessage when no settings message is provided', async () => {
        configure({
          generateMessage: ctx =>
            `${ctx.field}: allows ${(ctx.rule?.params as unknown[])?.[0]} at most`,
        });

        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Picker' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a', opt2: 'b' } },
            settings: { messages: {} },
          },
        });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text())
          .toContain('Picker: allows 1 at most');
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 14. maxOccursTotal backstop: per-branch opt-in total-occurrence cap
  // ─────────────────────────────────────────────────────────────────────────
  describe('maxOccursTotal backstop', () => {
    function mountBranchWithTotal(initialValues: Record<string, unknown>) {
      return mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            maxOccurs: 3,
            fieldOptions: { label: 'Pick Several' },
            choice: [
              { name: 'branchA', maxOccurs: 3, maxOccursTotal: 4, fieldOptions: { label: 'Branch A' } },
            ],
          }] as any,
          initialValues,
          settings: { messages: { maxOccursTotal: 'At most {max} total for {field}' } },
        },
      });
    }

    it('fires for a branch loaded past its own maxOccursTotal, explicit maxOccurs>1, where xsd_choiceMaxOccurs does not fire', async () => {
      const wrapper = mountBranchWithTotal({ pick: { branchA: ['a', 'b', 'c', 'd', 'e'] } });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('At most 4 total for Pick Several');
      expect(combinedValidationCount(wrapper, 'pick')).toBe(1);
    });

    it('passes at exactly maxOccursTotal (the "Add" affordance is already disabled there, so it can only be reached at all through loaded data)', async () => {
      const wrapper = mountBranchWithTotal({ pick: { branchA: ['a', 'b', 'c', 'd'] } });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      expect(maxOccursTotalBreach(wrapper, 'pick')).toBeUndefined();
      expect(wrapper.find('[data-testid="pick.branchA-add-choice-button"]').attributes('disabled')).not.toBeUndefined();
    });

    it('reads the count structurally: removing a breaching branch back down to the cap clears the error, no stale caching', async () => {
      const wrapper = mountBranchWithTotal({ pick: { branchA: ['a', 'b', 'c', 'd', 'e'] } });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      expect(maxOccursTotalBreach(wrapper, 'pick')).toBe(4);

      await wrapper.find('[data-testid="pick.branchA[4]-remove-choice-button"]').trigger('click');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      expect(maxOccursTotalBreach(wrapper, 'pick')).toBeUndefined();
    });

    it('never appears when no branch declares maxOccursTotal, regardless of raw count up to the shared budget', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            maxOccurs: 3,
            fieldOptions: { label: 'Pick Several' },
            choice: [
              { name: 'branchA', maxOccurs: 3, fieldOptions: { label: 'Branch A' } },
            ],
          }] as any,
          initialValues: { pick: { branchA: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(combinedValidationCount(wrapper, 'pick')).toBeLessThanOrEqual(1);
      expect(maxOccursTotalBreach(wrapper, 'pick')).toBeUndefined();
    });

    it('reports the first offending branch\'s cap in declaration order, naming no branch, when several branches breach at once', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            maxOccurs: 20,
            minOccurs: 0,
            fieldOptions: { label: 'Pick Group' },
            choice: [
              { name: 'branchA', maxOccursTotal: 2, fieldOptions: { label: 'Branch A' } },
              { name: 'branchB', maxOccursTotal: 10, fieldOptions: { label: 'Branch B' } },
            ],
          }] as any,
          initialValues: {
            pick: {
              branchA: [1, 2, 3, 4, 5],
              branchB: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
            },
          },
          settings: { messages: { maxOccursTotal: '{field} allows at most {max} ({0})' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      const message = wrapper.find('[data-testid="pick-error-message"]').text();
      expect(message).toContain('Pick Group');
      expect(message).toContain('2');
      expect(message).not.toContain('10');
      expect(message).not.toContain('branchA');
      expect(message).not.toContain('branchB');
    });

    it('is pushed last: a co-occurring xsd_choiceMinOccurs failure wins the displayed message, both remain present', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            minOccurs: 3,
            maxOccurs: 5,
            fieldOptions: { label: 'Pick Several' },
            choice: [
              { name: 'solo', maxOccurs: 3, maxOccursTotal: 1, fieldOptions: { label: 'Solo' } },
            ],
          }] as any,
          initialValues: { pick: { solo: ['a', 'b'] } },
          settings: {
            messages: {
              choiceMinOccurs: 'min rule fired',
              maxOccursTotal: 'total rule fired',
            },
          },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      // Both rules are present in the underlying list...
      expect(combinedValidationCount(wrapper, 'pick')).toBe(2);
      // ...but vee-validate's validator chain bails on the first failure by default, so only the
      // first rule (xsd_choiceMinOccurs, pushed before maxOccursTotal) ever reaches errorMessage.
      // This is the ordering guarantee itself: if maxOccursTotal were ever pushed first, this
      // assertion would flip to the total-rule message instead.
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('min rule fired');
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).not.toContain('total rule fired');
    });

    it('auto-mode double-error: both the branch\'s own xsd_maxOccurs and the choice-level maxOccursTotal fire, neither suppressing the other', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            minOccurs: 0,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'branchA', maxOccurs: 3, maxOccursTotal: 2, fieldOptions: { label: 'Branch A' } },
              { name: 'branchB', fieldOptions: { label: 'Branch B' } },
            ],
          }] as any,
          initialValues: { pick: { branchA: ['a', 'b', 'c'] } },
          settings: {
            messages: {
              maxOccurs: 'branch array rule fired',
              maxOccursTotal: 'choice aggregate rule fired',
            },
          },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.branchA-error-message"]').text())
        .toContain('branch array rule fired');
      expect(wrapper.find('[data-testid="pick-error-message"]').text())
        .toContain('choice aggregate rule fired');
    });

    describe('timing mirrors xsd_choiceMinOccurs (no eager error on mount)', () => {
      it('auto-mode over-limit: no error before submit, appears after submit', async () => {
        const wrapper = mount(TestForm, {
          attachTo: document.body,
          props: {
            metadata: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
            initialValues: { pick: { opt1: 'a', opt2: 'b' } },
          },
        });
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      });

      it('maxOccursTotal over-limit: no error before submit, appears after submit', async () => {
        const wrapper = mountBranchWithTotal({ pick: { branchA: ['a', 'b', 'c', 'd', 'e'] } });
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      });
    });

    describe('custom error messages', () => {
      it.each`
        message                                          | expected
        ${'At most {0} total item(s) for {field}'}       | ${'At most 4 total item(s) for Pick Several'}
        ${'{field} allows at most {max} total item(s)'}  | ${'Pick Several allows at most 4 total item(s)'}
      `('shows "$expected" with message "$message"', async ({ message, expected }: any) => {
        const wrapper = mountBranchWithTotal({ pick: { branchA: ['a', 'b', 'c', 'd', 'e'] } });
        wrapper.setProps({ settings: { messages: { maxOccursTotal: message } } });
        await flushPromises();

        await wrapper.find('[data-testid="submit"]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain(expected);
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 15. Edge cases for the two new rules
  // ─────────────────────────────────────────────────────────────────────────
  describe('xsd_choiceMaxOccurs / maxOccursTotal edge cases', () => {
    it('singleChild fast path (auto mode) stays fully bypassed regardless of the lone branch\'s own occurrence count', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', maxOccurs: 5, fieldOptions: { label: 'Only Option' } }],
          }] as any,
          initialValues: { pick: { only: ['a', 'b', 'c', 'd', 'e', 'f'] } },
        },
      });
      await flushPromises();

      expect(setupChoiceState(wrapper, 'pick')?.combinedValidation).toBeUndefined();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('singleChild: a validation rule declared on the hosting field itself still runs, even though the choice-level rules are bypassed', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            validation: (value: any) => value?.only === 'secret' ? true : 'pick needs its secret value',
            choice: [{ name: 'only', fieldOptions: { label: 'Only Option' } }],
          }] as any,
        },
      });
      await flushPromises();

      await wrapper.find('[id="pick.only"]').setValue('wrong');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('pick needs its secret value');

      await wrapper.find('[id="pick.only"]').setValue('secret');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="isSubmitted"]').exists()).toBe(true);
    });

    it('a disabled choice (maxOccurs:0) stays inert for maxOccursTotal, even loaded past a branch\'s declared cap', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            maxOccurs: 0,
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', maxOccursTotal: 1, fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }] as any,
          initialValues: { pick: { opt1: ['a', 'b', 'c', 'd', 'e'] } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(combinedValidationCount(wrapper, 'pick')).toBe(0);
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('maxOccursTotal fires the same way for a repeatable choice nested inside an array item', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'projectContacts',
            maxOccurs: 3,
            minOccurs: 0,
            autoAddMinOccurs: false,
            fieldOptions: { label: 'Project Contacts' },
            children: [{
              name: 'certifications',
              explicitChoiceSelection: true,
              maxOccurs: 3,
              minOccurs: 0,
              fieldOptions: { label: 'Certifications' },
              choice: [
                { name: 'basic', maxOccurs: 3, maxOccursTotal: 4, fieldOptions: { label: 'Basic' } },
              ],
            }],
          }] as any,
          initialValues: {
            projectContacts: [{ certifications: { basic: ['a', 'b', 'c', 'd', 'e'] } }],
          },
          settings: { messages: { maxOccursTotal: 'At most {max} certifications' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="projectContacts[0].certifications-error-message"]').text())
        .toContain('At most 4 certifications');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 16. Over-budget loaded data: branch caps stay sane and recoverable
  // ─────────────────────────────────────────────────────────────────────────
  describe('over-budget loaded data', () => {
    it('never shows a budget-relative or negative per-branch cap error: only the choice-level rule fires and every branch stays enabled', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            maxOccurs: 2,
            minOccurs: 0,
            fieldOptions: { label: 'Pick Two' },
            choice: [
              { name: 'branchA', fieldOptions: { label: 'Branch A' } },
              { name: 'branchB', fieldOptions: { label: 'Branch B' } },
            ],
          }] as any,
          // branchA alone exceeds the whole budget, driving branchB's remaining headroom negative.
          initialValues: { pick: { branchA: ['a', 'b', 'c'], branchB: ['x'] } },
          settings: { messages: { maxOccurs: 'At most {max} items', choiceMaxOccurs: 'At most {max} in {field}' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('At most 2 in Pick Two');
      expect(wrapper.find('[data-testid="pick.branchA-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="pick.branchB-error-message"]').exists()).toBe(false);
      expect(wrapper.findAll('input').filter(i => i.attributes('disabled') !== undefined)).toHaveLength(0);
    });

    it('leaves every filled branch editable, so the choice-level error can be fixed through the UI', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'email', fieldOptions: { label: 'Email' } },
              { name: 'phone', fieldOptions: { label: 'Phone' } },
            ],
          }],
          initialValues: { pick: { email: 'a@b.c', phone: '123' } },
          settings: { messages: { choiceMaxOccurs: 'At most {max} in {field}' } },
        },
      });
      await flushPromises();

      expect(wrapper.find('[id="pick.email"]').attributes('disabled')).toBeUndefined();
      expect(wrapper.find('[id="pick.phone"]').attributes('disabled')).toBeUndefined();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('At most 1 in Pick One');

      await wrapper.find('[id="pick.phone"]').setValue('');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('singleChild: maxOccursTotal clamps the lone branch, and an over-limit load fails the branch\'s own xsd_maxOccurs', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', maxOccurs: 3, maxOccursTotal: 1, fieldOptions: { label: 'Only Option' } }],
          }] as any,
          initialValues: { pick: { only: ['a', 'b', 'c'] } },
          settings: { messages: { maxOccurs: 'At most {max} items allowed' } },
        },
      });
      await flushPromises();

      expect(arraySetupState(wrapper, 'pick.only')?.maxOccurs).toBe(1);
      expect(arraySetupState(wrapper, 'pick.only')?._canAddItems).toBe(false);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.only-error-message"]').text()).toContain('At most 1 items allowed');
    });

    it('singleChild: a disabled choice (maxOccurs:0) disables the lone branch, maxOccursTotal or not', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            maxOccurs: 0,
            fieldOptions: { label: 'Pick One' },
            choice: [{ name: 'only', maxOccurs: 3, maxOccursTotal: 1, fieldOptions: { label: 'Only Option' } }],
          }] as any,
          initialValues: { pick: { only: ['a', 'b', 'c'] } },
        },
      });
      await flushPromises();

      expect(arraySetupState(wrapper, 'pick.only')?.maxOccurs).toBe(0);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.only-error-message"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('explicit maxOccurs:1: a maxOccursTotal above the branch\'s declared maxOccurs never widens the cap', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            explicitChoiceSelection: true,
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'branchA', maxOccurs: 3, maxOccursTotal: 4, fieldOptions: { label: 'Branch A' } },
              { name: 'branchB', fieldOptions: { label: 'Branch B' } },
            ],
          }] as any,
          initialValues: { pick: { branchA: ['a', 'b', 'c', 'd'] } },
          settings: { messages: { maxOccurs: 'At most {max} items allowed' } },
        },
      });
      await flushPromises();

      expect(arraySetupState(wrapper, 'pick.branchA')?.maxOccurs).toBe(3);
      expect(arraySetupState(wrapper, 'pick.branchA')?._canAddItems).toBe(false);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.branchA-error-message"]').text()).toContain('At most 3 items allowed');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 17. Malformed metadata and out-of-box messages
  // ─────────────────────────────────────────────────────────────────────────
  describe('malformed metadata and default messages', () => {
    it('minOccurs > maxOccurs: both choice rules coexist in the list, the min message wins the display', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            minOccurs: 3,
            maxOccurs: 1,
            fieldOptions: { label: 'Pick' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          initialValues: { pick: { opt1: 'a', opt2: 'b' } },
          settings: { messages: { choiceMinOccurs: 'min rule fired', choiceMaxOccurs: 'max rule fired' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(combinedValidationCount(wrapper, 'pick')).toBe(2);
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('min rule fired');
    });

    it('xsd_choiceMaxOccurs still renders a non-empty message with no settings message and no generateMessage configured', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          initialValues: { pick: { opt1: 'a', opt2: 'b' } },
          settings: { messages: {} },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      const message = wrapper.find('[data-testid="pick-error-message"]');
      expect(message.exists()).toBe(true);
      expect(message.text().trim()).not.toBe('');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // A choice's own validity already stays live as its occurrence count
  // changes, with no dedicated watcher needed beyond what useField already
  // provides: its combinedValidation computed reacts to effectiveValuesCount/
  // usedChoiceOccurrences, and vee-validate's own rules watcher re-validates
  // whenever that computed's output actually changes.
  // ─────────────────────────────────────────────────────────────────────────
  describe('own validity already stays live as occurrence counts change', () => {
    it('reflects a later fill and a later clear immediately, with no further submit after the first', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Pick at least {min} in {field}' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      expect((wrapper.vm as any).$.setupState.meta.valid).toBe(false);

      await wrapper.find('[id="pick.opt1"]').setValue('hello');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
      expect((wrapper.vm as any).$.setupState.meta.valid).toBe(true);

      await wrapper.find('[id="pick.opt1"]').setValue('');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(true);
      expect((wrapper.vm as any).$.setupState.meta.valid).toBe(false);
    });
  });

  describe('skipValidation', () => {
    it('suppresses choiceMinOccurs, choiceMaxOccurs, and maxOccursTotal when the choice\'s own skipValidation resolves true', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            skipValidation: true,
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
        },
      });
      await flushPromises();

      expect(combinedValidationCount(wrapper, 'pick')).toBe(0);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('suppresses choiceMinOccurs when an ancestor group\'s explicit skipValidation cascades down, with no explicit value on the choice itself', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'outer',
            type: 'heading',
            skipValidation: true,
            children: [{
              name: 'pick',
              fieldOptions: { label: 'Pick One' },
              minOccurs: 1,
              choice: [
                { name: 'opt1', fieldOptions: { label: 'Option 1' } },
                { name: 'opt2', fieldOptions: { label: 'Option 2' } },
              ],
            }],
          }] as any,
        },
      });
      await flushPromises();

      expect(combinedValidationCount(wrapper, 'outer.pick')).toBe(0);

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="outer.pick-error-message"]').exists()).toBe(false);
    });

    it('suppresses a branch\'s own restriction once the choice\'s skipValidation cascades to it', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            skipValidation: true,
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' }, restriction: { minLength: 5 } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { minLength: '{field} must be at least {0} characters' } },
        },
      });
      await flushPromises();

      await wrapper.find('[id="pick.opt1"]').setValue('x');
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick.opt1-error-message"]').exists()).toBe(false);
    });

    it('a single branch\'s own skipValidation suppresses only that branch\'s own rules, leaving the choice-level occurrence rule unaffected', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' }, restriction: { minLength: 5 }, skipValidation: true },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Choice required', minLength: '{field} must be at least {0} characters' } },
        },
      });
      await flushPromises();

      // Nothing filled in yet: the choice-level occurrence rule still fires, since the
      // skip-validated branch's own emptiness does not satisfy the choice's own occurrence count.
      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('Choice required');

      // The skip-validated branch's own restriction never fires, even with an invalid value.
      await wrapper.find('[id="pick.opt1"]').setValue('x');
      await flushPromises();
      expect(wrapper.find('[data-testid="pick.opt1-error-message"]').exists()).toBe(false);
      // Filling opt1 satisfies the choice-level minimum, value-driven as usual in auto mode.
      expect(wrapper.find('[data-testid="pick-error-message"]').exists()).toBe(false);
    });

    it('keeps the choice-level occurrence rule when skipValidation is never set', async () => {
      const wrapper = mount(TestForm, {
        attachTo: document.body,
        props: {
          metadata: [{
            name: 'pick',
            fieldOptions: { label: 'Pick One' },
            choice: [
              { name: 'opt1', fieldOptions: { label: 'Option 1' } },
              { name: 'opt2', fieldOptions: { label: 'Option 2' } },
            ],
          }],
          settings: { messages: { choiceMinOccurs: 'Choice required' } },
        },
      });
      await flushPromises();

      await wrapper.find('[data-testid="submit"]').trigger('click');
      await flushPromises();

      expect(wrapper.find('[data-testid="pick-error-message"]').text()).toContain('Choice required');
    });
  });
});
