import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { Pressable, Text } from 'react-native'
import { NativeForm } from './form'
import { FormFieldClass, useFormContext } from '@nestledjs/forms-core'

// Native mirror of forms/src/lib/validation-dependencies.spec.tsx and
// hidden-field-validation.spec.tsx. Native text inputs write with setValue, so
// they never mark themselves dirty or touched: the dependency hook counts a
// change it sees on the dependent field as interaction instead.
//
// RNTL v14 renders on a concurrent root, so render() is async and must be
// awaited before querying.

const MISMATCH = 'Passwords must match'
const REQUIRED = 'This field is required'

const passwordFields = () => [
  FormFieldClass.password('password', { label: 'Password' }),
  FormFieldClass.password('confirmPassword', {
    label: 'Confirm Password',
    validateWithForm: (value, formValues) => value === formValues.password || MISMATCH,
    validationDependencies: ['password'],
  }),
]

const changeText = async (label: string, text: string) => {
  const result: unknown = fireEvent.changeText(screen.getByLabelText(label), text)
  if (result && typeof (result as Promise<unknown>).then === 'function') await result
}

const press = async (text: string) => {
  const result: unknown = fireEvent.press(screen.getByText(text))
  if (result && typeof (result as Promise<unknown>).then === 'function') await result
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 50))

describe('validationDependencies (native)', () => {
  it('clears a stale cross-field error when the dependency changes', async () => {
    await render(<NativeForm id="deps-stale" submit={jest.fn()} fields={passwordFields()} />)

    await changeText('Password', 'secret-1')
    await changeText('Confirm Password', 'secret-2')
    await waitFor(() => expect(screen.getByText(MISMATCH)).toBeTruthy())

    await changeText('Password', 'secret-2')
    await waitFor(() => expect(screen.queryByText(MISMATCH)).toBeNull())
  })

  it('does not show an error on an untouched dependent field', async () => {
    await render(<NativeForm id="deps-untouched" submit={jest.fn()} fields={passwordFields()} />)

    await changeText('Password', 'secret-1')
    await changeText('Password', 'secret-12')
    await tick()

    expect(screen.queryByText(MISMATCH)).toBeNull()
  })
})

function ShowMore() {
  const form = useFormContext()
  return (
    <Pressable onPress={() => form.setValue('more', true)}>
      <Text>SHOW</Text>
    </Pressable>
  )
}

const hiddenFields = () => [
  FormFieldClass.custom('show', { customField: () => <ShowMore /> }),
  FormFieldClass.text('details', {
    label: 'Details',
    required: true,
    showWhen: (values) => values.more === true,
  }),
  FormFieldClass.button('go', { text: 'Submit', type: 'submit' }),
]

describe('skipHiddenFieldValidation (native)', () => {
  it('default: a hidden required field still blocks submit', async () => {
    const submit = jest.fn()
    await render(<NativeForm id="hidden-default" submit={submit} defaultValues={{ more: false }} fields={hiddenFields()} />)

    await press('Submit')
    await tick()
    expect(submit).not.toHaveBeenCalled()
  })

  it('skips a hidden required field, and validates it again once shown', async () => {
    const submit = jest.fn()
    await render(
      <NativeForm
        id="hidden-skip"
        skipHiddenFieldValidation
        submit={submit}
        defaultValues={{ more: false, details: '' }}
        fields={hiddenFields()}
      />,
    )

    await press('Submit')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0][0]).toEqual({ more: false, details: '' })

    await press('SHOW')
    await waitFor(() => expect(screen.getByLabelText('Details')).toBeTruthy())
    await press('Submit')
    await waitFor(() => expect(screen.getByText(REQUIRED)).toBeTruthy())
    expect(submit).toHaveBeenCalledTimes(1)
  })
})
