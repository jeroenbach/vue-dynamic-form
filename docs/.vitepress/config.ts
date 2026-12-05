import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vueDevTools from 'vite-plugin-vue-devtools';
import { defineConfig } from 'vitepress';

const rootDir = fileURLToPath(new URL('../../', import.meta.url));
const coreSrcDir = fileURLToPath(new URL('../../packages/core/src', import.meta.url));

export default defineConfig({
  title: 'Vue Dynamic Form',
  description: 'Schema-driven Vue forms powered by vee-validate.',
  cleanUrls: true,
  vite: {
    plugins: [tailwindcss(), vueDevTools()],
    resolve: {
      alias: {
        '@': coreSrcDir,
      },
      // `@bach.software/vue-dynamic-form` is a workspace symlink into `packages/core`, which has
      // its own separate pnpm-resolved copy of `vee-validate` (a different physical install than
      // this site's own). Without deduping, the production build bundles both copies, each with
      // its own `Symbol()` form-context key, so a component calling `useFormContext()` directly
      // (bypassing the library's own re-export) injects against the wrong symbol and gets
      // `undefined`. Deduping forces every resolution to the one copy actually installed here.
      dedupe: ['vee-validate'],
    },
    server: {
      fs: {
        allow: [rootDir],
      },
    },
  },
  themeConfig: {
    nav: [
      { text: 'Why', link: '/guide/why' },
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Reference', link: '/reference/' },
      { text: 'Examples', link: '/examples/' },
      { text: 'GitHub', link: 'https://github.com/jeroenbach/dynamic-form' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Why Vue Dynamic Form', link: '/guide/why' },
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: '1. Define Your Field Types', link: '/guide/define-metadata' },
            { text: '2. Build a Template', link: '/guide/building-templates' },
            { text: '3. Wire Up a Form', link: '/guide/your-first-form' },
            { text: '4. Reactive Fields', link: '/guide/reactive-fields' },
            { text: '5. Advanced Fields', link: '/guide/advanced-fields' },
            { text: 'Validation', link: '/guide/validation' },
            { text: 'The Starter Template', link: '/guide/starter-template' },
            { text: 'Extending The Starter Template', link: '/guide/extending-starter' },
          ],
        },
      ],
      '/reference/': [
        {
          text: 'Core',
          items: [
            { text: 'Overview', link: '/reference/' },
            { text: 'defineMetadata()', link: '/reference/define-metadata' },
            { text: 'DynamicFormTemplate', link: '/reference/dynamic-form-template' },
            { text: 'DynamicForm', link: '/reference/dynamic-form' },
            { text: 'FieldMetadata', link: '/reference/field-metadata' },
            { text: 'Validation Rules', link: '/reference/validation-rules' },
            { text: 'useValidatePartialForm', link: '/reference/use-validate-partial-form' },
          ],
        },
        {
          text: 'Starter Template',
          items: [
            { text: 'StarterFormTemplate', link: '/reference/starter-form-template' },
            { text: 'Field Types', link: '/reference/starter-field-types' },
            { text: 'Field Properties', link: '/reference/starter-field-properties' },
            { text: 'Settings & Theming', link: '/reference/starter-settings-theming' },
            { text: 'extendMetadata()', link: '/reference/starter-extend-metadata' },
          ],
        },
      ],
      '/examples/': [
        {
          text: 'Features',
          items: [
            { text: 'Overview', link: '/examples/' },
            { text: 'Basic Form', link: '/examples/basic' },
            { text: 'Arrays And Groups', link: '/examples/arrays-and-groups' },
            { text: 'Choices', link: '/examples/choices' },
            { text: 'Wizard', link: '/examples/wizard' },
            { text: 'Reactive Fields', link: '/examples/reactive-fields' },
            { text: 'Validation', link: '/examples/validation' },
            { text: 'Readonly vs Disabled', link: '/examples/readonly-vs-disabled' },
          ],
        },
        {
          text: 'Starter Template',
          items: [
            { text: 'Language Packs', link: '/examples/language-packs' },
          ],
        },
        {
          text: 'Full Examples',
          items: [
            { text: 'Checkout', link: '/examples/checkout' },
            { text: 'Client Onboarding Wizard', link: '/examples/client-onboarding' },
            { text: 'Inbox Rules Builder', link: '/examples/inbox-rules' },
            { text: 'Run of Show Builder', link: '/examples/run-of-show' },
            { text: 'Workout Plan Builder', link: '/examples/workout-plan' },
          ],
        },
      ],
    },
    search: {
      provider: 'local',
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/jeroenbach/dynamic-form' },
    ],
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © Jeroen Bach',
    },
  },
});
