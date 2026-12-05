import type { StarterLanguagePack, StarterPackLookup } from '@/languagePack';

/**
 * A small, deliberately non-English static pack covering one key per chrome-string group.
 * Not a real language: keeps these tests independent of the shipped Dutch worked example.
 */
export const testLanguagePack: StarterLanguagePack = {
  locale: 'xx-XX',
  optionalText: 'Optioneel-ish',
  wizardTexts: {
    nextButtonText: 'Volgende-ish',
    prevButtonText: 'Vorige-ish',
    submitButtonText: 'Versturen-ish',
    stepText: 'Stap-ish {current} van {total}',
    stepErrorsText: 'Fouten-ish aanwezig.',
    stepperAriaLabel: 'Voortgang-ish',
    stepAriaLabel: 'Stap-ish {number}: {title}',
  },
  wizardSummary: {
    confirmationTitle: 'Klaar-ish?',
  },
  array: {
    addButtonText: 'Meer-ish toevoegen',
    groupAddButtonText: 'Toevoegen-ish',
    sectionAddButtonText: 'Toevoegen-ish {itemName}',
    addFirstButtonText: 'Eerste-ish {itemName} toevoegen',
    noItemsTitle: 'Geen-ish {itemNamePlural} toegevoegd',
    newItemTitle: 'Nieuw-ish {itemName}',
    removeButtonText: 'Verwijderen-ish',
    removeAriaLabel: 'Verwijder-ish item {number}',
  },
  choicePicker: {
    addButtonText: '{option}-ish toevoegen',
    limitReachedText: 'Limiet-ish voor {option} bereikt.',
    ariaLabel: 'Kies-ish een optie',
  },
  password: {
    showAriaLabel: 'Toon-ish wachtwoord',
    hideAriaLabel: 'Verberg-ish wachtwoord',
    strengthLabels: { weak: 'Zwak-ish', fair: 'Redelijk-ish', good: 'Goed-ish', strong: 'Sterk-ish' },
  },
  select: {
    placeholder: 'Selecteer-ish een optie',
  },
  file: {
    chooseButtonText: 'Kies-ish bestand',
    changeButtonText: 'Wijzig-ish bestand',
    noFileText: 'Geen-ish bestand gekozen',
    clearAriaLabel: 'Verwijder-ish {name}',
  },
};

// Flattens the pack's nested string values to dot-path keys ('array.addButtonText'), so the
// lookup twin below can never drift from the static pack when a key is added.
function flattenToDotPaths(value: object, prefix = ''): Record<string, string> {
  const flattened: Record<string, string> = {};
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === 'string')
      flattened[path] = child;
    else if (child && typeof child === 'object')
      Object.assign(flattened, flattenToDotPaths(child, path));
  }
  return flattened;
}

/** A lookup-function twin of `testLanguagePack`, built from the same object, for the function-pack test cases. */
export function testLanguagePackLookup(): StarterPackLookup {
  const { locale: _locale, messages: _messages, ...chrome } = testLanguagePack;
  const dict = flattenToDotPaths(chrome);
  return (key: string) => dict[key];
}
