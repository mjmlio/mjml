/* eslint-disable max-classes-per-file */
import { BodyComponent } from 'mjml-core'
import {
  emitDarkModeHeadStyle,
  registerDarkModeRuleGroup,
} from 'mjml-core/lib/helpers/colorSchemeDarkMode'
import {
  emitResponsiveHeadStyle,
  buildResponsiveDeclarations,
  registerResponsiveRuleGroup,
} from 'mjml-core/lib/helpers/responsiveMode'
import genRandomHexString from 'mjml-core/lib/helpers/genRandomHexString'
import { msoConditionalTag } from 'mjml-core/lib/helpers/conditionalTag'

const slotTags = ['mj-section-header', 'mj-section-footer']

function getPaddingLeft(component) {
  const explicitPadding = component.getAttribute('padding-left')
  if (explicitPadding) return explicitPadding

  const padding = component.getAttribute('padding')
  if (!padding) return '0px'

  const values = padding.trim().split(/\s+/)
  const leftIndex = [0, 1, 1, 3][values.length - 1] || 0
  return values[leftIndex]
}

class MjSectionSlot extends BodyComponent {
  static allowedAttributes = {
    'background-color': 'color',
    'background-color--dark': 'color',
    border: 'string',
    'border-color--dark': 'color',
    'border-bottom': 'string',
    'border-bottom-color--dark': 'color',
    'border-left': 'string',
    'border-left-color--dark': 'color',
    'border-radius': 'string',
    'border-right': 'string',
    'border-right-color--dark': 'color',
    'border-top': 'string',
    'border-top-color--dark': 'color',
    direction: 'enum(ltr,rtl)',
    gap: 'unit(px)',
    'gap--responsive': 'unit(px)',
    padding: 'unit(px,%){1,4}',
    'padding--responsive': 'unit(px,%){1,4}',
    'padding-bottom': 'unit(px,%)',
    'padding-bottom--responsive': 'unit(px,%)',
    'padding-left': 'unit(px,%)',
    'padding-left--responsive': 'unit(px,%)',
    'padding-right': 'unit(px,%)',
    'padding-right--responsive': 'unit(px,%)',
    'padding-top': 'unit(px,%)',
    'padding-top--responsive': 'unit(px,%)',
  }

  darkClasses = null

  responsiveClasses = null

  get isHeader() {
    return this.constructor.componentName === slotTags[0]
  }

  getDarkClasses() {
    if (this.darkClasses !== null) return this.darkClasses

    const declarations = []
    const darkBackgroundColor = this.getAttribute('background-color--dark')
    const darkBorderColor = this.getAttribute('border-color--dark')

    if (darkBackgroundColor) {
      declarations.push({
        cssProperty: 'background-color',
        cssValue: darkBackgroundColor,
      })
    }

    if (darkBorderColor) {
      declarations.push({
        cssProperty: 'border-color',
        cssValue: darkBorderColor,
      })
    }

    ;[
      ['border-top-color', 'border-top-color--dark'],
      ['border-right-color', 'border-right-color--dark'],
      ['border-bottom-color', 'border-bottom-color--dark'],
      ['border-left-color', 'border-left-color--dark'],
    ].forEach(([cssProperty, attribute]) => {
      const cssValue = this.getAttribute(attribute)

      if (!cssValue || (darkBorderColor && cssValue === darkBorderColor)) {
        return
      }

      declarations.push({ cssProperty, cssValue })
    })

    this.darkClasses = {
      table: declarations.length
        ? registerDarkModeRuleGroup(this.context?.globalData, {
            cssDeclarations: declarations,
          })
        : null,
    }

    return this.darkClasses
  }

  getResponsiveClasses() {
    if (this.responsiveClasses !== null) return this.responsiveClasses

    const globalData = this.context?.globalData
    const gapProperty = this.isHeader ? 'margin-bottom' : 'margin-top'
    const outlookGapProperty = this.isHeader ? 'padding-bottom' : 'padding-top'

    this.responsiveClasses = {
      padding: registerResponsiveRuleGroup(globalData, {
        cssDeclarations: buildResponsiveDeclarations([
          ['padding', this.attributes['padding--responsive']],
          ['padding-top', this.attributes['padding-top--responsive']],
          ['padding-right', this.attributes['padding-right--responsive']],
          ['padding-bottom', this.attributes['padding-bottom--responsive']],
          ['padding-left', this.attributes['padding-left--responsive']],
        ]),
      }),
      table: registerResponsiveRuleGroup(globalData, {
        cssDeclarations: buildResponsiveDeclarations([
          [gapProperty, this.attributes['gap--responsive']],
        ]),
      }),
      outlook: registerResponsiveRuleGroup(globalData, {
        cssDeclarations: buildResponsiveDeclarations([
          [outlookGapProperty, this.attributes['gap--responsive']],
        ]),
      }),
    }

    return this.responsiveClasses
  }

  componentHeadStyle = () => {
    if (this.getDarkClasses().table) {
      emitDarkModeHeadStyle(this.context?.globalData)
    }

    if (Object.values(this.getResponsiveClasses()).some(Boolean)) {
      emitResponsiveHeadStyle(this.context?.globalData)
    }

    return ''
  }

  getChildContext() {
    const { box } = this.getBoxWidths()

    return {
      ...this.context,
      containerWidth: `${box}px`,
      contentDirection: this.getAttribute('direction'),
      direction: this.resolvedDirection,
    }
  }

  getStyles() {
    const hasBorderRadius =
      this.getAttribute('border-radius') !== '' &&
      typeof this.getAttribute('border-radius') !== 'undefined'
    const gap = this.getAttribute('gap')

    return {
      table: {
        'background-color': this.getAttribute('background-color'),
        border: this.getAttribute('border'),
        'border-bottom': this.getAttribute('border-bottom'),
        'border-left': this.getAttribute('border-left'),
        'border-radius': this.getAttribute('border-radius'),
        'border-right': this.getAttribute('border-right'),
        'border-top': this.getAttribute('border-top'),
        ...(hasBorderRadius && { 'border-collapse': 'separate' }),
        ...(this.isHeader ? { 'margin-bottom': gap } : { 'margin-top': gap }),
        'text-align': this.isRtl ? 'right' : 'left',
        direction: this.resolvedDirection || 'ltr',
        width: '100%',
      },
      td: {
        padding: this.getAttribute('padding'),
        'padding-bottom': this.getAttribute('padding-bottom'),
        'padding-left': this.getAttribute('padding-left'),
        'padding-right': this.getAttribute('padding-right'),
        'padding-top': this.getAttribute('padding-top'),
        ...(this.context.hasSectionBackgroundUrl === true &&
          (this.getAttribute('padding') || this.getAttribute('padding-left')) && {
            'mso-para-margin-left': getPaddingLeft(this),
          }),
      },
    }
  }

  renderChildrenRows() {
    return this.renderChildren(this.props.children, {
      renderer: (component) => {
        if (component.constructor.isRawElement()) {
          return component.render()
        }

        const isLeftAlignedButton =
          component.constructor.componentName === 'mj-button' &&
          component.getAttribute('align') === 'left'
        const hasSectionBackground =
          this.context.hasSectionBackgroundUrl === true
        let trClass = ''

        if (isLeftAlignedButton && hasSectionBackground) {
          const buttonClassName = `vml-button-${genRandomHexString(6)}`

          if (typeof this.context.addVmlButtonStyle === 'function') {
            this.context.addVmlButtonStyle(
              buttonClassName,
              getPaddingLeft(component),
            )
          }

          trClass = ` class="${buttonClassName}"`
        }

        return `<tr${trClass}>
          <td
            ${component.htmlAttributes({
              align: component.getAttribute('align'),
              class: component.getAttribute('css-class'),
              dir: component.getWrapperDirection(),
              style: {
                background: component.getAttribute(
                  'container-background-color',
                ),
                'border-radius': component.getAttribute(
                  'container-border-radius',
                ),
                direction: component.getWrapperDirection(),
                'font-size': '0px',
                padding: component.getAttribute('padding'),
                'padding-top': component.getAttribute('padding-top'),
                'padding-right': component.getAttribute('padding-right'),
                'padding-bottom': component.getAttribute('padding-bottom'),
                'padding-left': component.getAttribute('padding-left'),
                'word-break': 'break-word',
              },
            })}
          >
            ${component.render()}
          </td>
        </tr>`
      },
    })
  }

  render() {
    const parentWidth = this.context.containerWidth
    const darkTableClass = this.getDarkClasses().table
    const responsiveClasses = this.getResponsiveClasses()
    const gap = this.getAttribute('gap')
    const outlookGapStyle = this.isHeader
      ? { 'padding-bottom': gap }
      : { 'padding-top': gap }

    return `
      ${msoConditionalTag(`
        <table role="none" border="0" cellpadding="0" cellspacing="0" align="left">
          <tr>
            <td
              ${this.htmlAttributes({
                class: responsiveClasses.outlook || undefined,
                style: {
                  'vertical-align': 'top',
                  width: parentWidth,
                  ...outlookGapStyle,
                },
              })}
            >
      `)}
      <table
        ${this.htmlAttributes({
          border: '0',
          cellpadding: '0',
          cellspacing: '0',
          class:
            [
              this.getAttribute('css-class'),
              darkTableClass,
              responsiveClasses.table,
            ]
              .filter(Boolean)
              .join(' ') || undefined,
          dir: this.getOutlookDir(),
          style: 'table',
          role: 'none',
        })}
      >
        <tr>
          <td
            ${this.htmlAttributes({
              class: responsiveClasses.padding || undefined,
              style: 'td',
            })}
          >
            <table
              ${this.htmlAttributes({
                border: '0',
                cellpadding: '0',
                cellspacing: '0',
                dir: this.getOutlookDir(),
                width: '100%',
                role: 'none',
              })}
            >
              ${this.renderChildrenRows()}
            </table>
          </td>
        </tr>
      </table>
      ${msoConditionalTag(`
            </td>
          </tr>
        </table>
      `)}
    `
  }
}

export class SectionHeader extends MjSectionSlot {
  static componentName = slotTags[0]
}

export class SectionFooter extends MjSectionSlot {
  static componentName = slotTags[1]
}
