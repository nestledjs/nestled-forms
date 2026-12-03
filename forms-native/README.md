# @nestledjs/forms-native

React Native and Expo form library built on
[`@nestledjs/forms-core`](https://www.npmjs.com/package/@nestledjs/forms-core):
declarative, validated, themeable forms with the same field definitions as the
web package, [`@nestledjs/forms`](https://www.npmjs.com/package/@nestledjs/forms).
It re-exports everything from `@nestledjs/forms-core`, and adds `NativeForm`,
`RenderFormField`, the native fields and the native theme.

## Installation

`@nestledjs/forms-native` installs `@nestledjs/forms-core` for you. Its peer
dependencies are installed by your app:

```bash
npm install @nestledjs/forms-native react react-native react-hook-form zod@^4.6.6 dayjs
# or
pnpm add @nestledjs/forms-native react react-native react-hook-form zod@^4.6.6 dayjs
# or, in an Expo app (picks native module versions that match your SDK)
npx expo install @nestledjs/forms-native react-hook-form zod dayjs
```

With `expo install`, check that the resolved `zod` is 4.6.6 or later.

| Peer | Range | Required |
| --- | --- | --- |
| `react` | `>=18.0.0` | yes |
| `react-native` | `>=0.72.0` | yes |
| `react-hook-form` | `^7.0.0` | yes |
| `zod` | `^3.0.0 \|\| ^4.0.0` | yes |
| `dayjs` | `^1.11.0` | yes (date formatting in `@nestledjs/forms-core`) |
| `@react-native-community/datetimepicker` | `>=8.0.0` | for the date, time and date-time fields |
| `expo-checkbox` | `>=3.0.0` | optional; checkbox fields fall back to a built-in control without it |
| `react-native-element-dropdown` | `>=2.0.0` | for the select and search-select fields |
| `@ronradtke/react-native-markdown-display` | `>=8.0.0` | for the markdown field |
| `@apollo/client` | `^3.0.0 \|\| ^4.0.0` | only for `@nestledjs/forms-native/apollo` |

Install the optional peers for the fields you use, for example:

```bash
npx expo install @react-native-community/datetimepicker expo-checkbox react-native-element-dropdown
```

**Which Zod.** Both majors are accepted, but install **Zod 4.6.6 or later**.
Zod 3 still works, but it is no longer tested in CI and is discouraged: every Zod release below 4.6.6, all of Zod 3 included, is affected by advisory
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and
no Zod 3 release is patched. `zod` is required even if you validate with
another [Standard Schema](https://standardschema.dev) library, because the
types refer to it. `@hookform/resolvers` is not needed.

## Quick start

```tsx
import { z } from 'zod'
import { NativeForm, FormFieldClass } from '@nestledjs/forms-native'

<NativeForm
  id="signup"
  fields={[
    FormFieldClass.email('email', { label: 'Email', required: true, schema: z.email() }),
    FormFieldClass.password('password', { label: 'Password', required: true, schema: z.string().min(12) }),
  ]}
  submit={(values) => createAccount(values)}
/>
```

Field options, validation rules and form-level schemas work as described in the
[`@nestledjs/forms` README](https://github.com/nestledjs/nestled-forms/blob/develop/forms/README.md).

## Upgrading from 0.9

- The `zod` peer range is now `^3.0.0 || ^4.0.0`; move to Zod 4.6.6 or later.
  Zod 3 still works but is no longer tested in CI.
  If you key `errorMessages` on Zod issue codes, Zod 4 renamed
  `invalid_string` to `invalid_format` and `invalid_enum_value` to
  `invalid_value`.
- `@hookform/resolvers` is no longer a peer.
- `dayjs` is now a required peer (it was imported unconditionally but marked
  optional).
- **Breaking:** `FormThemeSchema` (re-exported from `@nestledjs/forms-core`) is
  no longer a Zod object. Only `.parse()` and `.safeParse()` remain.

Every change is in the [CHANGELOG](https://github.com/nestledjs/nestled-forms/blob/develop/CHANGELOG.md).

## License

MIT
