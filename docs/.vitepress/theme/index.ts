import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import CheckoutFormExample from './components/CheckoutFormExample.vue';
import FormExampleArrayFields from './components/FormExampleArrayFields.vue';
import FormExampleBasic from './components/FormExampleBasic.vue';
import FormExampleChoiceExplicitRepeatable from './components/FormExampleChoiceExplicitRepeatable.vue';
import FormExampleChoiceExplicitSingle from './components/FormExampleChoiceExplicitSingle.vue';
import FormExampleChoiceFields from './components/FormExampleChoiceFields.vue';
import FormExampleChoicePreserveOnSwitch from './components/FormExampleChoicePreserveOnSwitch.vue';
import FormExampleChoiceRepeatableBranch from './components/FormExampleChoiceRepeatableBranch.vue';
import FormExamplePackSwitch from './components/FormExamplePackSwitch.vue';
import FormExampleProjectFields from './components/FormExampleProjectFields.vue';
import FormExampleReadonlyEditMode from './components/FormExampleReadonlyEditMode.vue';
import FormExampleReadonlyMixedForm from './components/FormExampleReadonlyMixedForm.vue';
import FormExampleReadonlyViewMode from './components/FormExampleReadonlyViewMode.vue';
import FormExampleValidationAsync from './components/FormExampleValidationAsync.vue';
import FormExampleValidationConfirmPassword from './components/FormExampleValidationConfirmPassword.vue';
import FormExampleValidationDateRange from './components/FormExampleValidationDateRange.vue';
import FormExampleValidationPassword from './components/FormExampleValidationPassword.vue';
import FormExampleValidationRestrictions from './components/FormExampleValidationRestrictions.vue';
import FormExampleValidationWebsite from './components/FormExampleValidationWebsite.vue';
import FormExampleWizard from './components/FormExampleWizard.vue';
import InboxRulesExample from './components/InboxRulesExample.vue';
import RunOfShowExample from './components/RunOfShowExample.vue';
import WorkoutPlanExample from './components/WorkoutPlanExample.vue';
import FormExampleClientOnboardingPlannerContext from './context/FormExampleClientOnboardingPlannerContext.vue';
import FormExampleReactiveFieldsContext from './context/FormExampleReactiveFieldsContext.vue';
// The starter package's stylesheet is pulled in from custom.css (as a layered @import), not
// here, so it can be ordered relative to Tailwind's cascade layers.
import './custom.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('FormExampleBasic', FormExampleBasic);
    app.component('FormExampleValidationRestrictions', FormExampleValidationRestrictions);
    app.component('FormExampleValidationAsync', FormExampleValidationAsync);
    app.component('FormExampleValidationPassword', FormExampleValidationPassword);
    app.component('FormExampleValidationConfirmPassword', FormExampleValidationConfirmPassword);
    app.component('FormExampleValidationDateRange', FormExampleValidationDateRange);
    app.component('FormExampleValidationWebsite', FormExampleValidationWebsite);
    app.component('FormExampleArrayFields', FormExampleArrayFields);
    app.component('FormExampleChoiceFields', FormExampleChoiceFields);
    app.component('FormExampleChoiceExplicitSingle', FormExampleChoiceExplicitSingle);
    app.component('FormExampleChoiceExplicitRepeatable', FormExampleChoiceExplicitRepeatable);
    app.component('FormExampleChoicePreserveOnSwitch', FormExampleChoicePreserveOnSwitch);
    app.component('FormExampleChoiceRepeatableBranch', FormExampleChoiceRepeatableBranch);
    app.component('FormExamplePackSwitch', FormExamplePackSwitch);
    app.component('FormExampleProjectFields', FormExampleProjectFields);
    app.component('FormExampleReadonlyViewMode', FormExampleReadonlyViewMode);
    app.component('FormExampleReadonlyEditMode', FormExampleReadonlyEditMode);
    app.component('FormExampleReadonlyMixedForm', FormExampleReadonlyMixedForm);
    app.component('FormExampleWizard', FormExampleWizard);
    app.component('FormExampleClientOnboardingPlannerContext', FormExampleClientOnboardingPlannerContext);
    app.component('FormExampleReactiveFieldsContext', FormExampleReactiveFieldsContext);
    app.component('CheckoutFormExample', CheckoutFormExample);
    app.component('InboxRulesExample', InboxRulesExample);
    app.component('WorkoutPlanExample', WorkoutPlanExample);
    app.component('RunOfShowExample', RunOfShowExample);
  },
} satisfies Theme;
