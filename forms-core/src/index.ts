// Types, enums, interfaces
export * from './lib/form-types'
export { FormThemeSchema, defaultFormTheme, createDefaultFormTheme, resolveFormTheme } from './lib/form-theme'
export type { FormTheme, FormThemeInput, FormThemeSchemaLike } from './lib/form-theme'
export type { DeepPartial } from './lib/types/deep-partial'

// Constants
export * from './lib/constants'

// Factory
export * from './lib/form-fields'

// Submit transforms (defaults applied by the Form submit path)
export {
  singleSelectSubmitTransform,
  multiSelectSubmitTransform,
  DEFAULT_SUBMIT_TRANSFORMS,
  resolveSubmitTransform,
  createSubmitHandler,
} from './lib/submit-transforms'

// Conditional field logic (shared by web and native renderers)
export {
  STATIC_CONDITIONAL_STATE,
  hasConditionalLogic,
  evaluateConditionalState,
} from './lib/conditional-state'
export type { ConditionalState } from './lib/conditional-state'
export { FieldConditionalWrapper } from './lib/conditional-field-wrapper'

// Contexts
export { FormContext, useFormContext } from './lib/form-context'
export { FormConfigContext, useFormConfig, DEFAULT_FORM_STRINGS, resolveFormStrings } from './lib/form-config-context'
export type { FormConfig, FormStrings } from './lib/form-config-context'
export { ThemeContext, useFormTheme } from './lib/theme-context'

// Search query adapter contract (Apollo adapter lives in '@nestledjs/forms-core/apollo')
export { SearchQueryContext, SearchQueryProvider, useSearchQueryAdapter } from './lib/search-query-context'
export type { SearchQueryResult, UseSearchQuery } from './lib/search-query-context'

// Hooks
export { useFormValue, useFormValues } from './lib/hooks/use-form-value'
export { useFieldValidation } from './lib/hooks/use-field-validation'
export { useFieldError } from './lib/hooks/use-field-error'
export {
  useValidationDependencies,
  buildValidationDependencyMap,
  dependentsOf,
} from './lib/hooks/use-validation-dependencies'
export { useSearchSelect, defaultOptionsMap } from './lib/hooks/use-search-select'
export { useLoadOptions } from './lib/hooks/use-load-options'
export { useDebounce } from './lib/utils/debounce'
export { deepEqual } from './lib/utils/deep-equal'

// Validation utilities
export {
  createFieldValidation,
  createFormResolver,
  buildFieldsResolver,
  validateGroup,
  getValidationGroups,
  getFieldsInGroup,
  shouldValidateField,
  type FormFieldLike,
  type FormResolverOptions,
  type InferSchemaType,
} from './lib/utils/validation'

// Schema validation: what `schema` accepts, and the resolver <Form> uses for it
export { standardSchemaResolver, validateSchema, FORM_ERROR_KEY } from './lib/utils/standard-schema'
export type {
  FormSchema,
  LegacyZodSchema,
  SchemaIssue,
  SchemaValidationResult,
  StandardSchemaV1,
  StandardSchemaV1Issue,
  StandardSchemaV1Props,
  StandardSchemaV1Result,
} from './lib/utils/standard-schema'

// Currency utilities
export {
  CURRENCY_CONFIGS,
  getCurrencyConfig,
  getCurrencyOptions,
  getPopularCurrencyOptions,
  formatCurrency,
  parseCurrency,
  getCurrencyStep,
  resolveCurrencyConfig,
  isSupportedCurrency,
  convertCurrency,
  formatCurrencyForDisplay,
} from './lib/utils/currency'

// Date/time utilities
export {
  getDateFromDateTime,
  formatDateFromDateTime,
  getDateTimeFromValue,
  formatDateTimeFromValue,
  parseLocalDate,
  parseLocalDateTime,
  formatLocalDate,
  formatLocalDateTime,
} from './lib/utils/date-time'

// Re-export react-hook-form's FieldValues for consumers
export type { FieldValues } from 'react-hook-form'

// Re-export useWatch so consumers can subscribe through the *same* react-hook-form
// instance <Form> uses. react-hook-form is a peerDependency, and under pnpm's
// isolated node_modules an app that doesn't depend on it directly cannot resolve
// it at all — so without this there is no supported way to read a form value
// reactively from a component that doesn't own the form. Prefer useFormValue.
export { useWatch } from 'react-hook-form'
export type { UseFormReturn } from 'react-hook-form'
