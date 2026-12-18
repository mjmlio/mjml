export default function escapeCssString(value) {
  const characters = [...String(value)]
  const escaped = characters
    .map((character, index) => {
      if (character === '<' && characters[index + 1] === '/') {
        return '<\\'
      }

      const codePoint = character.codePointAt(0)
      if (codePoint <= 0x1f || codePoint === 0x7f) {
        return `\\${codePoint.toString(16)} `
      }

      return JSON.stringify(character).slice(1, -1)
    })
    .join('')

  return `"${escaped}"`
}
