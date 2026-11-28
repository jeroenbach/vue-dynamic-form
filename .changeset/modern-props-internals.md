---
'@bach.software/vue-dynamic-form': patch
'@bach.software/vue-dynamic-form-starter': patch
---

Internal modernization with no API impact: components now use Vue 3.5 reactive props destructuring instead of `withDefaults` and props objects, and the core example form renders validation errors as plain text instead of raw HTML.
