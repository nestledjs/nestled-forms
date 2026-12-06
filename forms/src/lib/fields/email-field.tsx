'use client'

import { useMemo } from 'react'
import clsx from 'clsx'
import { FormField, FormFieldProps, FormFieldType, useFormTheme, useFieldValidation } from '@nestledjs/forms-core'
import { fieldA11yProps } from './field-a11y'
import { withNativeInputSync } from '../utils/native-input-sync'
import { makeEmailValidator } from '../utils/email-validation'
import { useWatch } from 'react-hook-form'

export function EmailField({
  form,
  field,
  hasError,
  formReadOnly = false,
  formReadOnlyStyle = 'value',
}: Readonly<FormFieldProps<Extract<FormField, { type: FormFieldType.Email }>> & {
  formReadOnly?: boolean
  formReadOnlyStyle?: 'value' | 'disabled'
}>) {
  // Get the fully resolved theme from the context
  const theme = useFormTheme()
  const emailTheme = theme.emailField

  // Determine read-only state with field-level precedence
  const isReadOnly = field.options.readOnly ?? formReadOnly
  const readOnlyStyle = field.options.readOnlyStyle ?? formReadOnlyStyle
  const value = useWatch({ control: form.control, name: field.key }) ?? ''

  // Check the address format unless the field brings its own validate or
  // schema, which replaces the built-in check (validate: () => true opts out).
  // errorMessages.invalid_format overrides the message, as it does for z.email().
  const invalidFormatMessage = field.options.errorMessages?.invalid_format
  const fieldWithEmailValidation = useMemo(() => {
    if (field.options.validate || field.options.schema) return field
    return {
      ...field,
      options: { ...field.options, validate: makeEmailValidator(invalidFormatMessage || undefined) },
    }
  }, [field, invalidFormatMessage])

  // Get validation rules including schema and cross-field validation
  const validationRules = useFieldValidation(fieldWithEmailValidation, form)

  if (isReadOnly) {
    if (readOnlyStyle === 'disabled') {
      return (
        <input
          id={field.key}
          type="email"
          className={clsx(
            emailTheme.input,
            emailTheme.disabled,
            hasError && emailTheme.error
          )}
          disabled={true}
          value={value}
          readOnly
        />
      )
    }
    // Render as plain value
    return (
      <div className={clsx(emailTheme.readOnlyValue)}>
        {value || '—'}
      </div>
    )
  }

  return (
    <input
      id={field.key}
      type="email"
      autoComplete="email"
      disabled={field.options.disabled}
      placeholder={field.options.placeholder}
      defaultValue={field.options.defaultValue}
      required={field.options.required}
      {...withNativeInputSync(form, form.register(field.key, validationRules))}
      {...fieldA11yProps(field.key, hasError, field.options.helpText)}
      className={clsx(
        emailTheme.input,
        field.options.disabled && emailTheme.disabled,
        hasError && emailTheme.error
      )}
    />
  )
}
