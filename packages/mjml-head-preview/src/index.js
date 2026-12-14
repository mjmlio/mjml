import { HeadComponent } from 'mjml-core'

export const MAX_FILL_SPACE = 200
export const MAX_FILL_SPACE_UNIT_LENGTH = 36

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
    const fillSpaceUnit = String(this.getAttribute('fill-space-unit')).slice(
      0,
      MAX_FILL_SPACE_UNIT_LENGTH,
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
