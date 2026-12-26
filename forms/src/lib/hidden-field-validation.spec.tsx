import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { Form } from './form'
import { FormFieldClass } from '@nestledjs/forms-core'

const REQUIRED = 'This field is required'

const tick = () => new Promise((resolve) => setTimeout(resolve, 50))

function fields() {
  return [
    FormFieldClass.checkbox('more', { label: 'Tell us more' }),
    FormFieldClass.text('details', {
      label: 'Details',
      required: true,
      showWhen: (values) => values.more === true,
    }),
    FormFieldClass.text('notes', {
      label: 'Notes',
      showWhen: (values) => values.more === true,
      validate: (value) => (value ?? '').length > 2 || 'Too short',
    }),
    FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
  ]
}

const clickSubmit = () => fireEvent.click(screen.getByRole('button', { name: /submit/i }))

describe('skipHiddenFieldValidation', () => {
  it('default: a hidden required field still blocks submit', async () => {
    const submit = vi.fn()
    render(<Form id="hidden-default" submit={submit} defaultValues={{ more: false }} fields={fields()} />)

    expect(screen.queryByLabelText('Details')).toBeNull()
    clickSubmit()
    await tick()
    expect(submit).not.toHaveBeenCalled()
  })

  it('a hidden required field does not block submit, and its value is still submitted', async () => {
    const submit = vi.fn()
    render(
      <Form
        id="hidden-skip"
        skipHiddenFieldValidation
        submit={submit}
        defaultValues={{ more: false, details: '', notes: 'x' }}
        fields={fields()}
      />,
    )

    clickSubmit()
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0][0]).toEqual({ more: false, details: '', notes: 'x' })
  })

  it('validates the field again once it is shown', async () => {
    const submit = vi.fn()
    render(<Form id="hidden-shown" skipHiddenFieldValidation submit={submit} defaultValues={{ more: false }} fields={fields()} />)

    fireEvent.click(screen.getByLabelText('Tell us more'))
    await waitFor(() => expect(document.getElementById('details')).toBeTruthy())

    clickSubmit()
    await waitFor(() => expect(screen.getByText(REQUIRED)).toBeTruthy())
    expect(screen.getByText('Too short')).toBeTruthy()
    expect(submit).not.toHaveBeenCalled()
  })

  describe('form-level schema', () => {
    const schema = z.object({
      more: z.boolean().optional(),
      details: z.string().min(1, 'Details needed'),
    })
    const schemaFields = () => [
      FormFieldClass.checkbox('more', { label: 'Tell us more' }),
      FormFieldClass.text('details', { label: 'Details', showWhen: (values) => values.more === true }),
      FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
    ]

    it('default: the schema error on a hidden field blocks submit', async () => {
      const submit = vi.fn()
      render(<Form id="schema-default" schema={schema} submit={submit} defaultValues={{ more: false, details: '' }} fields={schemaFields()} />)
      clickSubmit()
      await tick()
      expect(submit).not.toHaveBeenCalled()
    })

    it('drops the schema error for a hidden field, and enforces it once shown', async () => {
      const submit = vi.fn()
      render(
        <Form
          id="schema-skip"
          schema={schema}
          skipHiddenFieldValidation
          submit={submit}
          defaultValues={{ more: false, details: '' }}
          fields={schemaFields()}
        />,
      )
      clickSubmit()
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
      expect(submit.mock.calls[0][0]).toEqual({ more: false, details: '' })

      fireEvent.click(screen.getByLabelText('Tell us more'))
      await waitFor(() => expect(document.getElementById('details')).toBeTruthy())
      clickSubmit()
      await waitFor(() => expect(screen.getByText('Details needed')).toBeTruthy())
      expect(submit).toHaveBeenCalledTimes(1)
    })
  })
})
