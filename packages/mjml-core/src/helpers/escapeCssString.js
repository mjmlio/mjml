export default function escapeCssString(value) {
  const characters = [...String(value)]
  const escaped = characters
    .map((character, index) => {
      if (character === '<' && characters[index + 1] === '/') {
        return '<\\'
      }

      if (character === '\r' || character === '\n') {
        return '\\a '
      }

      if (character === '\t') {
        return '\\9 '
      }

      return JSON.stringify(character).slice(1, -1)
    })
    .join('')

  return `"${escaped}"`
}
