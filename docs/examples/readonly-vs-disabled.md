# Readonly vs Disabled

A focused showcase of the starter template's readonly state next to its disabled state: a whole-form view page, the same record fully editable for contrast, and a mixed edit form where editable, readonly, and disabled fields sit side by side.

## What It Demonstrates

- The whole-form "view mode" recipe: the form-level `readonly` setting paired with the core `skipValidation` setting, so a read-only page stays submittable
- The same record, fully editable, shown only for contrast with the readonly rendering
- A mixed form combining pristine, invalid, and valid editable fields with readonly and disabled fields in one grid
- `readonly`'s per-type display values (a locale-formatted date and date-time, a Yes/No checkbox label sourced from the active pack, a filename, a masked password, an empty-value placeholder) and the visual difference from a greyed-out `disabled` control
- Readonly containers: a small repeatable section (certifications) rendered as read-only rows with no add/remove affordance, and a single choice (preferred contact method) rendered as the selected branch's own fields, with the picker cards gone

## View Mode

The whole form renders through the `readonly` setting; pairing it with `skipValidation` keeps the page submittable even though none of its fields can be changed here. Readonly text stays selectable and has no hover or focus ring, since it is not an interactive control. The record also shows a repeatable section (certifications), a single choice (preferred contact method), a locale-formatted date-time, and a masked password, so every container shape and the remaining per-type display values have a live surface alongside the scalar fields above.

<FormExampleReadonlyViewMode />

<<< @/.vitepress/theme/components/FormExampleReadonlyViewMode.vue#settings{ts} [FormExampleReadonlyViewMode.vue]

## Edit Mode

The same record as an ordinary editable form. Nothing here changes: this is today's starter rendering, shown only so the readonly and mixed sections read against it.

<FormExampleReadonlyEditMode />

## Mixed Form

The headline case: editable, readonly, and disabled fields live side by side in one form grid. The three read apart instantly: an input box you can change, plain value text you cannot, and a greyed box that is switched off.

<FormExampleReadonlyMixedForm />

<<< @/.vitepress/theme/components/FormExampleReadonlyMixedForm.vue#metadata{ts} [FormExampleReadonlyMixedForm.vue]

Every readonly or disabled field above also sets `skipValidation`, so none of them can block submit on a rule the reader cannot see or fix; the editable fields keep validating normally. See the [Readonly vs disabled guide](/guide/starter-template#readonly-vs-disabled) for the full cascade, the password-mask behaviour, and the misconfiguration warning this recipe is designed to avoid.

## Related Source

- [FormExampleReadonlyViewMode.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/FormExampleReadonlyViewMode.vue)
- [FormExampleReadonlyEditMode.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/FormExampleReadonlyEditMode.vue)
- [FormExampleReadonlyMixedForm.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/FormExampleReadonlyMixedForm.vue)
- [AdvancedForm.vue](https://github.com/jeroenbach/dynamic-form/blob/main/docs/.vitepress/theme/components/AdvancedForm.vue)
- [StarterFormTemplate.vue](https://github.com/jeroenbach/dynamic-form/blob/main/packages/starter/src/StarterFormTemplate.vue)
