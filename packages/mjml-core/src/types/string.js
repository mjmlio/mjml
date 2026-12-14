import Type from './type'

export const matcher = /^string(?:\(\d+\))?$/

export default (params) => {
  const maxLengthValue = params.match(/^string\((\d+)\)$/)?.[1]
  const maxLength = maxLengthValue === undefined ? null : Number(maxLengthValue)

  return class NString extends Type {
    static errorMessage = maxLength === null
      ? undefined
      : `has invalid value: $value for type String, only accepts strings up to ${maxLength} characters`

    constructor(value) {
      super(value)

      this.matchers = [maxLength === null ? /.*/ : new RegExp(`^.{0,${maxLength}}$`, 's')]
    }
  }
}
