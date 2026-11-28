import antfu from '@antfu/eslint-config';
import vuejsAccessibility from 'eslint-plugin-vuejs-accessibility';

export default antfu({
  formatters: true,
  stylistic: true,
  typescript: true,
  vue: true,
  ignores: [
    'docs/.vitepress/cache',
    'docs/.vitepress/dist',
    'playgrounds/storybook/.output',
    '**/coverage',
    // Internal working documents; their code fences are illustrative pseudo-code.
    'specs/**',
    'research/**',
  ],
  rules: {
    'style/semi': ['error', 'always'],
  },
}, {
  name: 'project/script-standards',
  files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.vue'],
  ignores: ['**/*.d.ts'],
  rules: {
    // The first two entries keep @antfu's own defaults; replacing this rule drops them otherwise.
    'no-restricted-syntax': [
      'error',
      'TSEnumDeclaration[const=true]',
      'TSExportAssignment',
      {
        selector: 'ClassDeclaration:not([superClass.name="Error"])',
        message: 'No JavaScript classes: use a module of functions, or a factory closure for private state. Error subclasses are the one exception.',
      },
      {
        selector: 'ClassExpression:not([superClass.name="Error"])',
        message: 'No JavaScript classes: use a module of functions, or a factory closure for private state. Error subclasses are the one exception.',
      },
      {
        selector: 'CallExpression[callee.name="withDefaults"]',
        message: 'Use reactive props destructure defaults (const { x = 1 } = defineProps<Props>()) instead of withDefaults.',
      },
      {
        selector: 'VariableDeclarator[id.type="Identifier"] > CallExpression[callee.name="defineProps"]',
        message: 'Do not keep a props object: destructure defineProps, or call it bare when only the template reads the props. Use v-bind="$props" to forward them wholesale.',
      },
      {
        selector: 'CallExpression[callee.object.name="JSON"][callee.property.name="parse"] CallExpression[callee.object.name="JSON"][callee.property.name="stringify"]',
        message: 'Use structuredClone for deep copies (unwrap reactive values with toRaw first).',
      },
      {
        selector: 'CallExpression[callee.property.name="postMessage"][arguments.1.value="*"]',
        message: 'postMessage must name its target origin; "*" publishes the payload to any embedder.',
      },
    ],
    // The __proto__/getter/setter entries keep @antfu's own defaults.
    'no-restricted-properties': [
      'error',
      { property: '__proto__', message: 'Use `Object.getPrototypeOf` or `Object.setPrototypeOf` instead.' },
      { property: '__defineGetter__', message: 'Use `Object.defineProperty` instead.' },
      { property: '__defineSetter__', message: 'Use `Object.defineProperty` instead.' },
      { property: '__lookupGetter__', message: 'Use `Object.getOwnPropertyDescriptor` instead.' },
      { property: '__lookupSetter__', message: 'Use `Object.getOwnPropertyDescriptor` instead.' },
      { property: 'innerHTML', message: 'Raw HTML injection: render text instead, or go through a sanctioned sanitizer.' },
      { property: 'outerHTML', message: 'Raw HTML injection: render text instead, or go through a sanctioned sanitizer.' },
      { property: 'insertAdjacentHTML', message: 'Raw HTML injection: render text instead, or go through a sanctioned sanitizer.' },
      { object: 'document', property: 'write', message: 'document.write is a parser-blocking HTML injection; never use it.' },
      { object: 'navigator', property: 'userAgent', message: 'Detect the capability, never the browser.' },
    ],
    'no-restricted-imports': [
      'error',
      {
        paths: [
          { name: 'moment', message: 'No date libraries: ISO strings at the boundary, Intl for display.' },
          { name: 'dayjs', message: 'No date libraries: ISO strings at the boundary, Intl for display.' },
          { name: 'date-fns', message: 'No date libraries: ISO strings at the boundary, Intl for display.' },
          { name: 'focus-trap', message: 'Overlays use native <dialog>/popover; the platform traps focus itself.' },
          { name: 'focus-trap-vue', message: 'Overlays use native <dialog>/popover; the platform traps focus itself.' },
          { name: 'body-scroll-lock', message: 'Never scroll-lock <body>; contain scrolling with CSS on the dialog/backdrop.' },
          { name: 'vue-final-modal', message: 'Overlays use native <dialog>/popover.' },
          { name: 'floating-vue', message: 'Overlays use native <dialog>/popover.' },
        ],
        patterns: [
          { group: ['@floating-ui/*', '@popperjs/*'], message: 'Overlays use native <dialog>/popover.' },
        ],
      },
    ],
  },
}, {
  name: 'project/vue-standards',
  files: ['**/*.vue'],
  plugins: {
    'vuejs-accessibility': vuejsAccessibility,
  },
  rules: {
    'vue/attribute-hyphenation': ['error', 'never'],
    'vue/v-on-event-hyphenation': ['error', 'never', { autofix: true }],
    'vue/no-v-html': 'error',
    'vue/no-restricted-syntax': [
      'error',
      {
        selector: 'VAttribute[directive=false][key.name="style"]',
        message: 'No inline style attributes; styling lives in CSS classes.',
      },
      {
        selector: 'VAttribute[directive=true][key.name.name="bind"][key.argument.name="style"]',
        message: 'No :style bindings; drive per-instance variation with a class chosen from a prop. A genuine custom-property binding needs the maintainer\'s approval and a justified eslint-disable.',
      },
    ],
    'vuejs-accessibility/form-control-has-label': 'error',
    'vuejs-accessibility/tabindex-no-positive': 'error',
    'vuejs-accessibility/no-aria-hidden-on-focusable': 'error',
    'vuejs-accessibility/no-redundant-roles': 'error',
    'vuejs-accessibility/no-static-element-interactions': 'error',
    'vuejs-accessibility/click-events-have-key-events': 'error',
  },
}, {
  name: 'project/test-disables',
  files: ['**/__tests__/**', '**/*.test.ts', '**/tests/**'],
  rules: {
    // Tests legitimately read element HTML and poke the DOM.
    'no-restricted-properties': 'off',
  },
});
