import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Form } from './form'
import { FormFieldClass } from '@nestledjs/forms-core'

const MISMATCH = 'Passwords must match'

function passwordFields(withDependencies = true) {
  return [
    FormFieldClass.password('password', { label: 'Password' }),
    FormFieldClass.password('confirmPassword', {
      label: 'Confirm Password',
      validateWithForm: (value, formValues) => value === formValues.password || MISMATCH,
      ...(withDependencies ? { validationDependencies: ['password'] } : {}),
    }),
    FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
  ]
}

const input = (id: string) => document.getElementById(id) as HTMLInputElement

function type(id: string, value: string) {
  fireEvent.change(input(id), { target: { value } })
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 50))

describe('validationDependencies', () => {
  it('clears a stale cross-field error when the dependency changes', async () => {
    render(<Form id="deps-stale" submit={vi.fn()} fields={passwordFields()} />)

    type('password', 'secret-1')
    fireEvent.blur(input('password'))
    type('confirmPassword', 'secret-2')
    fireEvent.blur(input('confirmPassword'))
    await waitFor(() => expect(screen.getByText(MISMATCH)).toBeTruthy())

    // Fix the *other* field: the confirm error must go away
    type('password', 'secret-2')
    await waitFor(() => expect(screen.queryByText(MISMATCH)).toBeNull())

    // ...and come back when the dependency diverges again
    type('password', 'secret-3')
    await waitFor(() => expect(screen.getByText(MISMATCH)).toBeTruthy())
  })

  it('without validationDependencies the error stays stale (documents the default)', async () => {
    render(<Form id="deps-none" submit={vi.fn()} fields={passwordFields(false)} />)

    type('password', 'secret-1')
    fireEvent.blur(input('password'))
    type('confirmPassword', 'secret-2')
    fireEvent.blur(input('confirmPassword'))
    await waitFor(() => expect(screen.getByText(MISMATCH)).toBeTruthy())

    type('password', 'secret-2')
    await tick()
    expect(screen.getByText(MISMATCH)).toBeTruthy()
  })

  it('does not show an error on an untouched dependent field', async () => {
    render(<Form id="deps-untouched" submit={vi.fn()} fields={passwordFields()} />)

    type('password', 'secret-1')
    fireEvent.blur(input('password'))
    type('password', 'secret-12')
    await tick()

    expect(screen.queryByText(MISMATCH)).toBeNull()
  })

  it('re-validates an untouched dependent once the form has been submitted', async () => {
    const submit = vi.fn()
    render(<Form id="deps-submitted" submit={submit} fields={passwordFields()} />)

    type('password', 'secret-1')
    fireEvent.click(screen.getByRole('button', { name: /submit/i }))
    await waitFor(() => expect(screen.getByText(MISMATCH)).toBeTruthy())

    // Make confirm match by clearing password: '' === ''
    type('password', '')
    await waitFor(() => expect(screen.queryByText(MISMATCH)).toBeNull())
    expect(submit).not.toHaveBeenCalled()
  })
})
