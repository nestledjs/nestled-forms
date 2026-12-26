'use client'

import { useEffect, useMemo, useRef } from 'react'
import { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { BaseFieldOptions } from '../form-types'

type FieldWithDependencies = {
  key: string
  options: BaseFieldOptions & { validationDependencies?: string[] }
} | null | undefined

/**
 * Maps each dependency name to the fields that list it in
 * `validationDependencies`.
 */
export function buildValidationDependencyMap(fields?: readonly FieldWithDependencies[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const field of fields ?? []) {
    const dependencies = field?.options.validationDependencies
    if (!field || !dependencies?.length) continue
    for (const dependency of dependencies) {
      if (!dependency || dependency === field.key) continue
      const dependents = map.get(dependency) ?? []
      if (!dependents.includes(field.key)) dependents.push(field.key)
      map.set(dependency, dependents)
    }
  }
  return map
}

// 'address' depends on a change to 'address.city' and the other way round
// (setValue('address', {...}) changes 'address.city')
function pathsOverlap(a: string, b: string): boolean {
  return a === b || a.startsWith(`${b}.`) || b.startsWith(`${a}.`)
}

/** The fields to re-validate after `changedName` changed. */
export function dependentsOf(map: Map<string, string[]>, changedName: string): string[] {
  const result: string[] = []
  for (const [dependency, dependents] of map) {
    if (!pathsOverlap(dependency, changedName)) continue
    for (const dependent of dependents) {
      if (dependent !== changedName && !result.includes(dependent)) result.push(dependent)
    }
  }
  return result
}

/**
 * Implements `validationDependencies`: when a field named in another field's
 * `validationDependencies` changes, that dependent field is re-validated too.
 *
 * A dependent is only re-validated once the user has interacted with it
 * (touched or changed it — a change seen here counts too, for fields that
 * write with setValue and so never mark themselves dirty), it already shows an
 * error, or the form has been submitted — so an untouched "confirm password" field doesn't show an error
 * while the user is still typing the password.
 *
 * <Form> and <NativeForm> call this for their `fields` prop. Fields rendered
 * as children can opt in by calling it with the form instance and the field
 * definitions.
 */
export function useValidationDependencies<TFieldValues extends FieldValues = FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields?: readonly FieldWithDependencies[],
): void {
  const dependencyMap = useMemo(() => buildValidationDependencyMap(fields), [fields])
  // Dependent fields whose value has changed since mount or the last reset
  const changedDependents = useRef(new Set<string>())

  useEffect(() => {
    if (!dependencyMap.size) return undefined
    const dependentKeys = new Set([...dependencyMap.values()].flat())
    const changed = changedDependents.current
    const subscription = form.watch((_values, { name }) => {
      if (!name) {
        // reset() or a whole-form update: start over
        changed.clear()
        return
      }
      for (const key of dependentKeys) {
        if (pathsOverlap(key, name)) changed.add(key)
      }
      const dependents = dependentsOf(dependencyMap, name).filter((dependent) => {
        if (changed.has(dependent) || form.formState.isSubmitted) return true
        const state = form.getFieldState(dependent as Path<TFieldValues>)
        return state.isTouched || state.isDirty || state.invalid
      })
      if (dependents.length) {
        void form.trigger(dependents as Path<TFieldValues>[])
      }
    })
    return () => subscription.unsubscribe()
  }, [form, dependencyMap])
}
