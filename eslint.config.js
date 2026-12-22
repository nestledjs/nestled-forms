// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
const storybook = require('eslint-plugin-storybook')
const nx = require('@nx/eslint-plugin')

module.exports = [
  {
    files: ['**/*.json'],
    // Override or add rules here
    rules: {},
    languageOptions: { parser: require('jsonc-eslint-parser') },
  },
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  ...storybook.configs['flat/recommended'],
  {
    ignores: ['**/dist', '**/vite.config.*.timestamp*', '**/vitest.config.*.timestamp*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allowCircularSelfDependency: true,
          allow: [
            String.raw`^.*/eslint(\.base)?\.config\.[cm]?js$`,
            // Build-time vite helpers shared by the package vite configs; never part of package source.
            String.raw`^.*/tools/vite/copy-package-files$`,
          ],
          depConstraints: [
            {
              sourceTag: '*',
              onlyDependOnLibsWithTags: ['*'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.spec.tsx', '**/*.test.ts', '**/*.test.tsx'],
    rules: {
      '@typescript-eslint/no-empty-function': ['off'],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  // Rules ESLint 10 added to eslint:recommended. Errors, by the owner's decision.
  {
    rules: {
      'no-useless-assignment': 'error',
      'preserve-caught-error': 'error',
    },
  },
]

// eslint-plugin-react (through `reactJsxRules`, and `nx.configs['flat/react']` before Nx 24.1) sets `react.version: 'detect'`, and its
// detection calls `context.getFilename()`, which ESLint 10 removed: every React lint crashes with
// "contextOrFilename.getFilename is not a function". Naming the installed version skips detection.
// Spread this after `nx.configs['flat/react']`. Remove it once eslint-plugin-react supports ESLint 10.
module.exports.reactVersionSettings = {
  settings: { react: { version: require('react/package.json').version } },
}

// eslint-plugin-react-hooks v7's recommended set (applied by `nx.configs['flat/react']`) adds the
// React Compiler rules. All of them are errors, by the owner's decision, including the two the
// preset ships as warnings (incompatible-library, unsupported-syntax). rules-of-hooks keeps its
// preset level and exhaustive-deps keeps each project's own setting. Spread this after
// `nx.configs['flat/react']`.
module.exports.reactHooksV7Rules = {
  files: ['**/*.ts', '**/*.cts', '**/*.mts', '**/*.tsx', '**/*.js', '**/*.cjs', '**/*.mjs', '**/*.jsx'],
  rules: {
    'react-hooks/static-components': 'error',
    'react-hooks/use-memo': 'error',
    'react-hooks/void-use-memo': 'error',
    'react-hooks/preserve-manual-memoization': 'error',
    'react-hooks/incompatible-library': 'error',
    'react-hooks/immutability': 'error',
    'react-hooks/globals': 'error',
    'react-hooks/refs': 'error',
    'react-hooks/set-state-in-effect': 'error',
    'react-hooks/error-boundaries': 'error',
    'react-hooks/purity': 'error',
    'react-hooks/set-state-in-render': 'error',
    'react-hooks/unsupported-syntax': 'error',
    'react-hooks/config': 'error',
    'react-hooks/gating': 'error',
  },
}

// The React and accessibility rules nx.configs['flat/react'] applied before Nx 24.1. From 24.1 the
// preset applies them only on ESLint 9 or older, since eslint-plugin-react and eslint-plugin-jsx-a11y
// have no ESLint 10 release; both still lint correctly here. The same rules and levels as Nx 24.0.
// Spread this after `nx.configs['flat/react']` and before `reactVersionSettings`.
module.exports.reactJsxRules = {
  files: ['**/*.ts', '**/*.cts', '**/*.mts', '**/*.tsx', '**/*.js', '**/*.cjs', '**/*.mjs', '**/*.jsx'],
  plugins: { 'jsx-a11y': require('eslint-plugin-jsx-a11y'), react: require('eslint-plugin-react') },
  rules: {
    'react/forbid-foreign-prop-types': ['warn', { allowInPropTypes: true }],
    'react/jsx-no-comment-textnodes': 'warn',
    'react/jsx-no-duplicate-props': 'warn',
    'react/jsx-no-target-blank': 'warn',
    'react/jsx-no-undef': 'error',
    'react/jsx-pascal-case': ['warn', { allowAllCaps: true, ignore: [] }],
    'react/jsx-uses-vars': 'warn',
    'react/no-danger-with-children': 'warn',
    'react/no-direct-mutation-state': 'warn',
    'react/no-is-mounted': 'warn',
    'react/no-typos': 'error',
    'react/jsx-uses-react': 'off',
    'react/react-in-jsx-scope': 'off',
    'react/require-render-return': 'error',
    'react/style-prop-object': 'warn',
    'react/jsx-no-useless-fragment': 'warn',
    'jsx-a11y/accessible-emoji': 'warn',
    'jsx-a11y/alt-text': 'warn',
    'jsx-a11y/anchor-has-content': 'warn',
    'jsx-a11y/anchor-is-valid': ['warn', { aspects: ['noHref', 'invalidHref'] }],
    'jsx-a11y/aria-activedescendant-has-tabindex': 'warn',
    'jsx-a11y/aria-props': 'warn',
    'jsx-a11y/aria-proptypes': 'warn',
    'jsx-a11y/aria-role': 'warn',
    'jsx-a11y/aria-unsupported-elements': 'warn',
    'jsx-a11y/heading-has-content': 'warn',
    'jsx-a11y/iframe-has-title': 'warn',
    'jsx-a11y/img-redundant-alt': 'warn',
    'jsx-a11y/no-access-key': 'warn',
    'jsx-a11y/no-distracting-elements': 'warn',
    'jsx-a11y/no-redundant-roles': 'warn',
    'jsx-a11y/role-has-required-aria-props': 'warn',
    'jsx-a11y/role-supports-aria-props': 'warn',
    'jsx-a11y/scope': 'warn',
  },
}
