---
"@bach.software/vue-dynamic-form": minor
---

Make it easier to apply a transform to every field in a form: `mapEachMetadataItem` now accepts the metadata array you pass to `DynamicForm` directly, instead of requiring a manual `.map()` over the roots. Passing a single root node keeps working unchanged, and the function is now documented on the DynamicForm reference page.
