import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { decimalMetadata } from './fixtures/metadata';
import { mountInForm } from './fixtures/mountInForm';
import { renderCount } from './fixtures/renderCount';

describe('component StarterFormTemplate - locale number field render counts', () => {
  it('does not re-render a sibling field while typing into a restricted number field', async () => {
    const metadata = [decimalMetadata, { name: 'b', type: 'text' }];
    const { wrapper } = await mountInForm({ metadata, settings: { analytics: true, locale: 'nl-NL' } });

    expect(renderCount(wrapper, 'price')).toBe(1);
    expect(renderCount(wrapper, 'b')).toBe(1);

    const input = wrapper.find('[data-testid="price-input"]');
    await input.trigger('focus');
    await input.setValue('1234,5');
    await input.setValue('1234,56');
    await flushPromises();

    expect(renderCount(wrapper, 'b')).toBe(1);
  });

  it('grows one render per keystroke, same rate as a plain text field, once focus has settled', async () => {
    // Measured from after focus has settled, so any one-time focus cost stays out of the
    // comparison. What must not regress is the per-keystroke rate.
    const metadata = [decimalMetadata, { name: 'plain', type: 'text' }];
    const { wrapper } = await mountInForm({ metadata, settings: { analytics: true, locale: 'nl-NL' } });

    const numberInput = wrapper.find('[data-testid="price-input"]');
    const plainInput = wrapper.find('[data-testid="plain-input"]');

    await numberInput.trigger('focus');
    await flushPromises();
    const numberCountAfterFocus = renderCount(wrapper, 'price');
    const plainCountBeforeTyping = renderCount(wrapper, 'plain');

    await numberInput.setValue('1');
    await numberInput.setValue('12');
    await numberInput.setValue('123');
    await plainInput.setValue('1');
    await plainInput.setValue('12');
    await plainInput.setValue('123');
    await flushPromises();

    const numberKeystrokeRenders = renderCount(wrapper, 'price') - numberCountAfterFocus;
    const plainKeystrokeRenders = renderCount(wrapper, 'plain') - plainCountBeforeTyping;
    expect(numberKeystrokeRenders).toBe(plainKeystrokeRenders);
  });
});
