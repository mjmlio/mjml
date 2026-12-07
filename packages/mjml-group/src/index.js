import { BodyComponent } from 'mjml-core'

import widthParser from 'mjml-core/lib/helpers/widthParser'
import gutterSlotWidths from 'mjml-core/lib/helpers/gutterSlotWidths'
import {
  roundGutterPercentage,
  floorGutterPercentage,
} from 'mjml-core/lib/helpers/gutterPercentages'

export default class MjGroup extends BodyComponent {
  static componentName = 'mj-group'

  static allowedAttributes = {
    'background-color': 'color',
    direction: 'enum(ltr,rtl)',
    'vertical-align': 'enum(top,bottom,middle)',
    width: 'unit(px,%)',
  }

  static defaultAttributes = {
    direction: 'ltr',
  }

  getChildContext() {
    const { containerWidth: parentWidth } = this.context
    const { nonRawSiblings, children } = this.props
    const paddingSize =
      this.getShorthandAttrValue('padding', 'left') +
      this.getShorthandAttrValue('padding', 'right')

    let containerWidth =
      this.getAttribute('width') ||
      `${parseFloat(parentWidth) / nonRawSiblings}px`

    const { unit, parsedWidth } = widthParser(containerWidth, {
      parseFloatToInt: false,
    })

    if (unit === '%') {
      containerWidth = `${
        (parseFloat(parentWidth) * parsedWidth) / 100 - paddingSize
      }px`
    } else {
      containerWidth = `${parsedWidth - paddingSize}px`
    }
    const groupOuterWidth = containerWidth
    const { left, right } = this.getGutterPadding('%')
    containerWidth = `${Math.max(0, parseFloat(containerWidth) -
      ((left + right) * parseFloat(parentWidth)) / 100)}px`
    const outlookPadding = this.getGutterPadding('px')
    const groupOutlookInnerWidth = Math.max(
      0,
      parseFloat(this.getOutlookWidth()) - paddingSize -
        outlookPadding.left - outlookPadding.right,
    )

    return {
      ...this.context,
      containerWidth,
      groupOuterWidth,
      groupOutlookInnerWidth,
      nonRawSiblings: children.length,
      isInGroup: true,
      gutterChildren: children,
      direction: this.getAttribute('direction'),
    }
  }

  getStyles() {
    return {
      div: {
        'font-size': '0',
        'line-height': '0',
        'text-align': 'left',
        display: 'inline-block',
        width: '100%',
        direction: this.getAttribute('direction'),
        'vertical-align': this.getAttribute('vertical-align'),
        'background-color': this.getAttribute('background-color'),
        ...(this.hasColumnGutter() && { padding: '0%' }),
      },
      tdOutlook: {
        'vertical-align': this.getAttribute('vertical-align'),
        width: this.getOutlookWidth(),
        ...(this.hasColumnGutter() && { padding: this.getGutterPaddingString('px') }),
      },
    }
  }

  getParsedWidth(toString) {
    const { nonRawSiblings } = this.props

    const width = this.getAttribute('width') || `${100 / nonRawSiblings}%`

    const { unit, parsedWidth } = widthParser(width, {
      parseFloatToInt: false,
    })

    if (toString) {
      return `${parsedWidth}${unit}`
    }

    return {
      unit,
      parsedWidth,
    }
  }

  getWidthAsPixel() {
    const { containerWidth } = this.context

    const { unit, parsedWidth } = widthParser(this.getParsedWidth(true), {
      parseFloatToInt: false,
    })

    if (unit === '%') {
      return `${(parseFloat(containerWidth) * parsedWidth) / 100}px`
    }
    return `${parsedWidth}px`
  }

  getOutlookWidth() {
    const { gutterChildren, containerWidth } = this.context
    if (!this.hasColumnGutter() || !gutterChildren ||
      gutterChildren.some((child) => !['mj-column', 'mj-group'].includes(child.tagName))) {
      return this.getWidthAsPixel()
    }

    return `${gutterSlotWidths(
      gutterChildren,
      parseFloat(containerWidth),
      this.props.nonRawSiblings,
    )[this.props.index]}px`
  }

  getColumnClass() {
    const { addMediaQuery } = this.context

    let className = ''

    const { parsedWidth: width, unit } = this.getParsedWidth()
    const { left, right } = this.getGutterPadding(unit)
    const reducedWidth = this.hasColumnGutter()
      ? Math.max(0, Number((width - left - right).toFixed(6)))
      : width
    const parsedWidth = this.hasColumnGutter() && unit === '%'
      ? floorGutterPercentage(reducedWidth)
      : reducedWidth

    switch (unit) {
      case '%':
        className = this.hasColumnGutter()
          ? `mj-group-per-${parsedWidth.toString().replace('.', '-')}`
          : `mj-column-per-${parseInt(parsedWidth, 10)}`
        break

      case 'px':
      default:
        className = this.hasColumnGutter()
          ? `mj-group-px-${parsedWidth.toString().replace('.', '-')}`
          : `mj-column-px-${parseInt(parsedWidth, 10)}`
        break
    }

    // Add className to media queries
    addMediaQuery(className, {
      parsedWidth,
      unit,
    })
    if (this.hasColumnGutter()) {
      addMediaQuery(this.getGutterClassName(), {
        padding: this.getGutterPaddingString(unit),
      })
    }

    return className
  }

  hasColumnGutter() {
    const { gutter } = this.context
    return gutter != null && gutter !== ''
  }

  getGutterPadding(unit) {
    if (!this.hasColumnGutter()) return { left: 0, right: 0 }
    const { first, last } = this.props
    const { containerWidth, direction, gutter } = this.context
    const { parsedWidth, unit: sourceUnit } = widthParser(gutter, { parseFloatToInt: false })
    let value = parsedWidth
    if (unit !== sourceUnit) {
      value = unit === '%'
        ? (parsedWidth / parseFloat(containerWidth)) * 100
        : (parsedWidth * parseFloat(containerWidth)) / 100
    }
    const leading = unit === 'px' ? Math.ceil(Math.round(value) / 2) : roundGutterPercentage(value / 2)
    const trailing = unit === 'px' ? Math.floor(Math.round(value) / 2) : roundGutterPercentage(value / 2)
    return direction === 'rtl'
      ? { left: last ? 0 : leading, right: first ? 0 : trailing }
      : { left: first ? 0 : trailing, right: last ? 0 : leading }
  }

  getGutterPaddingString(unit) {
    const { left, right } = this.getGutterPadding(unit)
    return `0${unit} ${Number(right.toFixed(6))}${unit} 0${unit} ${Number(left.toFixed(6))}${unit}`
  }

  getGutterClassName() {
    const { index, sibling } = this.props
    const { unit } = this.getParsedWidth()
    const { left, right } = this.getGutterPadding(unit)
    const paddingToken = `${Number(left.toFixed(6))}-${Number(right.toFixed(6))}`.replace(/\./g, '-')
    const direction = this.context.direction === 'rtl' ? '-rtl' : ''
    return `mj-group-gutter-${sibling}-${index + 1}-${unit === '%' ? 'per' : unit}-${paddingToken}${direction}`
  }

  render() {
    const { children, nonRawSiblings } = this.props

    const { containerWidth: groupWidth } = this.getChildContext()

    const { containerWidth } = this.context

    const getElementWidth = (component) => {
      let width = component.getAttribute('width')
      if (component.getWidthAsPixel) width = component.getWidthAsPixel()
      if (component.getOutlookWidth) width = component.getOutlookWidth()
      if (!width) {
        return `${
          parseInt(containerWidth, 10) / parseInt(nonRawSiblings, 10)
        }px`
      }

      const { unit, parsedWidth } = widthParser(width, {
        parseFloatToInt: false,
      })

      if (unit === '%') {
        return `${(100 * parsedWidth) / groupWidth}px`
      }
      return `${parsedWidth}${unit}`
    }

    let classesName = `${this.getColumnClass()} mj-outlook-group-fix`
    if (this.hasColumnGutter()) classesName += ` ${this.getGutterClassName()}`

    if (this.getAttribute('css-class')) {
      classesName += ` ${this.getAttribute('css-class')}`
    }

    return `
      <div
        ${this.htmlAttributes({
          class: classesName,
          style: 'div',
        })}
      >
        <!--[if mso | IE]>
        <table
          ${this.htmlAttributes({
            bgcolor:
              this.getAttribute('background-color') === 'none'
                ? undefined
                : this.getAttribute('background-color'),
            border: '0',
            cellpadding: '0',
            cellspacing: '0',
            role: 'presentation',
          })}
        >
          <tr>
        <![endif]-->
          ${this.renderChildren(children, {
            attributes: { mobileWidth: 'mobileWidth' },
            renderer: (component) =>
              component.constructor.isRawElement()
                ? component.render()
                : `
              <!--[if mso | IE]>
              <td
                ${component.htmlAttributes({
                  style: {
                    align: component.getAttribute('align'),
                    'vertical-align': component.getAttribute('vertical-align'),
                    width: getElementWidth(component),
                    ...(component.getOutlookGutterStyles
                      ? component.getOutlookGutterStyles()
                      : {}),
                  },
                })}
              >
              <![endif]-->
                ${component.render()}
              <!--[if mso | IE]>
              </td>
              <![endif]-->
          `,
          })}
        <!--[if mso | IE]>
          </tr>
          </table>
        <![endif]-->
      </div>
    `
  }
}
