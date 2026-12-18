import Type from './type'

// `integer`, `integer(px)`, or `integer(max)` (optionally bounded integer)
export const matcher = /^integer(\(px\)|\(\d+\))?$/

export default (params) => {
  const allowPx = params === 'integer(px)'
  const maxValue = params.match(/^integer\((\d+)\)$/)?.[1]
  const max = maxValue === undefined ? null : Number(maxValue)
  let errorDetails = ''
  if (allowPx) {
    errorDetails = ' or px values (e.g. 6 or 6px)'
  } else if (max !== null) {
    errorDetails = ` from 0 to ${max}`
  }

  return class NInteger extends Type {
    static errorMessage = `has invalid value: $value for type Integer, only accepts integers${errorDetails}`

    constructor(value) {
      super(value)

      this.matchers = [allowPx ? /^\d+(px)?$/ : /^\d+$/]
    }

    isValid() {
      return super.isValid() && (max === null || Number(this.value) <= max)
    }

    // normalize valid px values to a unitless integer (e.g. "6px" -> "6")
    getValue() {
      return allowPx && this.isValid()
        ? `${this.value}`.replace(/px$/, '')
        : this.value
    }
  }
}
