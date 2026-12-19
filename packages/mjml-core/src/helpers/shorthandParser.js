export default function shorthandParser(cssValue, direction) {
  const splittedCssValue = cssValue.trim().replace(/\s+/g, ' ').split(' ', 4)
  let directions = {}

  switch (splittedCssValue.length) {
    case 2:
      directions = { top: 0, bottom: 0, left: 1, right: 1 }
      break

    case 3:
      directions = { top: 0, left: 1, right: 1, bottom: 2 }
      break

    case 4:
      directions = { top: 0, right: 1, bottom: 2, left: 3 }
      break
    case 1:
    default:
      return parseInt(cssValue, 10)
  }

  return parseInt(splittedCssValue[directions[direction]] || 0, 10)
}

const lengthToken =
  /^(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|ex|ch|vw|vh|vmin|vmax|cm|mm|in|pt|pc|q)?$/i

// Returns the text of `value` that sits outside any parenthesised group, or
// null when the parentheses are unbalanced and the value cannot be parsed
// reliably.
function stripParenthesisedGroups(value) {
  let depth = 0
  let result = ''

  for (const char of value) {
    if (char === '(') {
      depth += 1
    } else if (char === ')') {
      depth -= 1

      if (depth < 0) {
        return null
      }
    } else if (depth === 0) {
      result += char
    }
  }

  return depth === 0 ? result : null
}

export function borderParser(border) {
  if (typeof border !== 'string') {
    return 0
  }

  const topLevel = stripParenthesisedGroups(border)

  if (topLevel === null) {
    return 0
  }

  const width = topLevel.split(/\s+/).find((token) => lengthToken.test(token))

  return width === undefined ? 0 : parseFloat(width)
}
