# Language Packs

Translate every piece of chrome the starter template owns with one setting, and watch the whole form switch live with no remount and no lost data.

## What It Demonstrates

- Selecting the active pack through `settings.activePack`, with a live toggle between the shipped English pack and a complete Dutch worked example
- Wizard chrome, array add/remove and its empty state, the repeatable-choice add/limit text, the password strength bar and its show/hide toggle, and the optional tag, all switching language together
- Translated validation messages through `starterMessages()`, spread into `settings.messages`
- Your own content (field labels, descriptions, step names) translated by the example itself: labels as refs, the other texts via `computedProps`, so a switch changes everything in place without rebuilding the form
- Locale-aware number formatting live: the price-per-ticket field (a `decimal` field with `fractionDigits: 2` and an `EUR` suffix) shows grouped, locale-decimal digits (`1,234.56` for English, `1.234,56` for Dutch) while blurred, and the plain locale-decimal form while focused
- A locale-aware, read-only date display on the review step via the exported `formatLocaleDate`
- A readonly checkbox ("Terms accepted at signup"): its Yes/No-style label is sourced from the active pack's `checkbox.trueLabel`/`checkbox.falseLabel` and switches live along with everything else

## Example

<FormExamplePackSwitch />

## How It Works

Toggling the pack rebinds one reactive setting; nothing about the mounted form changes. Every string the template renders (wizard buttons, array and choice chrome, the password toggle, the select and file-upload texts, the optional tag) follows it automatically:

<<< @/.vitepress/theme/components/FormExamplePackSwitch.vue#pack-toggle{ts} [FormExamplePackSwitch.vue]

The settings carry the pack, and the validation messages as a separate, explicit opt-in: `starterMessages(activePack.messages)` returns a ready-to-spread `settings.messages` object, so a form that does not call it keeps today's plain vee-validate text even with a pack active:

<<< @/.vitepress/theme/components/FormExamplePackSwitch.vue#settings{ts} [FormExamplePackSwitch.vue]

A pack never touches your own content. This example translates its field labels, descriptions, and step names itself, from one dictionary, without rebuilding the form:

<<< @/.vitepress/theme/components/FormExamplePackSwitch.vue#consumer-texts{ts} [FormExamplePackSwitch.vue]

The review step's date row renders the stored `YYYY-MM-DD` value under the active pack's locale with the exported `formatLocaleDate`:

<<< @/.vitepress/theme/components/FormExamplePackSwitch.vue#review-date{ts} [FormExamplePackSwitch.vue]

## Authoring a Custom Pack

A pack is a plain object shaped like `StarterLanguagePack`, the same shape the shipped `enStarterPack` uses. The Dutch pack driving this example is written out in full below: copy it as the starting point for any language the package does not ship. The [Translating the chrome](/guide/starter-template#translating-the-chrome-language-packs) guide section covers the details, including binding a `vue-i18n` `t()` instead of a static object and changing a single string by spreading a pack.

<<< @/.vitepress/theme/components/nlStarterPack.ts#nl-starter-pack{ts} [nlStarterPack.ts]

## Related Source

- [FormExamplePackSwitch.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/FormExamplePackSwitch.vue)
- [nlStarterPack.ts](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/nlStarterPack.ts)
- [languagePack.ts](https://github.com/jeroenbach/dynamic-form/blob/main/packages/starter/src/languagePack.ts)
