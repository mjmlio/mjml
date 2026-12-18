import Type from './type'

export const MAX_FILL_SPACE_UNIT_LENGTH = 36
export const matcher = /^fill-space-unit$/

export function isValidFillSpaceUnit(value) {
  return (
    typeof value === 'string' &&
    value.length <= MAX_FILL_SPACE_UNIT_LENGTH &&
    /^(?:\s|&(?:#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)*$/.test(value)
  )
}

export default () => class FillSpaceUnit extends Type {
  static errorMessage =
    `must contain only whitespace and semicolon-terminated HTML character references, up to ${MAX_FILL_SPACE_UNIT_LENGTH} characters`

  isValid() {
    return isValidFillSpaceUnit(this.value)
  }
}
