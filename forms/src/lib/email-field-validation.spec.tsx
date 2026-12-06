import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect } from 'vitest'
import { z } from 'zod'
import { FormFieldClass, EmailFieldOptions } from '@nestledjs/forms-core'
import { Form } from './form'

function renderEmailForm(options: EmailFieldOptions, defaultValue?: string) {
  const submit = vi.fn()
  render(
    <Form
      id="email-validation-form"
      submit={submit}
      defaultValues={defaultValue === undefined ? undefined : { email: defaultValue }}
      fields={[
        FormFieldClass.email('email', { label: 'Email', ...options }),
        FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
      ]}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
  return submit
}

async function expectRejected(submit: ReturnType<typeof vi.fn>, message = 'Please enter a valid email address') {
  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(submit).not.toHaveBeenCalled()
}

const INVALID = ['foo', 'a@', '@example.com', 'a@b', 'a b@example.com', 'a@@example.com', 'a@example.', '.a@example.com']
const VALID = ['user@example.com', 'first.last+tag@sub.example.co.uk', "o'neil@example.org", 'a_b-c@example-domain.io']

describe('EmailField validates the address format by default', () => {
  describe.each([
    ['a required field', { required: true }],
    ['an optional field', {}],
  ] as const)('on %s', (_label, options) => {
    it.each(INVALID)('rejects %j', async (value) => {
      const submit = renderEmailForm(options, value)
      await expectRejected(submit)
    })

    it.each(VALID)('accepts %j', async (value) => {
      const submit = renderEmailForm(options, value)
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
      expect(submit.mock.calls[0][0]).toMatchObject({ email: value })
    })
  })

  it('rejects a malformed address typed into the input', async () => {
    const submit = vi.fn()
    render(
      <Form
        id="email-typed-form"
        submit={submit}
        fields={[
          FormFieldClass.email('email', { label: 'Email', required: true }),
          FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
        ]}
      />,
    )
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'foo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    await expectRejected(submit)
  })

  it('ignores surrounding ASCII whitespace, as an email input strips it', async () => {
    const submit = renderEmailForm({}, ' user@example.com\t')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('rejects surrounding non-ASCII whitespace, which an email input keeps', async () => {
    const submit = renderEmailForm({}, '\u00a0user@example.com\u2003')
    await expectRejected(submit)
  })

  it('passes an empty optional field', async () => {
    const submit = renderEmailForm({}, '')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('passes an optional field with no value at all', async () => {
    const submit = renderEmailForm({})
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('still reports an empty required field as required, not as malformed', async () => {
    const submit = renderEmailForm({ required: true }, '')
    await expectRejected(submit, 'This field is required')
    expect(screen.queryByText('Please enter a valid email address')).not.toBeInTheDocument()
  })

  it('uses errorMessages.invalid_format as the message, like z.email()', async () => {
    const submit = renderEmailForm({ errorMessages: { invalid_format: 'That is not an email' } }, 'foo')
    await expectRejected(submit, 'That is not an email')
  })

  it('lets a field validate function replace the built-in check', async () => {
    const submit = renderEmailForm({ required: true, validate: () => true }, 'not-an-email')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0][0]).toMatchObject({ email: 'not-an-email' })
  })

  it('lets a field schema replace the built-in check', async () => {
    const submit = renderEmailForm({ schema: z.string().min(3) }, 'username')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0][0]).toMatchObject({ email: 'username' })
  })

  it("reports the field schema's own message when it rejects the value", async () => {
    const submit = renderEmailForm({ schema: z.email('Schema says no') }, 'foo')
    await expectRejected(submit, 'Schema says no')
  })
})
