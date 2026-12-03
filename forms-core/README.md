# @nestledjs/forms-core

Platform-agnostic core for the `@nestledjs/forms` packages: field types and
options, validation, contexts, theme helpers and utilities. It has no UI of its
own.

You normally don't install it directly. [`@nestledjs/forms`](https://www.npmjs.com/package/@nestledjs/forms)
(web) and [`@nestledjs/forms-native`](https://www.npmjs.com/package/@nestledjs/forms-native)
(React Native) depend on it and install it for you, pinned to the same
version. Install it yourself only when you build on the core alone, for
example a renderer of your own.

## Installation

```bash
npm install @nestledjs/forms-core react react-hook-form zod@^4.6.6 dayjs
# or
pnpm add @nestledjs/forms-core react react-hook-form zod@^4.6.6 dayjs
```

| Peer | Range | Required |
| --- | --- | --- |
| `react` | `>=18.0.0` | yes |
| `react-hook-form` | `^7.0.0` | yes |
| `zod` | `^3.0.0 \|\| ^4.0.0` | yes |
| `dayjs` | `^1.11.0` | yes (date formatting) |
| `@apollo/client` | `^3.0.0 \|\| ^4.0.0` | only for `@nestledjs/forms-core/apollo` |

Both Zod majors are accepted, but install **Zod 4.6.6 or later**. Zod 3 still works, but it is no longer tested in CI and is discouraged: every Zod release below 4.6.6, all of Zod 3 included, is affected by advisory
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and
no Zod 3 release is patched. `zod` is required even if you validate with
another [Standard Schema](https://standardschema.dev) library, because the
types refer to it. `@hookform/resolvers` is not needed.

## Upgrading from 0.9

- The `zod` peer range is now `^3.0.0 || ^4.0.0`; move to Zod 4.6.6 or later.
  Zod 3 still works but is no longer tested in CI.
- `@hookform/resolvers` is no longer a peer.
- `dayjs` is now a required peer (it was imported unconditionally but marked
  optional).
- **Breaking:** `FormThemeSchema` is no longer a Zod object. Only `.parse()`
  and `.safeParse()` remain; use the `FormTheme` type and
  `resolveFormTheme(partial)` instead of `.extend()`, `.shape` or `.partial()`.

The full guide is in the [`@nestledjs/forms` README](https://github.com/nestledjs/nestled-forms/blob/develop/forms/README.md),
and every change is in the [CHANGELOG](https://github.com/nestledjs/nestled-forms/blob/develop/CHANGELOG.md).

## License

MIT
