'use client'

import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { get, useForm, UseFormProps, FieldValues, FieldErrors } from 'react-hook-form'
import {
  FormField,
  FormContext,
  ThemeContext,
  FormConfigContext,
  buildFieldsResolver,
  useValidationDependencies,
  createSubmitHandler,
  deepEqual,
  resolveFormStrings,
  type FormTheme,
  type FormConfig,
  type FormStrings,
  type FormSchema,
} from '@nestledjs/forms-core'
import clsx from 'clsx'
import { RenderFormField } from './render-form-field'
import { createFinalTheme } from './utils/resolve-theme'
import { syncNativeValues } from './utils/native-input-sync'

export interface FormProps<T extends FieldValues = Record<string, unknown>> extends UseFormProps<T> {
  id: string
  fields?: (FormField | null)[]
  children?: React.ReactNode
  submit: (values: T) => void | Promise<unknown>
  className?: string
  /**
   * If true, the entire form is in read-only mode.
   */
  readOnly?: boolean
  /**
   * Determines how the fields should appear when in read-only mode.
   * 'value': Renders the data as plain text. (Default)
   * 'disabled': Renders the UI component in a disabled state.
   */
  readOnlyStyle?: 'value' | 'disabled'
  theme?: Partial<FormTheme>
  /**
   * Controls the visibility of field labels globally across the form.
   * - 'default': Shows labels for all fields except Checkbox (default behavior).
   * - 'all': Shows labels for all fields, including Checkbox.
   * - 'none': Hides all labels.
   */
  labelDisplay?: 'all' | 'default' | 'none'

  /**
   * Override any of the library's user-facing strings (loading, "No results
   * found", the default required error, aria-labels, ...) for localization.
   * Merged over the English defaults.
   */
  strings?: Partial<FormStrings>

  /**
   * Optional schema for form-level validation: Zod, Valibot, ArkType or any
   * Standard Schema (https://standardschema.dev) validator.
   * When provided, this schema will validate the entire form's data structure.
   * Can be used alongside field-level schemas for comprehensive validation.
   *
   * @example
   * ```tsx
   * import { z } from 'zod'
   *
   * const schema = z.object({
   *   username: z.string().min(3),
   *   email: z.string().email(),
   *   age: z.number().min(18)
   * })
   *
   * <Form
   *   id="user-form"
   *   schema={schema}
   *   fields={[...]}
   *   submit={handleSubmit}
   * />
   * ```
   */
  schema?: FormSchema

  /**
   * Current validation group to validate.
   * When specified, only fields belonging to this group will be validated.
   * Useful for multi-step forms where you want to validate only the current step.
   *
   * @example
   * ```tsx
   * // Validate only step 1 fields
   * <Form
   *   id="multi-step-form"
   *   validationGroup="step-1"
   *   fields={[...]}
   *   submit={handleSubmit}
   * />
   * ```
   */
  validationGroup?: string

  /**
   * All possible validation groups in this form.
   * Used for validation group management and step-by-step validation.
   *
   * @example
   * ```tsx
   * <Form
   *   id="multi-step-form"
   *   validationGroups={['personal-info', 'contact-info', 'preferences']}
   *   validationGroup={currentStep}
   *   fields={[...]}
   *   submit={handleSubmit}
   * />
   * ```
   */
  validationGroups?: string[]

  /**
   * Opt in to skipping validation for fields hidden by `showWhen`. When true,
   * a field whose `showWhen` currently returns false gets no required,
   * schema, validate or validateWithForm error, errors the form-level
   * `schema` reports at (or under) that field's key are dropped, and the
   * field never blocks submit. It is validated again as soon as it is shown.
   *
   * Hidden fields' values are still included in the submitted values (as they
   * are by default); filter them in `submit` if you don't want them. A
   * form-level schema refinement reported at another key or at no key (for
   * example a whole-object `refine` without `path`) is not affected.
   *
   * Default false: hidden fields are validated like visible ones.
   */
  skipHiddenFieldValidation?: boolean
}

// Module-level defaults keep identity stable across renders: an inline `{}`
// default parameter would recompute the theme and re-render every
// ThemeContext consumer on each Form render
const EMPTY_THEME = {}
const DEFAULT_FINAL_THEME = createFinalTheme(EMPTY_THEME)

const FOCUSABLE = 'input, select, textarea, button, [tabindex]'

/**
 * Focuses the first field, in document order, that holds an error. Matches a
 * control by `name` first, then by `id` (fields render `id={field.key}`).
 * Returns false when no focusable control was found.
 */
function focusFirstInvalid(formEl: HTMLFormElement, errors: FieldErrors): boolean {
  const controls = formEl.querySelectorAll<HTMLElement>(FOCUSABLE)
  for (const el of Array.from(controls)) {
    if ((el as HTMLInputElement).disabled || (el as HTMLInputElement).type === 'hidden') continue
    const key = el.getAttribute('name') || el.id
    if (key && get(errors, key)) {
      el.focus()
      return true
    }
  }
  return false
}

/**
 * Main form component that provides both declarative and imperative form usage patterns.
 * 
 * Supports declarative usage via the `fields` prop and imperative usage via children.
 * Provides form context for field components and handles form submission.
 * 
 * @template T - The type of the form values object
 * @param id - Unique identifier for the form element
 * @param fields - Array of field definitions for declarative usage (optional)
 * @param children - React children for imperative usage (optional)
 * @param submit - Function called when form is submitted with validated values
 * @param defaultValues - Initial values for form fields
 * @param className - CSS classes to apply to the form element
 * @param readOnly - Whether the entire form should be in read-only mode
 * @param readOnlyStyle - How read-only fields should be displayed ('value' | 'disabled')
 * @param theme - Partial theme object to customize form appearance
 * @param labelDisplay - Global label visibility setting ('all' | 'default' | 'none')
 * @returns A form element with context providers for field components
 * 
 * @example
 * ```tsx
 * // Declarative usage
 * <Form
 *   id="user-form"
 *   fields={[
 *     FormFieldClass.text('username', { label: 'Username', required: true }),
 *     FormFieldClass.email('email', { label: 'Email', required: true }),
 *   ]}
 *   submit={(values) => console.log(values)}
 * />
 * 
 * // Imperative usage
 * <Form id="custom-form" submit={(values) => handleSubmit(values)}>
 *   <RenderFormField field={FormFieldClass.text('name', { label: 'Name' })} />
 *   <button type="submit">Submit</button>
 * </Form>
 * 
 * // Mixed usage
 * <Form
 *   id="mixed-form"
 *   fields={[FormFieldClass.text('username', { label: 'Username' })]}
 *   submit={(values) => handleSubmit(values)}
 * >
 *   <RenderFormField field={FormFieldClass.password('password', { label: 'Password' })} />
 *   <button type="submit">Submit</button>
 * </Form>
 * ```
 */
export function Form<T extends FieldValues = Record<string, unknown>>({
  id,
  fields,
  children,
  submit,
  defaultValues,
  className,
  readOnly = false,
  readOnlyStyle = 'value',
  theme: userTheme = EMPTY_THEME,
  labelDisplay = 'default',
  strings,
  schema,
  validationGroup,
  validationGroups,
  skipHiddenFieldValidation = false,
}: Readonly<FormProps<T>>) {
  const formStrings = useMemo(() => resolveFormStrings(strings), [strings])
  // Create resolver for validation if needed
  const resolver = useMemo(
    () =>
      buildFieldsResolver<T>({
        schema,
        fields,
        validationGroup,
        defaultRequiredMessage: formStrings.requiredError,
        skipHiddenFields: skipHiddenFieldValidation,
      }),
    [schema, fields, validationGroup, validationGroups, formStrings.requiredError, skipHiddenFieldValidation],
  )

  const form = useForm<T>({
    defaultValues,
    resolver,
    mode: 'onBlur', // Try onBlur to see if validation triggers
    reValidateMode: 'onChange', // Re-validate on every change
    // Focus is handled in onInvalid below: in document order, and for fields
    // whose registered ref isn't the focusable element.
    shouldFocusError: false,
  })

  // validationDependencies: re-validate dependents when a dependency changes
  useValidationDependencies(form, fields)

  const prevDefaultValuesRef = useRef(defaultValues)
  useEffect(() => {
    if (defaultValues && typeof defaultValues !== 'function') {
      if (!deepEqual(defaultValues, prevDefaultValuesRef.current)) {
        prevDefaultValuesRef.current = defaultValues
        form.reset(defaultValues)
      }
    }
  }, [defaultValues, form])

  const finalTheme = useMemo(
    () => (userTheme === EMPTY_THEME ? DEFAULT_FINAL_THEME : createFinalTheme(userTheme)),
    [userTheme],
  )
  // Create the value for our new context
  const formConfig = useMemo<FormConfig>(
    () => ({ labelDisplay, strings: formStrings }),
    [labelDisplay, formStrings],
  )

  // Shared pipeline: strips button keys and applies submit transforms
  // (explicit per-field transforms win, otherwise the per-type default)
  const handleSubmitWithTransform = useMemo(() => createSubmitHandler<T>(fields, submit), [fields, submit])

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      const formEl = event.currentTarget
      // Autofill can fill an input without firing any event; read the DOM
      // before validating so a visibly filled field isn't reported empty.
      syncNativeValues(formEl)
      const onInvalid = (errors: FieldErrors<T>) => {
        if (focusFirstInvalid(formEl, errors)) return
        const firstKey = Object.keys(errors)[0]
        if (firstKey) form.setFocus(firstKey as Parameters<typeof form.setFocus>[0])
      }
      return form.handleSubmit(handleSubmitWithTransform, onInvalid)(event)
    },
    [form, handleSubmitWithTransform],
  )

  return (
    <FormConfigContext.Provider value={formConfig}>
      <ThemeContext.Provider value={finalTheme}>
        <FormContext.Provider value={form as unknown as import('react-hook-form').UseFormReturn<import('react-hook-form').FieldValues>}>
          <form id={id} noValidate className={clsx('space-y-6', className)} onSubmit={onSubmit}>
            {/* Render fields from the declarative array */}
            {fields
              ?.filter((field): field is FormField => field !== null)
              .map((field) => (
                <RenderFormField
                  key={field.key}
                  field={field}
                  formReadOnly={readOnly}
                  formReadOnlyStyle={readOnlyStyle}
                />
              ))}

            {/* Render any manually placed fields */}
            {children}

            {/* The default submit button has been removed. Users must add their own <Button type="submit">. */}
          </form>
        </FormContext.Provider>
      </ThemeContext.Provider>
    </FormConfigContext.Provider>
  )
}
