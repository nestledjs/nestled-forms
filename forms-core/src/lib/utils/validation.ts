import { FieldValues, RegisterOptions, Resolver, ResolverResult, get, set } from 'react-hook-form'
import { BaseFieldOptions, FormFieldType, InputFieldOptions } from '../form-types'
import { DEFAULT_FORM_STRINGS } from '../form-config-context'
import { FormSchema, StandardSchemaV1, standardSchemaResolver, validateSchema } from './standard-schema'

// The schema a register-time validator checks when that schema is its only
// rule. The resolver reads it to skip re-running a schema it has already run
// on the same value in the same pass (see collectRegisteredRuleErrors).
const SCHEMA_ONLY = Symbol('nestled.schemaOnlyValidator')

type SchemaOnlyValidator = ((value: any, formValues?: any) => Promise<true | string>) & {
  [SCHEMA_ONLY]?: FormSchema
}

function schemaOnlyValidatorSchema(validate: unknown): FormSchema | undefined {
  return typeof validate === 'function' ? (validate as SchemaOnlyValidator)[SCHEMA_ONLY] : undefined
}

// Helper function to create a register-time validator from a schema
function createSchemaValidator(schema: FormSchema, errorMessages?: Record<string, string | undefined>) {
  const validator: SchemaOnlyValidator = async (value: any) => {
    const result = await validateSchema(schema, value)
    if (!('issues' in result)) return true
    const firstIssue = result.issues[0]
    // `||`, not `??`: an empty-string override means "no override", so fall
    // back to the schema's own message rather than showing a blank error.
    return (firstIssue.code ? errorMessages?.[firstIssue.code] : undefined) || firstIssue.message
  }
  validator[SCHEMA_ONLY] = schema
  return validator
}

// Helper function to combine validators
function combineValidators(existing: any, newValidator: any) {
  return async (value: any, formValues: any) => {
    const existingResult = await existing(value, formValues)
    if (existingResult !== true) return existingResult
    return newValidator(value, formValues)
  }
}

// Helper function to run schema validation for one field's value
async function runSchemaValidation(
  schema: FormSchema,
  value: any,
  errorMessages?: Record<string, string | undefined>
): Promise<{ type: string; message: string } | null> {
  // validateSchema never throws: a throwing schema comes back as a 'schema'
  // issue, so it can't pass the field as valid
  const result = await validateSchema(schema, value)
  if (!('issues' in result)) return null
  const firstIssue = result.issues[0]
  return {
    type: firstIssue.code ?? 'validation',
    message: (firstIssue.code ? errorMessages?.[firstIssue.code] : undefined) || firstIssue.message
  }
}

/**
 * Required-check emptiness: null/undefined, empty/whitespace string, empty array,
 * and NaN (a cleared number input) are empty. `0` is a real value. `false` is
 * treated as empty to match HTML/react-hook-form semantics for required
 * checkboxes ("must be checked").
 */
function isEmptyValue(value: any): boolean {
  if (value === null || value === undefined || value === false) return true
  if (typeof value === 'string') return value.trim() === ''
  if (typeof value === 'number') return Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  return false
}

// Helper function to validate a single field
async function validateField(
  field: { key: string; options: InputFieldOptions },
  value: any,
  values: any,
  defaultRequiredMessage = DEFAULT_FORM_STRINGS.requiredError
): Promise<{ type: string; message: string } | null> {
  const { options: fieldOptions } = field

  // Skip validation if conditions not met
  if (fieldOptions.validateWhen && !fieldOptions.validateWhen(values)) {
    return null
  }

  // Check required validation
  const isRequired = fieldOptions.required || fieldOptions.requiredWhen?.(values)
  if (isRequired && isEmptyValue(value)) {
    return {
      type: 'required',
      message: fieldOptions.errorMessages?.required || defaultRequiredMessage
    }
  }

  // Run schema validation
  if (fieldOptions.schema) {
    const schemaError = await runSchemaValidation(fieldOptions.schema, value, fieldOptions.errorMessages)
    if (schemaError) return schemaError
  }

  // Run custom validate function
  if (fieldOptions.validate) {
    const result = await fieldOptions.validate(value)
    if (result !== true) {
      return {
        type: 'validate',
        message: result as string
      }
    }
  }

  // Run validateWithForm function
  if (fieldOptions.validateWithForm) {
    const result = await fieldOptions.validateWithForm(value, values)
    if (result !== true) {
      return {
        type: 'validateWithForm',
        message: result as string
      }
    }
  }

  return null
}

// Helper to add a validator to existing rules
function addValidatorToRules(
  rules: RegisterOptions,
  validator: any,
  key: string
): void {
  if (!rules.validate) {
    rules.validate = validator
    return
  }

  if (typeof rules.validate === 'object') {
    rules.validate[key] = validator
    return
  }

  // rules.validate is a function, combine with new validator
  rules.validate = combineValidators(rules.validate, validator)
}

// Helper to run validators from an object
async function runObjectValidators(
  validators: Record<string, any>,
  value: any,
  formValues: any
): Promise<true | string> {
  for (const [, validator] of Object.entries(validators)) {
    if (typeof validator === 'function') {
      const result = await validator(value, formValues)
      if (result !== true) return result
    }
  }
  return true
}

// Helper to create conditional validation wrapper
function createConditionalWrapper(
  originalValidate: any,
  field: InputFieldOptions,
  currentValidationGroup?: string
): (value: any, formValues: any) => Promise<true | string> {
  const wrapper: SchemaOnlyValidator = async (value: any, formValues: any) => {
    // Skip validation if conditions not met
    const shouldSkipConditional = field.validateWhen && !field.validateWhen(formValues)
    if (shouldSkipConditional) {
      return true
    }

    // Skip validation if not in current group
    const isInDifferentGroup = currentValidationGroup &&
      field.validationGroup &&
      field.validationGroup !== currentValidationGroup
    if (isInDifferentGroup) {
      return true
    }

    // Run the original validation
    if (typeof originalValidate === 'function') {
      return originalValidate(value, formValues)
    }

    if (typeof originalValidate === 'object') {
      return runObjectValidators(originalValidate, value, formValues)
    }

    return true
  }
  // Still only the schema underneath: the wrapper adds skips, not rules
  const schema = schemaOnlyValidatorSchema(originalValidate)
  if (schema) wrapper[SCHEMA_ONLY] = schema
  return wrapper
}

/**
 * Creates validation rules for a field that combine schema validation
 * (Zod, Valibot, ArkType or any Standard Schema validator) with traditional
 * validation functions.
 *
 * @param field - The field configuration containing validation options
 * @param isRequired - Whether the field is currently required (considering dynamic conditions)
 * @returns RegisterOptions for react-hook-form register function
 */
export function createFieldValidation(
  field: InputFieldOptions,
  isRequired: boolean,
  currentValidationGroup?: string,
  defaultRequiredMessage = DEFAULT_FORM_STRINGS.requiredError
): RegisterOptions {
  const rules: RegisterOptions = {}

  // Add required validation (per-field errorMessages.required wins over the
  // form-level/localized default)
  if (isRequired) {
    rules.required = field.errorMessages?.required || defaultRequiredMessage
  }

  // Add schema validation if present
  if (field.schema) {
    const schemaValidate = createSchemaValidator(field.schema, field.errorMessages)
    addValidatorToRules(rules, schemaValidate, 'schema')
  }

  // Add custom validation function if present
  if (field.validate) {
    const validator = field.validate
    addValidatorToRules(rules, (value: any) => validator(value), 'custom')
  }

  // Add cross-field validation if present
  if (field.validateWithForm) {
    addValidatorToRules(rules, field.validateWithForm, 'crossField')
  }

  // Wrap validation with conditional and group checks
  const needsConditionalWrapper = rules.validate && (field.validateWhen || field.validationGroup)
  if (needsConditionalWrapper) {
    rules.validate = createConditionalWrapper(rules.validate, field, currentValidationGroup)
  }

  return rules
}

/** Options for createFormResolver beyond its positional arguments. */
export interface FormResolverOptions {
  /**
   * Don't validate a field whose `showWhen` currently returns false: no
   * required, schema, validate or validateWithForm error, and errors the
   * form-level schema reports at (or under) that field's key are dropped, so
   * a hidden field never blocks submit. It is validated again as soon as
   * `showWhen` returns true. Hidden values are still submitted. Default false.
   */
  skipHiddenFields?: boolean
}

/**
 * True when the field has a `showWhen` that returns false for these values.
 * A throwing `showWhen` counts as visible, matching how the renderers treat it.
 */
function isFieldHidden(field: { key?: string; options: BaseFieldOptions }, formValues: any): boolean {
  const showWhen = field.options.showWhen
  if (!showWhen) return false
  try {
    return !showWhen(formValues)
  } catch {
    return false
  }
}

// Remove the error at a dotted path, then any containers it leaves empty
function unsetError(errors: Record<string, any>, path: string): void {
  const parts = path.split('.')
  const parents: Array<[Record<string, any>, string]> = []
  let node: any = errors
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof node !== 'object' || node === null || !(parts[i] in node)) return
    parents.push([node, parts[i]])
    node = node[parts[i]]
  }
  if (typeof node !== 'object' || node === null) return
  delete node[parts[parts.length - 1]]
  for (let i = parents.length - 1; i >= 0; i--) {
    const [parent, key] = parents[i]
    const child = parent[key]
    if (typeof child === 'object' && child !== null && Object.keys(child).length === 0) {
      delete parent[key]
    } else {
      break
    }
  }
}

function dropHiddenFieldErrors(
  errors: Record<string, any>,
  hideableFields: Array<{ key: string; options: InputFieldOptions }>,
  values: any
): void {
  for (const field of hideableFields) {
    if (isFieldHidden(field, values)) unsetError(errors, field.key)
  }
}

/**
 * Creates a form-level resolver that can handle both a form-level schema and field-level validation.
 * This allows for mixed validation strategies within the same form.
 *
 * @param schema - Optional schema for form-level validation (Zod, Valibot, ArkType or any Standard Schema validator)
 * @param fields - Array of form fields with their validation configurations
 * @returns A resolver function for react-hook-form
 */
export function createFormResolver<TFieldValues extends FieldValues = FieldValues>(
  schema?: FormSchema,
  fields?: Array<{ key: string; options: InputFieldOptions }>,
  currentValidationGroup?: string,
  defaultRequiredMessage?: string,
  resolverOptions: FormResolverOptions = {}
): Resolver<TFieldValues> | undefined {
  const skipHidden = !!resolverOptions.skipHiddenFields
  // Only fields with a showWhen can be hidden; without one there is nothing to skip
  const hideableFields = skipHidden ? (fields ?? []).filter((f) => f.options.showWhen) : []

  // Every field with any validation-relevant option must go through the
  // resolver: react-hook-form ignores register/Controller rules entirely once
  // a resolver is set, so leaving e.g. required-only fields out silently
  // disables their validation.
  // Note: Button fields should already be filtered out before calling this function
  const fieldsNeedingValidation =
    fields?.filter(
      (f) =>
        f.options.required ||
        f.options.requiredWhen ||
        f.options.schema ||
        f.options.validateWithForm ||
        f.options.validate,
    ) ?? []

  if (!schema && !fieldsNeedingValidation.length) {
    return undefined
  }

  // Form-level schema with no field-level validation: the schema resolver alone
  if (schema && !fieldsNeedingValidation.length) {
    const schemaOnly = standardSchemaResolver<TFieldValues>(schema)
    if (!hideableFields.length) return schemaOnly
    // skipHiddenFields: drop the schema's errors for fields hidden right now.
    // When the schema passed, its parsed output stays the submitted values;
    // when it failed only on hidden fields there is no parsed output, so the
    // raw values are submitted.
    return async (values, context, options) => {
      const result = await schemaOnly(values, context, options)
      const errors = { ...(result.errors as Record<string, any>) }
      if (!Object.keys(errors).length) return result
      dropHiddenFieldErrors(errors, hideableFields, values)
      return (
        Object.keys(errors).length ? { values: {}, errors } : { values, errors: {} }
      ) as ResolverResult<TFieldValues>
    }
  }

  const schemaResolver = schema ? standardSchemaResolver<TFieldValues>(schema) : undefined

  // Custom resolver: form-level schema (if any) and field-level validation
  // both run; field-level errors win on key collisions.
  return async (values, context, options) => {
    const errors: Record<string, any> = {}

    if (schemaResolver) {
      const schemaResult = await schemaResolver(values, context, options)
      Object.assign(errors, schemaResult.errors)
      if (hideableFields.length) dropHiddenFieldErrors(errors, hideableFields, values)
    }

    await collectFieldErrors(fieldsNeedingValidation, values, currentValidationGroup, errors, defaultRequiredMessage, skipHidden)
    await collectRegisteredRuleErrors(
      options.fields ?? {},
      values,
      errors,
      fields ?? [],
      currentValidationGroup,
      schemasRunThisPass(fieldsNeedingValidation, values, currentValidationGroup, skipHidden),
      skipHidden
    )

    return {
      values: Object.keys(errors).length ? {} : values,
      errors
    }
  }
}

async function collectFieldErrors(
  fields: Array<{ key: string; options: InputFieldOptions }>,
  values: any,
  currentValidationGroup: string | undefined,
  errors: Record<string, any>,
  defaultRequiredMessage?: string,
  skipHidden = false
): Promise<void> {
  for (const field of fields) {
    // Respect validateWhen, the active validation group (multi-step forms)
    // and, when opted in, the field's showWhen
    if (!shouldValidateField(field, values, currentValidationGroup, skipHidden)) {
      continue
    }

    // get()/set() so dotted keys ('address.city') read the nested value
    // and report the error where react-hook-form looks it up
    const error = await validateField(field, get(values, field.key), values, defaultRequiredMessage)
    if (error) {
      set(errors, field.key, error)
    }
  }
}

// Run register-time `validate` rules too (e.g. the phone field's
// auto-injected format validator, useFieldValidation composites):
// react-hook-form ignores register rules whenever a resolver exists, so
// the resolver has to execute them itself from options.fields.
// The field schemas collectFieldErrors ran in this pass, by field key.
function schemasRunThisPass(
  fields: Array<{ key: string; options: InputFieldOptions }>,
  values: any,
  currentValidationGroup: string | undefined,
  skipHidden = false
): Map<string, FormSchema> {
  const run = new Map<string, FormSchema>()
  for (const field of fields) {
    if (field.options.schema && shouldValidateField(field, values, currentValidationGroup, skipHidden)) {
      run.set(field.key, field.options.schema)
    }
  }
  return run
}

async function collectRegisteredRuleErrors(
  registeredFields: Record<string, unknown>,
  values: any,
  errors: Record<string, any>,
  configuredFields: Array<{ key: string; options: InputFieldOptions }> = [],
  currentValidationGroup?: string,
  schemasAlreadyRun: Map<string, FormSchema> = new Map(),
  skipHidden = false
): Promise<void> {
  // A registered rule doesn't know the form's active validation group, so a
  // configured field that validateWhen or the group excludes is skipped here
  // exactly as collectFieldErrors skips it.
  const skipped = new Set(
    configuredFields
      .filter((field) => !shouldValidateField(field, values, currentValidationGroup, skipHidden))
      .map((field) => field.key)
  )

  for (const [name, registered] of flattenRegisteredFields(registeredFields)) {
    if (skipped.has(name)) continue
    if (get(errors, name)) continue
    const registeredValidate = registered.validate
    if (!registeredValidate) continue
    // A rule that is only the field's schema, which collectFieldErrors has
    // already run on this value without an error: running it again would
    // call every async refinement a second time. A rule combining the schema
    // with anything else (a phone format check, a validate function) still
    // runs whole.
    const onlySchema = schemaOnlyValidatorSchema(registeredValidate)
    if (onlySchema && schemasAlreadyRun.get(name) === onlySchema) continue

    const result = await runRegisteredValidate(registeredValidate, get(values, name), values)
    if (result !== true && result !== undefined) {
      set(errors, name, {
        type: 'validate',
        message: typeof result === 'string' ? result : 'Invalid value',
      })
    }
  }
}

// react-hook-form nests options.fields by key ('address.city' arrives as
// { address: { city: field } }), so walk down to the registered fields — the
// objects carrying their full dotted `name` as a string. A container never
// does: a child field called `name`, `ref` or `validate` is an object there.
function flattenRegisteredFields(
  node: Record<string, unknown>,
  out: Array<[string, { validate?: unknown }]> = [],
  depth = 0
): Array<[string, { validate?: unknown }]> {
  for (const entry of Object.values(node)) {
    if (typeof entry !== 'object' || entry === null) continue
    const candidate = entry as { name?: unknown; ref?: unknown; validate?: unknown }
    if (typeof candidate.name === 'string') {
      out.push([candidate.name, candidate])
    } else if (depth < 10) {
      flattenRegisteredFields(entry as Record<string, unknown>, out, depth + 1)
    }
  }
  return out
}

async function runRegisteredValidate(validate: unknown, value: any, values: any): Promise<unknown> {
  if (typeof validate === 'function') {
    return validate(value, values)
  }
  if (typeof validate === 'object' && validate !== null) {
    return runObjectValidators(validate as Record<string, any>, value, values)
  }
  return true
}

/** Minimal field shape the resolver builder needs (structurally matches FormField). */
export interface FormFieldLike {
  key: string
  type: FormFieldType
  options: InputFieldOptions
}

/**
 * Builds the form resolver from field definitions when any field (or the
 * form) declares validation. required/requiredWhen count: react-hook-form
 * ignores register rules once a resolver exists.
 */
export function buildFieldsResolver<TFieldValues extends FieldValues = FieldValues>(options: {
  schema?: FormSchema
  fields?: (FormFieldLike | null)[]
  validationGroup?: string
  /** Localized fallback for required errors (per-field errorMessages.required wins) */
  defaultRequiredMessage?: string
  /**
   * Don't validate fields whose `showWhen` currently returns false (see
   * FormResolverOptions.skipHiddenFields). Default false.
   */
  skipHiddenFields?: boolean
}): Resolver<TFieldValues> | undefined {
  const { schema, fields, validationGroup, defaultRequiredMessage, skipHiddenFields } = options

  const needsResolver = schema || fields?.some(f => {
    if (f?.type === FormFieldType.Button) return false // Never validate buttons
    const opts = f?.options
    return opts?.schema || opts?.validateWithForm || opts?.validate || opts?.required || opts?.requiredWhen
  })

  if (!needsResolver) {
    return undefined
  }

  return createFormResolver<TFieldValues>(
    schema,
    fields?.filter((f): f is FormFieldLike => f !== null)
      .filter(f => f.type !== FormFieldType.Button) // Never validate button fields
      .map(f => ({
        key: f.key,
        options: f.options
      })),
    validationGroup,
    defaultRequiredMessage,
    { skipHiddenFields }
  )
}

/**
 * Creates a validation function that only validates fields in a specific group.
 * Useful for multi-step forms where you want to validate only the current step.
 *
 * @param form - The react-hook-form instance
 * @param validationGroup - The group to validate
 * @param fields - Array of form fields
 * @returns Promise that resolves to true if valid, or validation errors
 */
export async function validateGroup<T extends FieldValues>(
  form: { getValues: () => T; trigger: (names?: string[]) => Promise<boolean> },
  validationGroup: string,
  fields: Array<{ key: string; options: BaseFieldOptions & { validationGroup?: string } }>
): Promise<boolean> {
  // Get field names that belong to this validation group
  const groupFields = fields
    .filter(field => field.options.validationGroup === validationGroup)
    .map(field => field.key)

  if (groupFields.length === 0) return true

  // Trigger validation only for fields in this group
  return await form.trigger(groupFields)
}

/**
 * Gets all validation groups present in the form fields.
 *
 * @param fields - Array of form fields
 * @returns Array of unique validation group names
 */
export function getValidationGroups(
  fields: Array<{ key: string; options: BaseFieldOptions & { validationGroup?: string } }>
): string[] {
  const groups = new Set<string>()

  fields.forEach(field => {
    if (field.options.validationGroup) {
      groups.add(field.options.validationGroup)
    }
  })

  return Array.from(groups).sort((a, b) => a.localeCompare(b))
}

/**
 * Gets all fields that belong to a specific validation group.
 *
 * @param fields - Array of form fields
 * @param validationGroup - The group to filter by
 * @returns Array of fields in the specified group
 */
export function getFieldsInGroup(
  fields: Array<{ key: string; options: BaseFieldOptions & { validationGroup?: string } }>,
  validationGroup: string
): Array<{ key: string; options: BaseFieldOptions & { validationGroup?: string } }> {
  return fields.filter(field => field.options.validationGroup === validationGroup)
}

/**
 * Checks if a field should be validated based on current form values and validation conditions.
 *
 * @param field - The field to check
 * @param formValues - Current form values
 * @param currentValidationGroup - Current validation group (if any)
 * @param skipHiddenFields - Also skip a field whose `showWhen` currently returns false
 * @returns true if field should be validated, false otherwise
 */
export function shouldValidateField(
  field: { key?: string; options: BaseFieldOptions & {
    validateWhen?: (formValues: any) => boolean
    validationGroup?: string
  }},
  formValues: any,
  currentValidationGroup?: string,
  skipHiddenFields = false
): boolean {
  if (skipHiddenFields && isFieldHidden(field, formValues)) {
    return false
  }

  // Check conditional validation
  if (field.options.validateWhen && !field.options.validateWhen(formValues)) {
    return false
  }

  // Check validation group
  if (currentValidationGroup && field.options.validationGroup &&
      field.options.validationGroup !== currentValidationGroup) {
    return false
  }

  return true
}

/**
 * Utility to extract the output type of a schema for better type inference.
 * Works with any Standard Schema validator (Zod 3.24+ and Zod 4, Valibot,
 * ArkType) and with older Zod 3 schemas.
 *
 * Read structurally rather than through a Zod type: zod 3 exposes the output
 * type as `_output`, zod 4 as `_zod.output`, and this has to resolve under
 * whichever major the consumer installed.
 */
export type InferSchemaType<T> = T extends StandardSchemaV1
  ? NonNullable<T['~standard']['types']>['output']
  : T extends { _output: infer Output }
    ? Output
    : T extends { _zod: { output: infer Output } }
      ? Output
      : never