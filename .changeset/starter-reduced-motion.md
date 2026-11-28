---
'@bach.software/vue-dynamic-form-starter': patch
---

Starter form animations now respect the user's reduced-motion preference: movement effects (sliding steppers, scaling cards) stay still for users whose OS asks for reduced motion, while color and opacity feedback keeps working for everyone. Hover and state transitions also animate only the properties they actually change instead of `all`.
