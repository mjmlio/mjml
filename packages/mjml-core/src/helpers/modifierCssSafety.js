export const DEFAULT_TEMPLATE_SYNTAX = [
  { prefix: '{{', suffix: '}}' },
  { prefix: '[[', suffix: ']]' },
]

function getTemplateAt(value, index, syntaxes, missingSuffixes) {
  let match = null
  for (const syntax of syntaxes) {
    const { prefix, suffix } = syntax
    if (
      typeof prefix === 'string' && prefix &&
      typeof suffix === 'string' && suffix &&
      (!match || prefix.length >= match.prefix.length) &&
      (!missingSuffixes.has(suffix) || index + prefix.length < missingSuffixes.get(suffix)) &&
      value.startsWith(prefix, index)
    ) {
      const end = value.indexOf(suffix, index + prefix.length)
      if (end !== -1) {
        if (
          !match || prefix.length > match.prefix.length ||
          suffix.length > match.suffix.length
        ) {
          match = {
            prefix,
            suffix,
            body: value.slice(index + prefix.length, end),
            end: end + suffix.length,
          }
        }
      } else {
        // A missing suffix cannot occur after this search position either.
        missingSuffixes.set(suffix, index + prefix.length)
      }
    }
  }
  return match
}

function hasUnsafeControl(value, allowCssWhitespace = false) {
  return [...value].some((character) => {
    const code = character.codePointAt(0)
    return code === 0x7f || (
      code < 0x20 &&
      !(allowCssWhitespace && [0x09, 0x0a, 0x0c, 0x0d].includes(code))
    )
  })
}

function hasBalancedDelimiters(value) {
  const stack = []
  const closing = { '}': '{', ']': '[', ')': '(' }
  for (const character of value) {
    if ('{[('.includes(character)) stack.push(character)
    if (closing[character] && stack.pop() !== closing[character]) return false
  }
  return stack.length === 0
}

function isSafeTemplate(template, quote) {
  const { prefix, suffix, body } = template
  const token = `${prefix}${body}${suffix}`
  if (quote) {
    return !token.includes(quote) &&
      !token.includes('\\') &&
      !hasUnsafeControl(token) &&
      !token.includes('</')
  }
  return !/[;{}'"\\]/.test(body) &&
    !/[;'"\\]/.test(prefix + suffix) &&
    !hasUnsafeControl(token, true) &&
    !token.includes('/*') &&
    hasBalancedDelimiters(token)
}

export function isSafeModifierUrl(value, syntaxes = DEFAULT_TEMPLATE_SYNTAX) {
  const input = String(value)
  const missingSuffixes = new Map()
  for (let index = 0; index < input.length; index += 1) {
    const template = getTemplateAt(input, index, syntaxes, missingSuffixes)
    if (template) {
      if (!isSafeTemplate(template, '"')) return false
      index = template.end - 1
    }
  }
  return true
}

export function isSafeModifierCssValue(
  value,
  syntaxes = DEFAULT_TEMPLATE_SYNTAX,
  allowQuotedStructures = false,
) {
  const input = String(value)
  if (/<\/style/i.test(input)) return false

  const brackets = []
  const closing = { ')': '(', ']': '[' }
  const missingSuffixes = new Map()
  let quote = null
  for (let index = 0; index < input.length; index += 1) {
    const template = getTemplateAt(input, index, syntaxes, missingSuffixes)
    if (template) {
      if (!isSafeTemplate(template, quote)) return false
      index = template.end - 1
    } else {
      const character = input[index]
      if (character === '\\') {
        if (index + 1 === input.length) return false
        index += 1
      } else if (quote) {
        if (character === quote) quote = null
        else if (/[\n\r\f]/.test(character)) return false
        else if (!allowQuotedStructures && /[;{}]/.test(character)) return false
      } else if (character === '"' || character === "'") {
        quote = character
      } else if (character === '/' && input[index + 1] === '*') {
        return false
      } else if (/[;{}]/.test(character)) {
        return false
      } else if (character === '(' || character === '[') {
        brackets.push(character)
      } else if (closing[character] && brackets.pop() !== closing[character]) {
        return false
      } else if (hasUnsafeControl(character, true)) {
        return false
      }
    }
  }
  return !quote && brackets.length === 0
}

export function isModifierUrlAttribute(name) {
  return /(?:^src|-src|-url|-icon)--dark$/.test(name)
}
