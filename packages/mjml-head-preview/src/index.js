import { HeadComponent } from 'mjml-core'

export const MAX_FILL_SPACE = 200
export const MAX_FILL_SPACE_UNIT_LENGTH = 36

function truncateFillSpaceUnit(value) {
  const unit = String(value)
  let end = MAX_FILL_SPACE_UNIT_LENGTH

  if (unit.length > end) {
    const ampersand = unit.lastIndexOf('&', end - 1)
    if (
      ampersand !== -1 &&
      /^&(?:#(?:[xX][0-9a-fA-F]*|[0-9]*)|[a-zA-Z][a-zA-Z0-9]*);?$/.test(
        unit.slice(ampersand, end + 1),
      )
    ) {
      end = ampersand
    }
  }

  // Avoid splitting a UTF-16 surrogate pair at the cutoff.
  if (unit.codePointAt(end - 1) > 0xffff) {
    end -= 1
  }

  return unit.slice(0, end)
}

export default class MjPreview extends HeadComponent {
  static componentName = 'mj-preview'

  static endingTag = true

  static allowedAttributes = {
    'fill-space': `integer(${MAX_FILL_SPACE})`,
    'fill-space-unit': `string(${MAX_FILL_SPACE_UNIT_LENGTH})`,
  }

  static defaultAttributes = {
    'fill-space': '0',
    'fill-space-unit': '&#847; ',
  }

  handler() {
    const { add } = this.context
    const content = this.getContent() || ''
    const repeat = Math.min(
      Math.max(parseInt(this.getAttribute('fill-space') || '0', 10) || 0, 0),
      MAX_FILL_SPACE,
    )
    const fillSpaceUnit = truncateFillSpaceUnit(
      this.getAttribute('fill-space-unit'),
    )
    const unit = ` ${fillSpaceUnit}`
    const useDefaultFillSpaceUnit =
      fillSpaceUnit === this.constructor.defaultAttributes['fill-space-unit']
    const softHyphen = ' &shy;'

    const padded =
      repeat > 0
        ? `${content}${unit.repeat(repeat)}${useDefaultFillSpaceUnit ? softHyphen.repeat(repeat) : ''}`
        : content

    add('preview', padded)
  }
}
