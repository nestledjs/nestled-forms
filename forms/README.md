# @nestledjs/forms

A flexible React form library that supports both **declarative** and **imperative** usage patterns with full TypeScript support.

## 🚀 Features

- **Dual API**: Use declaratively with field arrays or imperatively with individual components
- **TypeScript First**: Full type safety and IntelliSense support
- **Flexible**: Mix and match declarative and imperative patterns
- **Conditional Logic**: Dynamic show/hide, required, and disabled field behavior based on form values
- **Themeable**: Customizable styling system
- **Validation**: Built-in validation with react-hook-form, and schemas from Zod, Valibot, ArkType or any Standard Schema validator
- **Read-only Support**: Toggle between editable and read-only modes
- **Rich Field Types**: 20+ field types including text, email, select, date pickers, markdown editor, and more

## 📦 Installation

`@nestledjs/forms` installs `@nestledjs/forms-core` for you. Its peer
dependencies are installed by your app, so that your app and the form packages
share one copy of each:

```bash
npm install @nestledjs/forms react react-dom react-hook-form zod@^4.6.6 dayjs
# or
pnpm add @nestledjs/forms react react-dom react-hook-form zod@^4.6.6 dayjs
```

| Peer | Range | Required |
| --- | --- | --- |
| `react`, `react-dom` | `>=18.0.0` | yes |
| `react-hook-form` | `^7.0.0` | yes |
| `zod` | `^3.0.0 \|\| ^4.0.0` | yes — see below |
| `dayjs` | `^1.11.0` | yes (date formatting in `@nestledjs/forms-core`) |
| `@mdxeditor/editor` | `^3.39.1` | only for the `MarkdownEditor` field |
| `@apollo/client` | `^3.0.0 \|\| ^4.0.0` | only for `@nestledjs/forms/apollo` |

**Which Zod.** Both majors are accepted, but install **Zod 4.6.6 or later**.
Zod 3 still works, but it is no longer tested in CI and is discouraged: every Zod release below 4.6.6 — all of Zod 3 included — is affected by advisory
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and no
Zod 3 release is patched. `zod` is required even if you validate with Valibot,
ArkType or nothing at all, because the packages' types refer to it. See
[Schema validation setup](#schema-validation-setup) for what `schema` accepts.

`@hookform/resolvers` is not needed. If you are upgrading from 0.9, see
[Upgrading from 0.9](#-upgrading-from-09).

For React Native, use [`@nestledjs/forms-native`](https://github.com/nestledjs/nestled-forms/blob/develop/forms-native/README.md)
instead.

## ⬆️ Upgrading from 0.9

0.10.0 is a minor bump on 0.x, so a `^0.9.x` range does not pick it up; change
the version in your `package.json` for all `@nestledjs/forms*` packages
together.

- **Zod.** The peer range is now `^3.0.0 || ^4.0.0`. Moving to Zod 4.6.6 or
  later is recommended (see above); Zod 3 still works but is no longer tested
  in CI. If you key `errorMessages` on Zod issue
  codes, check them: Zod 4 renamed `invalid_string` to `invalid_format` and
  `invalid_enum_value` to `invalid_value`.
- **`@hookform/resolvers`** is no longer a peer. The form-level resolver is
  built in; you can remove the package if nothing else in your app uses it.
- **`dayjs`** is now a required peer. It always was in practice (the packages
  import it), but it was marked optional, so an app without it failed at
  import time. Install it if you don't have it.
- **Breaking: `FormThemeSchema` is no longer a Zod object.** `.parse()` and
  `.safeParse()` still work for theme shapes. `.extend()`, `.shape`,
  `.partial()` and passing it to a form resolver are gone. Use the `FormTheme`
  type for the resolved theme, and `resolveFormTheme(partial)` to fill out a
  partial theme. `.parse()` on a malformed theme throws a plain `Error` rather
  than a `ZodError`.

See [CHANGELOG.md](../CHANGELOG.md) for everything in 0.10.0.

## 📋 Requirements

### For MarkdownEditor Component

If you plan to use the `MarkdownEditor` field type, you'll need to:

1. **Install the peer dependency:**
   ```bash
   npm install @mdxeditor/editor
   # or
   yarn add @mdxeditor/editor
   # or
   pnpm add @mdxeditor/editor
   ```

2. **Import the required CSS** in your application entry point (e.g., `main.tsx`, `App.tsx`):
   ```tsx
   import '@mdxeditor/editor/style.css'
   ```

## 🎯 Quick Start

### Declarative Usage (Recommended)

Perfect for forms where you can define all fields upfront:

```tsx
import { Form, FormFieldClass } from '@nestledjs/forms'

function UserRegistrationForm() {
  const fields = [
    FormFieldClass.text('firstName', { 
      label: 'First Name', 
      required: true 
    }),
    FormFieldClass.text('lastName', { 
      label: 'Last Name', 
      required: true 
    }),
    FormFieldClass.email('email', { 
      label: 'Email Address', 
      required: true,
      placeholder: 'user@example.com'
    }),
    FormFieldClass.password('password', { 
      label: 'Password', 
      required: true,
      validate: (value) => value.length >= 8 || 'Password must be at least 8 characters'
    }),
    FormFieldClass.select('role', {
      label: 'Role',
      options: [
        { value: 'user', label: 'User' },
        { value: 'admin', label: 'Admin' }
      ]
    })
  ]

  return (
    <Form
      id="registration-form"
      fields={fields}
      submit={(values) => {
        console.log('Form submitted:', values)
        // Handle form submission
      }}
    >
      <button type="submit">Register</button>
    </Form>
  )
}
```

### Imperative Usage

Perfect for dynamic forms or when you need fine-grained control. Supports all the same features including conditional logic:

```tsx
import { Form, RenderFormField, FormFieldClass } from '@nestledjs/forms'

function DynamicContactForm() {
  return (
    <Form
      id="contact-form"
      submit={(values) => console.log('Submitted:', values)}
    >
      <RenderFormField 
        field={FormFieldClass.text('name', { label: 'Name', required: true })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.email('email', { label: 'Email', required: true })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.checkbox('includePhone', { 
          label: 'Include phone number' 
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.phone('phone', { 
          label: 'Phone Number',
          showWhen: (values) => values.includePhone === true,
          requiredWhen: (values) => values.includePhone === true
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.textArea('message', { 
          label: 'Message', 
          rows: 4,
          placeholder: 'Tell us how we can help...'
        })} 
      />
      
      <button type="submit">Send Message</button>
    </Form>
  )
}
```

### Mixed Usage

Combine both approaches for maximum flexibility:

```tsx
import { Form, RenderFormField, FormFieldClass } from '@nestledjs/forms'

function MixedForm() {
  const staticFields = [
    FormFieldClass.text('username', { label: 'Username', required: true }),
    FormFieldClass.email('email', { label: 'Email', required: true }),
  ]

  return (
    <Form
      id="mixed-form"
      fields={staticFields}
      submit={(values) => console.log('Submitted:', values)}
    >
      {/* Static fields are rendered automatically from the fields prop */}
      
      {/* Add dynamic fields as children */}
      <RenderFormField 
        field={FormFieldClass.password('password', { 
          label: 'Password', 
          required: true 
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.checkbox('terms', { 
          label: 'I agree to the terms and conditions',
          required: true
        })} 
      />
      
      <button type="submit">Sign Up</button>
    </Form>
  )
}
```

### Rich Text Editing with Markdown

Create forms with rich text editing capabilities:

```tsx
import { Form, RenderFormField, FormFieldClass } from '@nestledjs/forms'

function BlogPostForm() {
  const handleImageUpload = async (file: File): Promise<string> => {
    // Upload image to your server/CDN
    const formData = new FormData()
    formData.append('image', file)
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    
    const { url } = await response.json()
    return url
  }

  return (
    <Form
      id="blog-post-form"
      submit={(values) => console.log('Blog post:', values)}
    >
      <RenderFormField 
        field={FormFieldClass.text('title', { 
          label: 'Post Title', 
          required: true,
          placeholder: 'Enter your blog post title...'
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.text('slug', { 
          label: 'URL Slug', 
          placeholder: 'my-blog-post'
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.markdownEditor('content', { 
          label: 'Post Content',
          required: true,
          height: 400,
          placeholder: 'Write your blog post content...\n\n**Use markdown** for formatting!\n\n- Bullet lists\n1. Numbered lists\n- [x] Checkboxes\n\n```javascript\nconsole.log("Code blocks work too!")\n```',
          enableImageUpload: true,
          imageUploadHandler: handleImageUpload,
          maxImageSize: 5 * 1024 * 1024, // 5MB
          allowedImageTypes: ['image/png', 'image/jpeg', 'image/gif'],
          maxLength: 10000,
          helpText: 'Supports markdown formatting, images, and code blocks'
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.select('category', {
          label: 'Category',
          options: [
            { value: 'tech', label: 'Technology' },
            { value: 'design', label: 'Design' },
            { value: 'business', label: 'Business' }
          ]
        })} 
      />
      
      <RenderFormField 
        field={FormFieldClass.switch('published', { 
          label: 'Publish immediately'
        })} 
      />
      
      <button type="submit">Save Post</button>
    </Form>
  )
}
```

## 🛠️ Available Field Types

The `FormFieldClass` provides methods for creating all field types:

```tsx
// Text inputs
FormFieldClass.text('field', { label: 'Text Field' })
FormFieldClass.textArea('field', { label: 'Text Area', rows: 4 })
FormFieldClass.email('field', { label: 'Email Field' })
FormFieldClass.password('field', { label: 'Password Field' })
FormFieldClass.url('field', { label: 'URL Field' })
FormFieldClass.phone('field', { label: 'Phone Field' })

// Rich text editing
FormFieldClass.markdownEditor('field', { 
  label: 'Content', 
  height: 300,
  placeholder: 'Enter your markdown content...',
  enableImageUpload: true,
  maxLength: 5000
})

// Numbers and currency
FormFieldClass.number('field', { label: 'Number', min: 0, max: 100 })
FormFieldClass.currency('field', { label: 'Price', currency: 'USD' })

// Selections
FormFieldClass.select('field', { 
  label: 'Select', 
  options: [{ value: 'a', label: 'Option A' }] 
})
FormFieldClass.multiSelect('field', { 
  label: 'Multi Select', 
  options: [{ value: 'a', label: 'Option A' }] 
})
// Radio has no factory: use a plain FormField object
const radioField: FormField = {
  key: 'field',
  type: FormFieldType.Radio,
  options: { label: 'Radio', radioOptions: [{ key: 'a', value: 'a', label: 'Option A' }] },
}

// Checkboxes and switches
FormFieldClass.checkbox('field', { label: 'Checkbox' })
FormFieldClass.switch('field', { label: 'Switch' })

// Date and time
FormFieldClass.datePicker('field', { label: 'Date' })
FormFieldClass.dateTimePicker('field', { label: 'Date & Time' })
// Time picker has no factory: use a plain FormField object
const timeField: FormField = { key: 'field', type: FormFieldType.TimePicker, options: { label: 'Time' } }

// Search and select fields (v0.4.17+ with enhanced clear functionality)
FormFieldClass.multiSelect('field', {
  label: 'Multi Select',
  options: [{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }]
})
FormFieldClass.searchSelect('field', { 
  label: 'Search Select',
  options: [{ value: 'a', label: 'Option A' }],
  placeholder: 'Search or select...'
})
// Async options from any backend (REST, tRPC, fetch) — no GraphQL required.
// Called with '' on mount, then with each (debounced) search term:
FormFieldClass.searchSelect('user', {
  label: 'User',
  options: [],
  loadOptions: async (search) =>
    (await fetch(`/api/users?q=${encodeURIComponent(search)}`).then(r => r.json()))
      .map((u) => ({ value: u.id, label: u.name })),
})
FormFieldClass.searchSelectApollo('field', { 
  label: 'Apollo Search Select',
  document: MY_GRAPHQL_QUERY,
  dataType: 'users',
  searchFields: ['name', 'email', 'firstName'],
  selectOptionsFunction: (items) => items.map(item => ({ 
    value: item.id, 
    label: item.name 
  }))
})
FormFieldClass.searchSelectMulti('field', { 
  label: 'Multi Search Select',
  options: [{ value: 'a', label: 'Option A' }]
})
FormFieldClass.searchSelectMultiApollo('field', { 
  label: 'Apollo Multi Search Select',
  document: MY_GRAPHQL_QUERY,
  dataType: 'users',
  searchFields: ['name', 'email', 'firstName'],
  selectOptionsFunction: (items) => items.map(item => ({ 
    value: item.id, 
    label: item.name 
  }))
})

FormFieldClass.custom('field', {
  label: 'Custom Field',
  customField: ({ value, onChange }) => (
    <MyCustomComponent value={value} onChange={onChange} />
  )
})
```

## 🌍 Localization (strings)

Every user-facing string the library renders — loading indicators, "No results found", the default required error, aria-labels — can be overridden per form via the `strings` prop. Untouched keys keep their English defaults:

```tsx
<Form
  id="fr-form"
  strings={{
    requiredError: 'Ce champ est requis',
    loading: 'Chargement...',
    noResults: 'Aucun résultat',
    selectPlaceholder: 'Sélectionnez une option...',
    removeItem: (label) => `Supprimer ${label}`,
  }}
  fields={fields}
  submit={handleSubmit}
/>
```

See the `FormStrings` type in `@nestledjs/forms-core` for the full key list. Per-field `errorMessages.required` still wins over `strings.requiredError`. The same prop exists on `NativeForm`.

## 🚀 Apollo GraphQL Integration

For applications using Apollo Client, the forms library provides specialized search components that integrate with your GraphQL API.

### Setup

Search select fields fetch options through a pluggable adapter, so the main `@nestledjs/forms` bundle never imports `@apollo/client` — apps without GraphQL pay nothing for it. To enable the Apollo-powered fields, wrap your app once (inside your `ApolloProvider`):

```tsx
import { ApolloProvider } from '@apollo/client/react'
import { ApolloSearchProvider } from '@nestledjs/forms/apollo' // requires @apollo/client v3 or v4

<ApolloProvider client={client}>
  <ApolloSearchProvider>
    <App />
  </ApolloSearchProvider>
</ApolloProvider>
```

Using urql, TanStack Query, or plain fetch instead? Provide your own hook via `<SearchQueryProvider>` from `@nestledjs/forms-core` — any implementation of its `UseSearchQuery` type works, and `@apollo/client` never needs to be installed.

### SearchSelectApollo

Single-select dropdown with server-side search:

```tsx
import { gql } from '@apollo/client'

const SEARCH_USERS_QUERY = gql`
  query SearchUsers($input: SearchInput) {
    users(input: $input) {
      id
      name
      firstName
      lastName
      email
    }
  }
`

FormFieldClass.searchSelectApollo('selectedUser', {
  label: 'Select User',
  document: SEARCH_USERS_QUERY,
  dataType: 'users',
  searchFields: ['name', 'firstName', 'lastName', 'email'], // Configure which fields to search
  selectOptionsFunction: (users) => users.map(user => ({
    value: user.id,
    label: `${user.firstName} ${user.lastName}`
  })),
  filter: (users) => users.slice(0, 10) // Optional client-side filtering
})
```

### SearchSelectMultiApollo

Multi-select dropdown with server-side search:

```tsx
FormFieldClass.searchSelectMultiApollo('selectedUsers', {
  label: 'Select Team Members',
  document: SEARCH_USERS_QUERY,
  dataType: 'users',
  searchFields: ['name', 'firstName', 'lastName', 'email'],
  selectOptionsFunction: (users) => users.map(user => ({
    value: user.id,
    label: `${user.firstName} ${user.lastName}`
  }))
})
```

### Key Features

- **Dynamic Search Fields**: Use `searchFields` to specify which backend fields should be searched
- **Server-side Search**: Efficient handling of large datasets
- **Custom Data Mapping**: Transform API responses with `selectOptionsFunction`
- **Debounced Search**: 500ms delay to reduce API calls
- **Loading States**: Built-in loading indicators
- **Type Safety**: Full TypeScript support with generic data types
- **Enhanced Clear Functionality** (v0.4.17+): Multiple ways to clear selections

### GraphQL Requirements

Your GraphQL queries must accept an `input` parameter:

```graphql
type SearchInput {
  search: String
  searchFields: [String!]  # Frontend specifies which fields to search
  limit: Int
  offset: Int
}

query SearchUsers($input: SearchInput) {
  users(input: $input) {
    id
    name
    firstName
    lastName
    email
  }
}
```

### 🔄 Search Select Clear Functionality (v0.4.17+)

All search select components now include comprehensive clear functionality with three intuitive methods:

#### 1. Clear Button
- **Visual X icon** appears when a value is selected
- Located between the input field and dropdown arrow
- Single click to instantly clear the selection

#### 2. Manual Text Deletion
- Focus the field and delete all text
- When you blur (click away), the selection automatically clears
- Works naturally like users expect from modern forms

#### 3. Backspace on Empty Input
- Press backspace when the input is already empty to clear the selection
- Backspacing through search text doesn't affect the selection until the input is empty

#### Apollo Search Improvements
The Apollo-powered search selects now properly refresh data when cleared:
- Clearing the search input refetches with empty search parameters
- Shows the full unfiltered dataset instead of stale results
- No need for page refresh to see all options
- A failed search (network or GraphQL error) is caught: the field keeps its
  current options and stays usable, and the error is logged with
  `console.warn` instead of surfacing as an unhandled promise rejection

#### Theme Customization
Customize the clear button appearance with new theme properties:

```tsx
const customTheme = {
  searchSelectField: {
    input: 'your-input-classes',
    inputWithClear: 'pr-20', // Extra padding when clear button is shown
    clearButton: 'absolute inset-y-0 right-10 flex items-center pr-2',
    clearIcon: 'h-5 w-5 text-gray-400 hover:text-gray-600',
    // ... other properties
  }
}
```

### 🐛 Dropdown Positioning Issues

If the dropdown options render at the bottom of the page with excessive blank space instead of next to the input field, this is a CSS positioning context issue. This commonly happens when parent elements have CSS properties that create new stacking contexts.

**Common Causes:**
- Parent elements with `transform`, `filter`, or `perspective` CSS properties
- Containers with `position: relative/absolute/fixed` 
- CSS frameworks that apply transforms for animations
- Modal dialogs or overlay components

**Solutions:**

**1. Remove problematic CSS properties from parent containers:**
```css
/* Instead of this: */
.container {
  transform: translateX(0); /* Creates positioning context */
}

/* Use this: */
.container {
  /* Remove or replace transform */
}
```

**2. Override dropdown positioning with higher z-index:**
```css
/* Target the dropdown specifically */
[data-headlessui-state="open"] [role="listbox"] {
  position: fixed !important;
  z-index: 9999 !important;
}
```

**3. Isolate the form field:**
```css
/* Wrap your form field in a container with isolation */
.form-field-container {
  isolation: isolate;
  position: relative;
}
```

**Debugging Steps:**
1. Inspect the dropdown element in browser dev tools when mispositioned
2. Check what element it's positioned relative to
3. Look for CSS transforms/filters on parent elements
4. Try the CSS solutions above to fix positioning context issues

## 🎨 Theming

Customize the appearance of your forms:

```tsx
import { Form, FormFieldClass, tailwindTheme } from '@nestledjs/forms'

const customTheme = {
  textField: {
    input: 'border-2 border-blue-500 rounded-lg px-3 py-2',
    error: 'border-red-500',
    disabled: 'bg-gray-100'
  },
  button: {
    primary: 'bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded'
  }
}

function ThemedForm() {
  return (
    <Form
      id="themed-form"
      theme={customTheme}
      fields={[
        FormFieldClass.text('name', { label: 'Name' }),
        FormFieldClass.email('email', { label: 'Email' })
      ]}
      submit={(values) => console.log(values)}
    >
      <button type="submit" className={customTheme.button.primary}>
        Submit
      </button>
    </Form>
  )
}
```

## 📐 Multi-Column Layouts

Create responsive multi-column layouts using CSS Grid or Flexbox:

### CSS Grid Approach

```tsx
import { Form, RenderFormField, FormFieldClass } from '@nestledjs/forms'

function MultiColumnForm() {
  return (
    <Form id="multi-column-form" submit={(values) => console.log(values)}>
      {/* Two-column grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RenderFormField 
          field={FormFieldClass.text('firstName', { label: 'First Name' })}
          className="col-span-1"
        />
        <RenderFormField 
          field={FormFieldClass.text('lastName', { label: 'Last Name' })}
          className="col-span-1"
        />
      </div>

      {/* Full-width field */}
      <RenderFormField 
        field={FormFieldClass.email('email', { label: 'Email Address' })}
      />

      {/* Three-column grid for address */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RenderFormField 
          field={FormFieldClass.text('street', { label: 'Street' })}
          className="col-span-2"
        />
        <RenderFormField 
          field={FormFieldClass.text('zipCode', { label: 'ZIP' })}
          className="col-span-1"
        />
      </div>

      <button type="submit">Submit</button>
    </Form>
  )
}
```

### Using wrapperClassName in Field Options

```tsx
function GridFormWithFieldOptions() {
  const fields = [
    FormFieldClass.text('firstName', { 
      label: 'First Name',
      wrapperClassName: 'col-span-1'
    }),
    FormFieldClass.text('lastName', { 
      label: 'Last Name',
      wrapperClassName: 'col-span-1'
    }),
    FormFieldClass.email('email', { 
      label: 'Email Address',
      wrapperClassName: 'col-span-2'
    }),
  ]

  return (
    <Form id="grid-form" submit={(values) => console.log(values)}>
      <div className="grid grid-cols-2 gap-4">
        {fields.map(field => (
          <RenderFormField key={field.key} field={field} />
        ))}
      </div>
      <button type="submit">Submit</button>
    </Form>
  )
}
```

### Horizontal Field Layout

```tsx
function HorizontalLayoutForm() {
  return (
    <Form id="horizontal-form" submit={(values) => console.log(values)}>
      <RenderFormField 
        field={FormFieldClass.checkbox('newsletter', { 
          label: 'Subscribe to newsletter',
          layout: 'horizontal'  // Label and input on same line
        })}
      />
      
      <RenderFormField 
        field={FormFieldClass.checkbox('terms', { 
          label: 'I agree to the terms and conditions',
          layout: 'horizontal'
        })}
      />
      
      <button type="submit">Submit</button>
    </Form>
  )
}
```

### Custom Wrapper Functions

```tsx
function CustomWrapperForm() {
  return (
    <Form id="custom-wrapper-form" submit={(values) => console.log(values)}>
      <RenderFormField 
        field={FormFieldClass.text('amount', { 
          label: 'Amount',
          customWrapper: (children) => (
            <div className="flex items-end space-x-2">
              <div className="flex-1">{children}</div>
              <span className="text-gray-500 pb-2">USD</span>
            </div>
          )
        })}
      />
      
      <button type="submit">Submit</button>
    </Form>
  )
}
```

## 🔒 Read-only Mode

Toggle forms between editable and read-only modes:

```tsx
function ReadOnlyForm() {
  const [isReadOnly, setIsReadOnly] = useState(false)
  
  return (
    <div>
      <button onClick={() => setIsReadOnly(!isReadOnly)}>
        {isReadOnly ? 'Edit' : 'View'}
      </button>
      
      <Form
        id="readonly-form"
        readOnly={isReadOnly}
        readOnlyStyle="value" // 'value' or 'disabled'
        fields={[
          FormFieldClass.text('name', { label: 'Name' }),
          FormFieldClass.email('email', { label: 'Email' })
        ]}
        submit={(values) => console.log(values)}
      />
    </div>
  )
}
```

## 👀 Reading Form Values Reactively

To read a field's value from a component inside `<Form>` — a custom field, a summary
panel, a conditionally rendered section — use `useFormValue`:

```tsx
import { Form, useFormValue } from '@nestledjs/forms'

function Mirror() {
  const answer = useFormValue<string>('answer')
  return <p>You picked: {answer}</p>
}

<Form id="quiz" submit={handleSubmit} defaultValues={{ answer: '' }} fields={fields}>
  <Mirror />
</Form>
```

Use `useFormValues()` for the whole form, or the re-exported `useWatch` directly if you
need its other options.

> ⚠️ **Do not use `form.watch(name)` to read a value during render.** It compiles,
> returns the right value on first render, and then silently never updates — no error,
> no warning, no type error. `watch()` re-renders only the component that owns
> `useForm()`, which is `<Form>` itself; because `<Form>` passes `children` straight
> through, React reuses that element reference and skips reconciling the subtree, so
> your component never re-renders.
>
> `form.watch(callback)` is fine — the callback form returns a real subscription.
> `getValues`, `setValue` and `register` all behave normally; the caveat is specific
> to reading reactively during render.

`react-hook-form` is a peer dependency, so importing `useWatch` from it directly is not
reliable — under pnpm's isolated `node_modules` an app that doesn't depend on it cannot
resolve it, and adding it risks a second copy. Import from `@nestledjs/forms` instead
and you subscribe through the same instance `<Form>` uses.

## 🧩 Custom Field Components

Create custom field components using the provided hooks:

```tsx
import { useFormContext, useFormTheme } from '@nestledjs/forms'

function CustomColorPicker({ fieldKey, label }) {
  const form = useFormContext()
  const theme = useFormTheme()
  
  return (
    <div>
      <label>{label}</label>
      <input
        type="color"
        {...form.register(fieldKey)}
        className={theme.textField.input}
      />
    </div>
  )
}

// Usage
function FormWithCustomField() {
  return (
    <Form id="custom-form" submit={(values) => console.log(values)}>
      <CustomColorPicker fieldKey="favoriteColor" label="Favorite Color" />
      <button type="submit">Submit</button>
    </Form>
  )
}
```

## 🔀 Conditional Field Logic

Create dynamic forms where fields show, hide, become required, or get disabled based on other field values:

### Basic Conditional Visibility

```tsx
const fields = [
  FormFieldClass.select('contactMethod', {
    label: 'Contact Method',
    required: true,
    options: [
      { value: 'email', label: 'Email' },
      { value: 'phone', label: 'Phone' },
      { value: 'mail', label: 'Mail' }
    ]
  }),
  
  // This field only appears when email is selected
  FormFieldClass.email('email', {
    label: 'Email Address',
    required: true,
    showWhen: (formValues) => formValues.contactMethod === 'email'
  }),
  
  // This field only appears when phone is selected
  FormFieldClass.phone('phone', {
    label: 'Phone Number',
    required: true,
    showWhen: (formValues) => formValues.contactMethod === 'phone'
  })
]
```

### Conditional Required Fields

```tsx
const fields = [
  FormFieldClass.select('accountType', {
    label: 'Account Type',
    required: true,
    options: [
      { value: 'personal', label: 'Personal' },
      { value: 'business', label: 'Business' }
    ]
  }),
  
  // This field becomes required only for business accounts
  FormFieldClass.text('companyName', {
    label: 'Company Name',
    requiredWhen: (formValues) => formValues.accountType === 'business'
  }),
  
  FormFieldClass.text('taxId', {
    label: 'Tax ID',
    requiredWhen: (formValues) => formValues.accountType === 'business'
  })
]
```

### Conditional Disabled Fields

```tsx
const fields = [
  FormFieldClass.checkbox('useCompanyEmail', {
    label: 'Use company email address'
  }),
  
  // This field becomes disabled when checkbox is checked
  FormFieldClass.email('personalEmail', {
    label: 'Personal Email',
    disabledWhen: (formValues) => formValues.useCompanyEmail === true
  })
]
```

### Complex Conditional Logic

```tsx
const fields = [
  FormFieldClass.select('userType', {
    label: 'User Type',
    options: [
      { value: 'student', label: 'Student' },
      { value: 'teacher', label: 'Teacher' },
      { value: 'admin', label: 'Administrator' }
    ]
  }),
  
  FormFieldClass.checkbox('isHeadOfDepartment', {
    label: 'Head of Department',
    showWhen: (values) => values.userType === 'teacher'
  }),
  
  // Multiple conditions combined
  FormFieldClass.text('officeNumber', {
    label: 'Office Number',
    showWhen: (values) => values.userType === 'teacher' && values.isHeadOfDepartment,
    requiredWhen: (values) => values.userType === 'teacher' && values.isHeadOfDepartment
  })
]
```

### Available Conditional Properties

- **`showWhen(formValues): boolean`** - Controls field visibility
- **`requiredWhen(formValues): boolean`** - Makes field required dynamically
- **`disabledWhen(formValues): boolean`** - Disables field interaction

All conditional functions:
- Receive the current form values as their first parameter
- Are re-evaluated whenever any form value changes
- Work with both declarative and imperative APIs
- Include error handling for robust operation

### Validation of hidden fields

By default a field hidden by `showWhen` is still validated, so a hidden
`required` field blocks submit. Pass `skipHiddenFieldValidation` to `<Form>`
(or `<NativeForm>`) to skip it instead:

```tsx
<Form id="contact" fields={fields} submit={save} skipHiddenFieldValidation />
```

While a field's `showWhen` returns `false`, none of its rules run (`required`,
`requiredWhen`, `schema`, `validate`, `validateWithForm`), errors the
form-level `schema` reports at or under its key are dropped, and it can't block
submit. As soon as it is shown again, it is validated as usual. Hidden fields'
values are still submitted, exactly as without the option; drop them in
`submit` if your API shouldn't receive them. A form-level schema error reported
at another key or at no key (a whole-object `refine` without `path`) is not
affected. A form-level schema's parsed output is submitted when the schema
passes; when it fails only on hidden fields, the raw values are submitted.

## 📝 Validation

Validation runs when a field loses focus and when the form is submitted, then
on every change once a submit has failed. A blocked submit shows each field's
message under it, marks the input `aria-invalid`, and moves focus to the first
invalid field.

### Schema validation setup

`react-hook-form` and [Zod](https://zod.dev) are peer dependencies. The Zod
peer range is `zod@^3 || ^4`; install Zod 4.6.6 or later (earlier releases,
Zod 3 included, are affected by GHSA-mrhx-c7xc-m3w5). Zod 3 still works but is
no longer tested in CI and is discouraged. Neither is bundled, so
install them in your app:

```bash
npm install react-hook-form zod@^4.6.6
# or
pnpm add react-hook-form zod@^4.6.6
```

That is all the wiring there is: pass a schema to a field or to `<Form>` and it
is validated. `@hookform/resolvers` is not needed.

If you are moving an app from Zod 3:

- **`errorMessages` keys follow the installed Zod's issue codes,** which Zod
  renamed between majors: `invalid_string` became `invalid_format` and
  `invalid_enum_value` became `invalid_value`. `too_small`, `too_big` and
  `invalid_type` are unchanged. The package passes your key through to Zod's
  code as-is and does not translate, so an override written against Zod 3 may
  stop matching when you upgrade — check the codes you key on.

Zod is a peer rather than a bundled dependency so that your app and the form
packages share one copy of it. The packages' types refer to it, so it has to
be installed even if you never write a schema, or write yours with something
else.

`schema` accepts any [Standard Schema](https://standardschema.dev) validator —
Zod, [Valibot](https://valibot.dev), [ArkType](https://arktype.io) and others —
on a field and on `<Form>`:

```tsx
import * as v from 'valibot'
import { Form, FormFieldClass } from '@nestledjs/forms'

const signup = v.pipe(
  v.object({
    username: v.string(),
    password: v.pipe(v.string(), v.minLength(8, 'Password must be at least 8 characters')),
    confirmPassword: v.string(),
  }),
  v.forward(
    v.partialCheck(
      [['password'], ['confirmPassword']],
      (input) => input.password === input.confirmPassword,
      'Passwords must match',
    ),
    ['confirmPassword'],
  ),
)

<Form
  id="signup"
  schema={signup}
  fields={[
    FormFieldClass.text('username', {
      label: 'Username',
      schema: v.pipe(v.string(), v.minLength(3, 'Username must be at least 3 characters')),
    }),
    FormFieldClass.password('password', { label: 'Password' }),
    FormFieldClass.password('confirmPassword', { label: 'Confirm password' }),
    FormFieldClass.button('submit', { text: 'Sign up', type: 'submit' }),
  ]}
  submit={createAccount}
/>
```

Zod 3 schemas still work, including releases older than 3.24 that predate
Standard Schema, but only Zod 4 is tested. The examples below use Zod 4.

### Field rules

Every field accepts these options, and they combine — a field fails on the
first rule that fails:

| Option | Runs | Use it for |
| --- | --- | --- |
| `required` | always | A value must be present (`false` counts as empty, for "must be checked" boxes) |
| `requiredWhen(values)` | always | Required only when other fields say so |
| `schema` | always | A schema for this field's value: Zod, Valibot, ArkType or any Standard Schema validator |
| `validate(value)` | always | A custom check, sync or async; return `true` or a message |
| `validateWithForm(value, values)` | always | A check that needs other fields, e.g. "passwords match" |
| `validationDependencies` | trigger | Field names whose changes also re-validate this field (see below) |
| `validateWhen(values)` | gate | Skip all of this field's rules when it returns `false` |
| `validationGroup` | gate | While `<Form validationGroup>` is set, fields in other groups are skipped (multi-step forms) |

```tsx
import { z } from 'zod'
import { Form, FormFieldClass } from '@nestledjs/forms'

const fields = [
  FormFieldClass.text('username', {
    label: 'Username',
    required: true,
    schema: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
    // Override a message by Zod issue code, or `required`
    errorMessages: {
      required: 'Pick a username',
      too_small: 'Usernames are at least 3 characters',
      invalid_format: 'Letters, numbers and underscores only',
    },
  }),
  FormFieldClass.email('email', {
    label: 'Email',
    required: true,
    schema: z.email('Enter a valid email address'),
    validate: async (value) => {
      const response = await fetch(`/api/check-email?email=${encodeURIComponent(value)}`)
      const { exists } = await response.json()
      return exists ? 'That email is already registered' : true
    },
  }),
  FormFieldClass.password('password', { label: 'Password', required: true, schema: z.string().min(12) }),
  FormFieldClass.password('confirmPassword', {
    label: 'Confirm password',
    required: true,
    validateWithForm: (value, values) => value === values.password || 'Passwords must match',
    // Re-check this field when the password changes, so the error clears
    // as soon as the user fixes either field
    validationDependencies: ['password'],
  }),
]
```

`validationDependencies` lists the fields a field's validation reads. When one
of them changes, the field is re-validated too; without it, "Passwords must
match" stays on screen after the user corrects the password, until the confirm
field itself changes. The extra re-validation only happens once the field has
been touched or changed, already shows an error, or the form has been
submitted, so an untouched confirm field doesn't show an error while the
password is still being typed. It applies to fields in `<Form fields>`
(`<NativeForm>` too); dotted names match in both directions, so `'address'`
reacts to `address.city`. For fields rendered as children, call
`useValidationDependencies(form, fields)` from `@nestledjs/forms-core`.

A field shows the first schema issue for its value, with its message replaced by
`errorMessages[issue.code]` when you've set one. Issue codes come from the
validator: Zod and ArkType issues have one, Valibot issues don't, so with
Valibot put the message in the schema (`v.minLength(3, 'Too short')`).

An email field checks the address format by default, with the same pattern as
Zod 4's `z.email()`, so `foo` and `a@` fail with "Please enter a valid email
address". `errorMessages.invalid_format` replaces the message; that key is the
Zod 4 issue code (Zod 3 uses `invalid_string`). An empty optional field passes;
`required` decides whether it may be empty. A field's own `validate` replaces
the built-in check, as it does for the phone field, so `validate: () => true`
accepts any text. Unlike the phone field, a field `schema` also replaces it:
include `z.email()` in that schema to keep the format check, as above.

The check doesn't run when `<Form>` has a form-level `schema` and no field
declares `required`, `requiredWhen`, `schema`, `validate` or
`validateWithForm`: the form then validates with that schema alone. The phone
field's check has the same gap. In that setup, put `z.email()` in the form
schema. A later `@nestledjs/forms-core` release will close this gap.

### Form-level schema

Pass `schema` to `<Form>` to validate the whole value object — useful for rules
that span fields, or when the schema already exists elsewhere. Field rules
still run alongside it, and a field-level error wins when both report the same
key.

```tsx
const signup = z
  .object({
    email: z.email(),
    password: z.string().min(12),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: 'Passwords must match',
    path: ['confirmPassword'],
  })

<Form id="signup" schema={signup} fields={fields} submit={createAccount} />
```

Each field shows the first issue the schema reports for its path. When the
form has no field-level rules, `submit` receives the schema's output (trimmed,
coerced or defaulted values included).

An issue with no path — a whole-object `.refine()` without `path` — blocks the
submit but belongs to no field, so no field shows it. Give the refinement a
`path`, as above, or read it from `formState.errors[FORM_ERROR_KEY]`
(`FORM_ERROR_KEY` is exported; react-hook-form reserves `errors.root`, so it
isn't used). An issue on an array itself is reported at `items.root`, next to
the errors of its items.

`<Form>` builds its resolver for you. If you call `useForm` yourself, the same
resolver is exported: `useForm({ resolver: standardSchemaResolver(signup) })`,
or `buildFieldsResolver({ schema: signup, fields })` to include field rules.

### Nested keys

Dotted keys such as `address.city` validate and submit as nested values
(`{ address: { city: '…' } }`). In a form-level schema, nest the object the
same way.

### Messages and localization

The fallback required message comes from the `strings` prop
(`strings.requiredError`); a field's `errorMessages.required` wins over it.
See [Localization](#-localization-strings).

### Using `RenderFormField` without `<Form>`

A `RenderFormField` placed under your own `FormContext.Provider` subscribes to
its own errors, so its message appears even when nothing above it re-renders.
`required` and the other field rules are enforced by the resolver that `<Form>`
builds; when you call `useForm` yourself, pass the same resolver:

```tsx
import { useForm } from 'react-hook-form'
import { FormContext, RenderFormField, buildFieldsResolver } from '@nestledjs/forms'

const form = useForm({ resolver: buildFieldsResolver({ fields }) })
```

## ✍️ Markdown Editor Configuration

The markdown editor provides rich text editing with full markdown support:

```tsx
FormFieldClass.markdownEditor('content', {
  label: 'Content',
  required: true,
  
  // Editor appearance
  height: 400,
  placeholder: 'Enter your content...',
  
  // Content validation
  maxLength: 5000,
  
  // Output format configuration
  outputFormat: 'both', // 'markdown' | 'html' | 'both'
  onHtmlChange: (html) => {
    // Handle HTML output when outputFormat is 'html' or 'both'
    console.log('Generated HTML:', html)
  },
  
  // Image upload configuration
  enableImageUpload: true,
  imageUploadHandler: async (file: File) => {
    // Custom upload logic
    const formData = new FormData()
    formData.append('image', file)
    const response = await fetch('/api/upload', { method: 'POST', body: formData })
    const { url } = await response.json()
    return url
  },
  imageUploadMode: 'custom', // 'base64' | 'custom' | 'immediate'
  maxImageSize: 5 * 1024 * 1024, // 5MB
  allowedImageTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
  
  // Help text
  helpText: 'Supports markdown formatting, images, and code blocks',
  
  // Read-only configuration
  readOnly: false,
  readOnlyStyle: 'value', // 'value' | 'disabled'

  // Advanced: custom MDXEditor plugins (replaces all defaults)
  plugins: [
    headingsPlugin(),
    listsPlugin(),
    tablePlugin(),
    toolbarPlugin({ toolbarContents: () => <MyCustomToolbar /> }),
  ],
})
```

### Markdown Editor Features

- **Rich text toolbar** with formatting options including a heading picker (Normal / H1 / H2 / H3)
- **Live preview** of markdown content
- **Dual format output** - Get both markdown and HTML
- **Image upload** with drag-and-drop support
- **Code blocks** with syntax highlighting
- **Lists** (bullet, numbered, checkbox)
- **Links** and **blockquotes**
- **Keyboard shortcuts** for common actions
- **Read-only mode** for viewing content

### Markdown Editor Usage Tips

1. **Lists**: Use the toolbar button to toggle between bullet and numbered lists
2. **Images**: Drag and drop images directly into the editor
3. **Code blocks**: Use triple backticks (```) for code blocks
4. **Shortcuts**: Press `Ctrl+B` for bold, `Ctrl+I` for italic, etc.
5. **Checkboxes**: Type `- [ ]` for unchecked or `- [x]` for checked items

### Dual Format Output

The Markdown Editor can output in three modes:

- **`'markdown'`** (default): Only outputs markdown content
- **`'html'`**: Converts and outputs HTML content
- **`'both'`**: Outputs both markdown (in the main field) and HTML (in a `_html` suffixed field)

```tsx
// Example: Get both markdown and HTML
FormFieldClass.markdownEditor('content', {
  outputFormat: 'both',
  onHtmlChange: (html) => {
    // Access HTML as it's generated
    setGeneratedHtml(html)
  }
})

// When outputFormat is 'both', form data will contain:
// - content: "# Hello\n\nThis is **bold**"
// - content_html: "<h1>Hello</h1><p>This is <strong>bold</strong></p>"
```

**⚠️ Security Note**: The built-in markdown-to-HTML conversion is basic and designed for simple use cases. For production use:
- Use robust, security-tested parsers like `marked`, `markdown-it`, or `remark`
- The built-in converter includes ReDoS protection (input size limits, safe regex patterns)
- Consider server-side conversion for untrusted input to avoid client-side DoS attacks

### Custom Plugins

The `plugins` option gives you full control over the MDXEditor plugin set. When provided, it completely replaces the default plugins — you get exactly what you pass in, nothing more.

This is useful when you need features beyond the defaults (tables, diff view, custom MDX elements) or want a completely custom toolbar:

```tsx
import {
  headingsPlugin,
  listsPlugin,
  tablePlugin,
  toolbarPlugin,
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  InsertTable,
  Separator,
} from '@mdxeditor/editor'

FormFieldClass.markdownEditor('content', {
  label: 'Content',
  plugins: [
    headingsPlugin(),
    listsPlugin(),
    tablePlugin(),
    toolbarPlugin({
      toolbarContents: () => (
        <>
          <BlockTypeSelect />
          <Separator />
          <BoldItalicUnderlineToggles />
          <Separator />
          <InsertTable />
        </>
      ),
    }),
  ],
})
```

When `plugins` is not provided, the editor uses sensible defaults: headings, lists, blockquotes, links, link dialogs, markdown shortcuts, and a toolbar with a heading picker, undo/redo, bold/italic/underline, code, lists, and links.

### Modal-on-Modal Conflicts

If your MarkdownEditor is inside a modal and the link/image dialogs don't appear properly, this is due to z-index conflicts. Here's how to fix it:

**Option 1: Custom Overlay Container**
```tsx
FormFieldClass.markdownEditor('content', {
  label: 'Content',
  overlayContainer: document.getElementById('your-modal-container'), // Render popups inside your modal
})
```

**Option 2: Higher Z-Index**
```tsx
FormFieldClass.markdownEditor('content', {
  label: 'Content', 
  popupZIndex: 10000, // Set higher than your modal's z-index
})
```

**Option 3: CSS Override**
```css
/* In your global CSS */
.mdxeditor-popup-container {
  z-index: 9999 !important; /* Higher than your modal */
}
```

## 🎛️ Advanced Configuration

### Label Display Control

```tsx
<Form
  id="form"
  labelDisplay="none" // 'all' | 'default' | 'none'
  fields={fields}
  submit={handleSubmit}
/>
```

### Field-level Configuration

```tsx
const field = FormFieldClass.text('name', {
  label: 'Name',
  required: true,
  disabled: false,
  readOnly: false,
  readOnlyStyle: 'value', // 'value' | 'disabled'
  helpText: 'Enter your full name',
  placeholder: 'John Doe',
  defaultValue: 'Default Name',
  validate: (value) => value.length > 0 || 'Name is required',
  
  // Conditional logic properties
  showWhen: (formValues) => formValues.shouldShowName,
  requiredWhen: (formValues) => formValues.accountType === 'business',
  disabledWhen: (formValues) => formValues.useGeneratedName
})
```

## 📚 API Reference

### Core Components

- **`Form`**: Main form component supporting both declarative and imperative usage
- **`RenderFormField`**: Renders individual form fields (imperative usage)
- **`FormFieldClass`**: Factory class for creating field definitions

### Hooks

- **`useFormContext<T>()`**: Access form state and methods
- **`useFormValue<T>(name)`**: Reactively read one field's value from any component inside `<Form>`
- **`useFormValues<T>()`**: Reactively read all form values
- **`useFieldError(name)`**: One field's error and message, subscribed to that field alone (works outside `<Form>` and for dotted keys)
- **`useWatch()`**: react-hook-form's primitive, re-exported so you subscribe through the same instance `<Form>` uses
- **`useFormConfig()`**: Access form configuration (label display, etc.)
- **`useFormTheme()`**: Access current theme configuration

### Types

- **`FormField`**: Union type of all possible field definitions
- **`FormFieldType`**: Enum of available field types
- **`FormProps<T>`**: Props interface for the Form component
- **`FormTheme`**: Theme configuration interface

## 🤝 TypeScript Support

The library is built with TypeScript-first design:

```tsx
interface UserFormData {
  name: string
  email: string
  age: number
  preferences: string[]
}

function TypedForm() {
  return (
    <Form<UserFormData>
      id="typed-form"
      fields={[
        FormFieldClass.text('name', { label: 'Name' }),
        FormFieldClass.email('email', { label: 'Email' }),
        FormFieldClass.number('age', { label: 'Age' }),
        FormFieldClass.multiSelect('preferences', { 
          label: 'Preferences',
          options: [
            { value: 'music', label: 'Music' },
            { value: 'sports', label: 'Sports' }
          ]
        })
      ]}
      submit={(values: UserFormData) => {
        // values is fully typed!
        console.log(values.name, values.email, values.age, values.preferences)
      }}
    />
  )
}
```

## 🎯 Best Practices

1. **Use declarative approach** when possible - it's more maintainable
2. **Combine with imperative** for dynamic scenarios
3. **Define field arrays outside render** to avoid unnecessary re-renders
4. **Use TypeScript generics** for type safety
5. **Leverage validation** for better user experience
6. **Consider read-only modes** for view/edit patterns

## 📄 License

MIT License - see LICENSE file for details.

## 📝 Changelog

See the repository [CHANGELOG.md](../CHANGELOG.md) for the full history.

### v0.10.1 (Latest)
- 🐛 **Email fields check the address format by default.** `foo` or `a@` no longer pass. A field's own `validate` or `schema` replaces the check.

### v0.10.0
- ✨ **Zod 4 support.** The `zod` peer range is `^3.0.0 || ^4.0.0`; install Zod 4.6.6 or later.
- ✨ **`schema` accepts any Standard Schema validator** (Zod, Valibot, ArkType, …). `@hookform/resolvers` is no longer needed.
- ⚠️ **Breaking: `FormThemeSchema` is no longer a Zod object.** Only `.parse()` and `.safeParse()` remain; use `FormTheme` and `resolveFormTheme()`.
- `dayjs` is now a required peer. See [Upgrading from 0.9](#-upgrading-from-09).

### v0.8.0
- ⚠️ **Breaking: Apollo is no longer bundled.** Search selects use a pluggable adapter; wrap your app in `<ApolloSearchProvider>` from `@nestledjs/forms/apollo` (or provide your own via `<SearchQueryProvider>` from `@nestledjs/forms-core`). Bundle dropped ~414 KB → ~114 KB.
- ⚠️ **Breaking: phone field moved to the `@nestledjs/forms/phone` subpath.**
- ⚠️ **Breaking: required-only fields now enforce validation**, and native/`noValidate` error display now routes through the theme.
- ✨ **Localization** via the `strings` prop on `Form`/`NativeForm` (`FormStrings` in `@nestledjs/forms-core`).
- ✨ **`FormFieldClass.multiSelect(...)`** factory.
- ✨ **`loadOptions` async search selects** (REST/tRPC/fetch — no GraphQL required).
- 🐛 Markdown XSS hardening, timezone fixes, a11y fixes, double-initial-fetch fix.

### v0.4.17
- ✨ **Enhanced Search Select Clear Functionality**
  - Added clear button (X icon) for single select fields
  - Implemented manual text deletion to clear selections
  - Added backspace-to-clear on empty input
  - Fixed Apollo search to properly refetch when cleared
- 🐛 **Bug Fixes**
  - Apollo search selects now refresh data correctly when search is cleared
  - Form state properly updates when selections are cleared
- 🎨 **Theme Improvements**
  - Added `inputWithClear`, `clearButton`, and `clearIcon` theme properties
  - Improved type safety with proper null handling

### v0.4.16
- Initial clear functionality implementation

### v0.4.15
- Bug fixes and performance improvements
