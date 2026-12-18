import { HeadComponent } from 'mjml-core'
import {
  isValidFillSpaceUnit,
  MAX_FILL_SPACE_UNIT_LENGTH,
} from 'mjml-core/lib/types/fillSpaceUnit'

export const MAX_FILL_SPACE = 200
export { MAX_FILL_SPACE_UNIT_LENGTH }

export default class MjPreview extends HeadComponent {
  static componentName = 'mj-preview'

  static endingTag = true

  static allowedAttributes = {
    'fill-space': `integer(${MAX_FILL_SPACE})`,
    'fill-space-unit': 'fill-space-unit',
  }

  static defaultAttributes = {
    'fill-space': '0',
    'fill-space-unit': '&#847;',
  }

  handler() {
    const { add } = this.context
    const content = this.getContent() || ''
    const repeat = Math.min(
      Math.max(parseInt(this.getAttribute('fill-space') || '0', 10) || 0, 0),
      MAX_FILL_SPACE,
    )
    const requestedUnit = this.getAttribute('fill-space-unit')
    const fillSpaceUnit = isValidFillSpaceUnit(requestedUnit)
      ? requestedUnit
      : this.constructor.defaultAttributes['fill-space-unit']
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
