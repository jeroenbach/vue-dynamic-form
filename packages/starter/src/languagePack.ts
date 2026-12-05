import type { DynamicFormSettings } from '@bach.software/vue-dynamic-form';

/** A consumer-supplied lookup, e.g. a `vue-i18n` `t()` call, used instead of a static pack object. Returns `undefined` for a key it does not translate, which falls through to the built-in English text. */
export type StarterPackLookup = (key: string) => string | undefined;

/**
 * A translated set of every chrome string the starter template owns, plus the validation
 * message dictionary `starterMessages` composes from. Activate one with the `activePack`
 * setting.
 *
 * Every property is optional: a key a pack leaves out falls through to the built-in English
 * default, so a partial pack is always safe to ship. The same spread works the other way
 * around: `{ ...enStarterPack, wizardTexts: { ...enStarterPack.wizardTexts, submitButtonText:
 * 'Complete registration' } }` changes a single string for one form.
 */
export interface StarterLanguagePack {
  /** BCP 47 tag (e.g. `'en-US'`, `'nl-NL'`) used by locale-aware number/date formatting unless overridden. */
  locale: string
  /** Tag text next to a non-required field label. */
  optionalText?: string
  wizardTexts?: {
    nextButtonText?: string
    prevButtonText?: string
    submitButtonText?: string
    /** `{current}` and `{total}` are the step numbers. */
    stepText?: string
    stepErrorsText?: string
    stepperAriaLabel?: string
    /** `{number}` and `{title}` are the step number and title. */
    stepAriaLabel?: string
  }
  wizardSummary?: {
    confirmationTitle?: string
  }
  array?: {
    /** Footer add button of a flat repeatable field (e.g. "Add another"). */
    addButtonText?: string
    /** Add button of a repeatable group row (a repeatable field without card chrome). */
    groupAddButtonText?: string
    /** Footer add button of a card-based repeatable section; `{itemName}` is the singular item name. */
    sectionAddButtonText?: string
    /** Empty-state add button of a card-based repeatable section; `{itemName}` is the singular item name. */
    addFirstButtonText?: string
    /** Empty-state title of a card-based repeatable section; `{itemNamePlural}` is the plural item name. */
    noItemsTitle?: string
    /** Placeholder title of a repeater card without a title value; `{itemName}` is the item or branch name. */
    newItemTitle?: string
    removeButtonText?: string
    /** `{number}` is the item number. */
    removeAriaLabel?: string
  }
  choicePicker?: {
    /** `{option}` is the branch title. */
    addButtonText?: string
    /** `{option}` is the branch title. */
    limitReachedText?: string
    /** Aria label of the picker radiogroup when the choice field has no label of its own. */
    ariaLabel?: string
  }
  password?: {
    showAriaLabel?: string
    hideAriaLabel?: string
    strengthLabels?: { weak?: string, fair?: string, good?: string, strong?: string }
  }
  checkbox?: {
    /** Shown for a readonly checkbox field whose stored value is `true`. */
    trueLabel?: string
    /** Shown for a readonly checkbox field whose stored value is `false`. */
    falseLabel?: string
  }
  select?: {
    /** Fallback text of the empty option when a `select` field sets no `placeholder` of its own. */
    placeholder?: string
  }
  file?: {
    /** Trigger button while no file is held. */
    chooseButtonText?: string
    /** Trigger button while a file is held. */
    changeButtonText?: string
    /** Filename slot text while no file is held. */
    noFileText?: string
    /** Aria label of the clear button; `{name}` is the chosen filename. */
    clearAriaLabel?: string
  }
  /**
   * Translated validation messages, keyed the same way as `DynamicFormSettings.messages`. Not
   * applied automatically: a consumer spreads it themselves through `starterMessages()`, so
   * selecting a pack never changes validation text a consumer has not opted into.
   */
  messages?: NonNullable<DynamicFormSettings['messages']>
}

/**
 * The shipped English pack. Every value here is extracted verbatim from the chrome components'
 * own built-in defaults, so selecting it explicitly changes nothing a consumer can observe.
 */
export const enStarterPack: StarterLanguagePack = {
  locale: 'en-US',
  optionalText: 'Optional',
  wizardTexts: {
    nextButtonText: 'Continue',
    prevButtonText: 'Back',
    submitButtonText: 'Submit',
    stepText: 'Step {current} of {total}',
    stepErrorsText: 'Some steps still contain errors. Fix the steps marked in red before submitting.',
    stepperAriaLabel: 'Progress',
    stepAriaLabel: 'Step {number}: {title}',
  },
  wizardSummary: {
    confirmationTitle: 'Ready to submit?',
  },
  array: {
    addButtonText: 'Add another',
    groupAddButtonText: 'Add',
    sectionAddButtonText: 'Add {itemName}',
    addFirstButtonText: 'Add a {itemName}',
    noItemsTitle: 'No {itemNamePlural} added yet',
    newItemTitle: 'New {itemName}',
    removeButtonText: 'Remove',
    removeAriaLabel: 'Remove item {number}',
  },
  choicePicker: {
    addButtonText: 'Add {option}',
    limitReachedText: 'The limit for {option} has been reached.',
    ariaLabel: 'Choose an option',
  },
  password: {
    showAriaLabel: 'Show password',
    hideAriaLabel: 'Hide password',
    strengthLabels: { weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' },
  },
  checkbox: {
    trueLabel: 'Yes',
    falseLabel: 'No',
  },
  select: {
    placeholder: 'Select an option',
  },
  file: {
    chooseButtonText: 'Choose file',
    changeButtonText: 'Change file',
    noFileText: 'No file chosen',
    clearAriaLabel: 'Remove {name}',
  },
  messages: {
    required: '{field} is required.',
    minOccurs: '{field} requires at least {min} item(s).',
    maxOccurs: '{field} allows at most {max} item(s).',
    choiceMinOccurs: '{field} requires at least {min} selection(s).',
    choiceMaxOccurs: '{field} allows at most {max} selection(s).',
    maxOccursTotal: '{field} allows at most {max} of this type.',
    minLength: '{field} must be at least {length} character(s) long.',
    maxLength: '{field} must be at most {length} character(s) long.',
    length: '{field} must be exactly {length} character(s) long.',
    pattern: '{field} is not in the correct format.',
    minInclusive: '{field} must be at least {min}.',
    maxInclusive: '{field} must be at most {max}.',
    minExclusive: '{field} must be greater than {min}.',
    maxExclusive: '{field} must be less than {max}.',
    enumeration: '{field} must be one of the allowed values.',
    whiteSpace: '{field} contains invalid whitespace.',
    fractionDigits: '{field} allows at most {digits} decimal place(s).',
    totalDigits: '{field} allows at most {digits} digit(s) in total.',
  },
};

/** Reads a dot-path key (e.g. `'array.addButtonText'`) out of a static pack object. */
function lookupPackValue(pack: StarterLanguagePack, key: string): string | undefined {
  let value: unknown = pack;
  for (const segment of key.split('.')) {
    if (value === null || typeof value !== 'object')
      return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  return typeof value === 'string' ? value : undefined;
}

/**
 * Fills every `{token}` occurrence in a chrome or message string with its value from `params`.
 * A token with no value in `params` is left as-is, so a translator's typo stays visible instead
 * of silently disappearing. Replaces every occurrence, so a translation may repeat a token.
 */
export function interpolatePackText(text: string, params: Record<string, string | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (token, name: string) => params[name] ?? token);
}

/**
 * Resolves one chrome string through the pack precedence chain: `explicit ?? activePack(key) ??
 * fallback`. `activePack` can be a static pack object or a consumer-supplied lookup function; both
 * are treated the same way. An explicit value of `''` is honored as set, not as absent. When
 * `params` is given, `{token}` placeholders in the winning string are filled in via
 * `interpolatePackText`, whichever source the string came from.
 *
 * Exported so a consumer rendering their own components outside the template can resolve
 * their props against the same pack.
 */
export function resolvePackText(
  explicit: string | undefined,
  activePack: StarterLanguagePack | StarterPackLookup | undefined,
  key: string,
  fallback?: string,
  params?: Record<string, string | undefined>,
): string | undefined {
  const resolved = explicit !== undefined
    ? explicit
    : (typeof activePack === 'function'
        ? activePack(key)
        : activePack
          ? lookupPackValue(activePack, key)
          : undefined) ?? fallback;

  return params !== undefined && resolved !== undefined
    ? interpolatePackText(resolved, params)
    : resolved;
}

/**
 * The locale the starter's number and date formatting uses: the explicit `locale` setting wins,
 * then a static pack's own `locale`, then the shipped English pack's. A lookup-function pack
 * carries no locale of its own, so it falls through to `en-US` too; set the `locale` setting
 * next to it. Exported so a consumer formatting values outside the template (e.g. via
 * `formatLocaleDate`) resolves the locale by the exact same policy.
 */
export function resolvePackLocale(settings: {
  activePack?: StarterLanguagePack | StarterPackLookup
  locale?: string
}): string {
  if (settings.locale)
    return settings.locale;

  const pack = settings.activePack;
  return pack && typeof pack !== 'function' ? pack.locale : enStarterPack.locale;
}

/**
 * Returns a `settings.messages` dictionary ready to spread into `DynamicFormSettings`, so the
 * engine's built-in validation text (`required`, `minLength`, `pattern`, and the rest of the
 * rules) renders in the active pack's language too:
 *
 * ```ts
 * settings: { messages: { ...starterMessages(), required: 'My own text' } }
 * ```
 *
 * With no argument it returns the shipped English dictionary. Passed a `messages` sub-shape
 * from another pack (e.g. a consumer-authored translation), it returns that object unchanged:
 * it never backfills keys the given dictionary leaves out, so a rule a partial dictionary does
 * not cover keeps falling through to vee-validate's own generic message instead of silently
 * mixing in English text nobody asked for. For the same reason, passing `undefined` (a pack
 * that ships no `messages` at all) returns an empty dictionary, not the English one: only the
 * explicit no-argument call opts into the shipped English text. Never applied automatically:
 * selecting a pack never changes validation text on its own, a consumer always opts in by
 * spreading this.
 */
export function starterMessages(
  ...args: [messages?: StarterLanguagePack['messages']]
): NonNullable<StarterLanguagePack['messages']> {
  if (args.length === 0)
    return enStarterPack.messages!;

  return args[0] ?? {};
}
