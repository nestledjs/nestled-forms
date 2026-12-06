// Zod 4's `z.email()` pattern (zod/v4/core/regexes `email`, minus redundant
// escapes), copied rather than imported: zod is a peer accepting ^3 || ^4, and
// Zod 3 has no `z.email()`. Copying it keeps the built-in check identical to `z.email()` whichever major
// the app installed. Unlike a browser's type="email" check, it requires a dot
// and a TLD in the domain, so `a@b` is rejected.
const EMAIL_PATTERN =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/

// ASCII whitespace only (tab, LF, FF, CR, space), which is all an email input
// strips. String.prototype.trim() would also drop NBSP and other Unicode
// spaces that the input keeps and submits. Index loops rather than a regex,
// whose trailing-whitespace alternative backtracks quadratically.
const ASCII_WHITESPACE = new Set(['\t', '\n', '\f', '\r', ' '])

function stripAsciiWhitespace(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && ASCII_WHITESPACE.has(text[start])) start++
  while (end > start && ASCII_WHITESPACE.has(text[end - 1])) end--
  return text.slice(start, end)
}

export const DEFAULT_EMAIL_ERROR = 'Please enter a valid email address'

/**
 * The format check an email field applies when it has no `validate` or
 * `schema` of its own. An empty value passes: whether the field may be empty
 * is `required`'s job. Surrounding ASCII whitespace is ignored, as a
 * browser's type="email" input strips it.
 */
export function makeEmailValidator(message: string = DEFAULT_EMAIL_ERROR) {
  return (value: unknown): string | boolean => {
    if (value === null || value === undefined) return true
    const text = stripAsciiWhitespace(String(value))
    if (text === '') return true
    return EMAIL_PATTERN.test(text) || message
  }
}
