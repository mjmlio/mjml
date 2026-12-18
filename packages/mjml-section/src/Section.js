import { BodyComponent, suffixCssClasses } from 'mjml-core'
import { flow, identity, join, filter } from 'lodash/fp'
import { msoConditionalTag } from 'mjml-core/lib/helpers/conditionalTag'
import {
  emitDarkModeHeadStyle,
  registerDarkModeRule,
  registerDarkModeRuleGroup,
} from 'mjml-core/lib/helpers/colorSchemeDarkMode'
import { OUTLOOK_DARK_MODE_CLASS } from 'mjml-core/lib/helpers/outlookDarkMode'
import {
  emitResponsiveHeadStyle,
  buildResponsiveDeclarations,
  registerResponsiveRuleGroup,
} from 'mjml-core/lib/helpers/responsiveMode'
import escapeCssString from 'mjml-core/lib/helpers/escapeCssString'

const makeBackgroundString = flow(filter(identity), join(' '))
const headerTag = 'mj-section-header'
const footerTag = 'mj-section-footer'
const slotTags = [headerTag, footerTag]

function parseBackgroundPositionValue(position = 'top center') {
  const posSplit = String(position).split(' ')

  if (posSplit.length === 1) {
    const val = posSplit[0]

    if (['top', 'bottom'].includes(val)) {
      return {
        x: 'center',
        y: val,
      }
    }

    return {
      x: val,
      y: 'center',
    }
  }

  if (posSplit.length === 2) {
    const val1 = posSplit[0]
    const val2 = posSplit[1]

    if (
      ['top', 'bottom'].includes(val1) ||
      (val1 === 'center' && ['left', 'right'].includes(val2))
    ) {
      return {
        x: val2,
        y: val1,
      }
    }

    return {
      x: val1,
      y: val2,
    }
  }

  return { x: 'center', y: 'top' }
}

export default class MjSection extends BodyComponent {
  static componentName = 'mj-section'

  static allowedAttributes = {
    'aria-label': 'string',
    'aria-roledescription': 'string',
    'background-color': 'color',
    'background-color--dark': 'color',
    'background-position': 'string',
    'background-position--responsive': 'string',
    'background-position-x': 'string',
    'background-position-x--responsive': 'string',
    'background-position-y': 'string',
    'background-position-y--responsive': 'string',
    'background-repeat': 'enum(repeat,no-repeat)',
    'background-repeat--responsive': 'enum(repeat,no-repeat)',
    'background-size': 'string',
    'background-size--responsive': 'string',
    'background-url': 'string',
    'background-url--dark': 'string',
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
    'column-align': 'enum(left,center,right)',
    'column-align--responsive': 'enum(left,center,right)',
    'column-order': 'enum(ltr,rtl)',
    direction: 'enum(ltr,rtl)',
    'full-width': 'enum(full-width,false,)',
    gutter: 'unit(px,%)',
    'gutter--responsive': 'unit(px,%)',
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
    role: 'string',
    'text-align': 'enum(left,center,right)',
  }

  static defaultAttributes = {
    'background-position': 'top center',
    'background-size': 'auto',
    padding: '20px 0',
    'text-align': 'center',
  }

  darkClasses = null

  responsiveClasses = null

  registerDarkBackgroundImageClass() {
    const globalData = this.context && this.context.globalData

    if (!globalData) {
      return null
    }

    if (typeof globalData.outlookDarkModeImageCount !== 'number') {
      globalData.outlookDarkModeImageCount = 0
    }

    globalData.outlookDarkModeImageCount += 1

    return `${OUTLOOK_DARK_MODE_CLASS}-${globalData.outlookDarkModeImageCount}`
  }

  getDarkBackgroundImageCssValue() {
    const darkBackgroundUrl = this.getAttribute('background-url--dark')

    return darkBackgroundUrl
      ? `url(${escapeCssString(darkBackgroundUrl)})`
      : null
  }

  getDarkClasses() {
    if (this.darkClasses !== null) {
      return this.darkClasses
    }

    this.darkClasses = {}

    const globalData = this.context && this.context.globalData

    const darkBackgroundColor = this.attributes['background-color--dark']
    if (darkBackgroundColor) {
      this.darkClasses.background = registerDarkModeRule(globalData, {
        cssProperty: 'background-color',
        cssValue: darkBackgroundColor,
      })
    }

    const darkBackgroundImageCssValue = this.getDarkBackgroundImageCssValue()
    if (darkBackgroundImageCssValue) {
      this.darkClasses.backgroundImage = registerDarkModeRule(globalData, {
        cssProperty: 'background-image',
        cssValue: darkBackgroundImageCssValue,
      })
    }

    const darkBorderColor = this.attributes['border-color--dark']
    const borderDarkDeclarations = []

    if (darkBorderColor) {
      borderDarkDeclarations.push({
        cssProperty: 'border-color',
        cssValue: darkBorderColor,
      })
    }

    const sideOverrides = [
      ['border-top-color', this.attributes['border-top-color--dark']],
      ['border-bottom-color', this.attributes['border-bottom-color--dark']],
      ['border-left-color', this.attributes['border-left-color--dark']],
      ['border-right-color', this.attributes['border-right-color--dark']],
    ]

    sideOverrides.forEach(([cssProperty, cssValue]) => {
      if (!cssValue || (darkBorderColor && cssValue === darkBorderColor)) {
        return
      }

      borderDarkDeclarations.push({
        cssProperty,
        cssValue,
      })
    })

    this.darkClasses.border = registerDarkModeRuleGroup(globalData, {
      cssDeclarations: borderDarkDeclarations,
    })

    return this.darkClasses
  }

  getResponsiveClasses() {
    if (this.responsiveClasses !== null) return this.responsiveClasses

    this.responsiveClasses = {
      div: null,
      table: null,
      td: null,
    }

    const globalData = this.context && this.context.globalData
    const responsiveGap = this.context && this.context.gapResponsive
    const isFirstSection = this.props.index === 0

    this.responsiveClasses.div = !isFirstSection
      ? registerResponsiveRuleGroup(globalData, {
          cssDeclarations: buildResponsiveDeclarations([
            ['margin-top', responsiveGap],
          ]),
        })
      : null

    const bgPositionResponsive =
      this.attributes['background-position--responsive']
    const bgPositionXResponsive =
      this.attributes['background-position-x--responsive']
    const bgPositionYResponsive =
      this.attributes['background-position-y--responsive']
    const responsiveBackgroundPosition = (() => {
      if (
        !bgPositionResponsive &&
        !bgPositionXResponsive &&
        !bgPositionYResponsive
      ) {
        return null
      }

      const { x, y } = parseBackgroundPositionValue(
        bgPositionResponsive ||
          MjSection.defaultAttributes['background-position'],
      )

      return `${bgPositionXResponsive || x} ${bgPositionYResponsive || y}`
    })()

    this.responsiveClasses.table = registerResponsiveRuleGroup(globalData, {
      cssDeclarations: buildResponsiveDeclarations([
        ['background-position', responsiveBackgroundPosition],
        ['background-repeat', this.attributes['background-repeat--responsive']],
        ['background-size', this.attributes['background-size--responsive']],
      ]),
    })

    this.responsiveClasses.td = registerResponsiveRuleGroup(globalData, {
      cssDeclarations: buildResponsiveDeclarations([
        ['padding', this.attributes['padding--responsive']],
        ['padding-top', this.attributes['padding-top--responsive']],
        ['padding-right', this.attributes['padding-right--responsive']],
        ['padding-bottom', this.attributes['padding-bottom--responsive']],
        ['padding-left', this.attributes['padding-left--responsive']],
        ['text-align', this.attributes['column-align--responsive']],
      ]),
    })

    return this.responsiveClasses
  }

  componentHeadStyle = () => {
    const { background, backgroundImage, border } = this.getDarkClasses()

    if (background || backgroundImage || border) {
      emitDarkModeHeadStyle(this.context && this.context.globalData)
    }

    emitResponsiveHeadStyle(this.context && this.context.globalData)

    return ''
  }

  getColumnAlign() {
    return (
      this.getAttribute('column-align') ||
      this.getAttribute('text-align') ||
      'center'
    )
  }

  getColumnOrder() {
    return this.getAttribute('column-order') || this.getAttribute('direction')
  }

  getSectionSlotIndexes() {
    const { children } = this.props
    return {
      headerIndex: children.findIndex(({ tagName }) => tagName === headerTag),
      footerIndex: children.findIndex(({ tagName }) => tagName === footerTag),
    }
  }

  getSectionContentChildren() {
    const { children } = this.props
    const { headerIndex, footerIndex } = this.getSectionSlotIndexes()
    const start = headerIndex === -1 ? 0 : headerIndex + 1
    const end = footerIndex === -1 ? children.length : footerIndex

    return children.slice(start, end)
  }

  getChildContext() {
    const { box } = this.getBoxWidths()
    const globalData = this.context?.globalData
    const supportOutlookClassic = globalData?.supportOutlookClassic !== false
    const hasSectionBackgroundUrl =
      this.hasBackground() && supportOutlookClassic

    return {
      ...this.context,
      containerWidth: `${box}px`,
      gap: this.getAttribute('gap'),
      gapResponsive: this.getAttribute('gap--responsive'),
      gutter: this.getAttribute('gutter'),
      gutterResponsive: this.getAttribute('gutter--responsive'),
      gutterChildren: this.getSectionContentChildren(),
      // unset direction inherits <mjml direction>; gutters must mirror with it
      direction:
        this.getColumnOrder() ||
        (globalData?.direction === 'rtl' ? 'rtl' : undefined),
      hasSectionBackgroundUrl,
      addVmlButtonStyle: (buttonClassName, leftPadding) => {
        if (!hasSectionBackgroundUrl || !globalData || !buttonClassName) {
          return
        }

        const effectiveLeftPadding =
          typeof leftPadding === 'string' && leftPadding !== ''
            ? leftPadding
            : '0px'

        globalData.vmlButtonStyleClassesEmitted =
          globalData.vmlButtonStyleClassesEmitted || {}

        if (globalData.vmlButtonStyleClassesEmitted[buttonClassName]) {
          return
        }

        globalData.vmlButtonStyleRules = Array.isArray(
          globalData.vmlButtonStyleRules,
        )
          ? globalData.vmlButtonStyleRules
          : []

        globalData.headRaw = Array.isArray(globalData.headRaw)
          ? globalData.headRaw
          : []

        globalData.vmlButtonStyleRules.push(
          `.vml .${buttonClassName} td { mso-para-margin-left:${effectiveLeftPadding}; }`,
          `.vml .${buttonClassName} td td { mso-para-margin-left:0; }`,
        )

        const styleBlock = `<!--[if mso]>
  <style>
    ${globalData.vmlButtonStyleRules.join('\n    ')}
  </style>
<![endif]-->`

        if (typeof globalData.vmlButtonStyleHeadRawIndex === 'number') {
          globalData.headRaw[globalData.vmlButtonStyleHeadRawIndex] = styleBlock
        } else {
          globalData.headRaw.push(styleBlock)
          globalData.vmlButtonStyleHeadRawIndex = globalData.headRaw.length - 1
        }

        globalData.vmlButtonStyleClassesEmitted[buttonClassName] = true
      },
    }
  }

  getStyles() {
    const { containerWidth } = this.context

    const fullWidth = this.isFullWidth()

    const hasBorderRadius = this.hasBorderRadius()

    const hasBackground = this.hasBackground()

    const supportOutlookClassic =
      this.context?.globalData?.supportOutlookClassic !== false

    const isFirstSection = this.props.index === 0

    const background = this.getAttribute('background-url')
      ? {
          background: this.getBackground(),
          // background size, repeat and position has to be seperate since yahoo does not support shorthand background css property
          'background-position': this.getBackgroundString(),
          'background-repeat': this.getAttribute('background-repeat'),
          'background-size': this.getAttribute('background-size'),
        }
      : {
          background: this.getAttribute('background-color'),
        }

    return {
      tableFullwidth: {
        ...(fullWidth ? background : {}),
        width: '100%',
      },
      table: {
        ...(fullWidth ? {} : background),
        width: '100%',
        ...(hasBorderRadius && { 'border-collapse': 'separate' }),
      },
      td: {
        border: this.getAttribute('border'),
        'border-bottom': this.getAttribute('border-bottom'),
        'border-left': this.getAttribute('border-left'),
        'border-right': this.getAttribute('border-right'),
        'border-top': this.getAttribute('border-top'),
        'border-radius': this.getAttribute('border-radius'),
        direction: this.getColumnOrder(),
        'font-size': '0px',
        padding: this.getAttribute('padding'),
        'padding-bottom': this.getAttribute('padding-bottom'),
        'padding-left': this.getAttribute('padding-left'),
        'padding-right': this.getAttribute('padding-right'),
        'padding-top': this.getAttribute('padding-top'),
        ...(hasBackground &&
          supportOutlookClassic && { 'mso-padding-alt': '0' }),
        'text-align': this.getColumnAlign(),
      },
      div: {
        margin: '0px auto',
        'max-width': containerWidth,
        'border-radius': this.getAttribute('border-radius'),
        ...(hasBorderRadius && { overflow: 'hidden' }),
        'margin-top': !isFirstSection ? this.context.gap : undefined,
        ...(hasBackground && { 'line-height': '0', 'font-size': '0' }),
        'background-color': fullWidth
          ? undefined
          : this.getAttribute('background-color'),
      },
    }
  }

  getBackground() {
    return makeBackgroundString([
      this.getAttribute('background-color'),
      ...(this.hasBackground()
        ? [
            `url('${this.getAttribute('background-url')}')`,
            this.getBackgroundString(),
            `/ ${this.getAttribute('background-size') || 'auto'}`,
            this.getAttribute('background-repeat'),
          ]
        : []),
    ])
  }

  getBackgroundString() {
    const { posX, posY } = this.getBackgroundPosition()
    return `${posX} ${posY}`
  }

  getBackgroundPosition() {
    const { x, y } = this.parseBackgroundPosition()

    return {
      posX: this.getAttribute('background-position-x') || x,
      posY: this.getAttribute('background-position-y') || y,
    }
  }

  parseBackgroundPosition() {
    return parseBackgroundPositionValue(
      this.getAttribute('background-position'),
    )
  }

  hasBackground() {
    return this.getAttribute('background-url') != null
  }

  isFullWidth() {
    return this.getAttribute('full-width') === 'full-width'
  }

  hasBorderRadius() {
    const borderRadius = this.getAttribute('border-radius')
    return borderRadius !== '' && typeof borderRadius !== 'undefined'
  }

  hasGap() {
    const { gap } = this.context
    return gap != null && gap !== ''
  }

  renderBefore() {
    const { containerWidth } = this.context
    const bgcolorAttr = this.getAttribute('background-color')
      ? { bgcolor: this.getAttribute('background-color') }
      : {}

    const isFirstSection = this.props.index === 0

    const hasGap = this.hasGap()

    return `
      ${msoConditionalTag(`
      <table
        ${this.htmlAttributes({
          align: 'center',
          border: '0',
          cellpadding: '0',
          cellspacing: '0',
          class: suffixCssClasses(this.getAttribute('css-class'), 'outlook'),
          role: 'none',
          style: {
            width: `${containerWidth}`,
            'padding-top': !isFirstSection ? this.context.gap : undefined,
          },
          width: parseInt(containerWidth, 10),
          ...(!hasGap && { ...bgcolorAttr }),
        })}
      >
        <tr>
          <td style="line-height:0px;font-size:0px;mso-line-height-rule:exactly;">
      `)}
    `
  }

  // eslint-disable-next-line class-methods-use-this
  renderAfter() {
    return `
      ${msoConditionalTag(`
          </td>
        </tr>
      </table>
      `)}
    `
  }

  renderWrappedChildren() {
    const { children } = this.props
    const { headerIndex, footerIndex } = this.getSectionSlotIndexes()
    const header = headerIndex === -1 ? null : children[headerIndex]
    const footer = footerIndex === -1 ? null : children[footerIndex]

    if (!header && !footer) {
      return this.renderWrappedColumnChildren(children)
    }

    const columnIndexes = children.reduce((indexes, child, index) => {
      if (['mj-column', 'mj-group'].includes(child.tagName)) {
        indexes.push(index)
      }

      return indexes
    }, [])
    const slotCounts = slotTags.map(
      (tagName) => children.filter((child) => child.tagName === tagName).length,
    )
    const hasMisorderedHeader =
      headerIndex !== -1 &&
      columnIndexes.some((columnIndex) => columnIndex < headerIndex)
    const hasMisorderedFooter =
      footerIndex !== -1 &&
      columnIndexes.some((columnIndex) => columnIndex > footerIndex)
    const hasReversedSlots =
      headerIndex !== -1 && footerIndex !== -1 && headerIndex > footerIndex

    if (
      slotCounts.some((count) => count > 1) ||
      hasMisorderedHeader ||
      hasMisorderedFooter ||
      hasReversedSlots
    ) {
      const output = []
      let columnChildren = []
      const renderColumnChildren = () => {
        if (columnChildren.length) {
          output.push(this.renderWrappedColumnChildren(columnChildren, true))
          columnChildren = []
        }
      }

      children.forEach((child) => {
        if (slotTags.includes(child.tagName)) {
          renderColumnChildren()
          output.push(this.renderChildren([child]))
        } else {
          columnChildren.push(child)
        }
      })

      renderColumnChildren()
      return output.join('')
    }

    const columns = this.getSectionContentChildren()
    const beforeHeader = header ? children.slice(0, headerIndex) : []
    const afterFooter = footer ? children.slice(footerIndex + 1) : []
    const renderRawChildren = (rawChildren) =>
      this.renderChildren(rawChildren, {
        renderer: (component) => component.render(),
      })

    return `
      ${renderRawChildren(beforeHeader)}
      ${header ? this.renderChildren([header]) : ''}
      ${columns.length ? this.renderWrappedColumnChildren(columns, true) : ''}
      ${footer ? this.renderChildren([footer]) : ''}
      ${renderRawChildren(afterFooter)}
    `
  }

  renderWrappedColumnChildren(children, wrapOutlookTable = false) {
    const outlookTableBefore = wrapOutlookTable
      ? '<table role="none" border="0" cellpadding="0" cellspacing="0"><tr>'
      : '<tr>'
    const outlookTableAfter = wrapOutlookTable ? '</tr></table>' : '</tr>'

    return `
      ${msoConditionalTag(`
        ${outlookTableBefore}
      `)}
      ${this.renderChildren(children, {
        renderer: (component) =>
          component.constructor.isRawElement()
            ? component.render()
            : `
          ${msoConditionalTag(`
            <td
              ${component.htmlAttributes({
                align: component.getAttribute('align'),
                class: suffixCssClasses(
                  component.getAttribute('css-class'),
                  'outlook',
                ),
                style: 'tdOutlook',
              })}
            >
          `)}
            ${component.render()}
          ${msoConditionalTag(`
            </td>
          `)}
    `,
      })}

      ${msoConditionalTag(`
        ${outlookTableAfter}
      `)}
    `
  }

  renderWithBackground(content) {
    const fullWidth = this.isFullWidth()

    const { containerWidth } = this.context

    const backgroundSize = this.getAttribute('background-size') || 'auto'

    const isPercentage = (str) => /^\d+(\.\d+)?%$/.test(str)

    let vSizeAttributes = {}
    let { posX: bgPosX, posY: bgPosY } = this.getBackgroundPosition()

    switch (bgPosX) {
      case 'left':
        bgPosX = '0%'
        break
      case 'center':
        bgPosX = '50%'
        break
      case 'right':
        bgPosX = '100%'
        break
      default:
        if (!isPercentage(bgPosX)) {
          bgPosX = '50%'
        }
        break
    }
    switch (bgPosY) {
      case 'top':
        bgPosY = '0%'
        break
      case 'center':
        bgPosY = '50%'
        break
      case 'bottom':
        bgPosY = '100%'
        break
      default:
        if (!isPercentage(bgPosY)) {
          bgPosY = '0%'
        }
        break
    }

    // this logic is different when using repeat or no-repeat
    let [[vOriginX, vPosX], [vOriginY, vPosY]] = ['x', 'y'].map(
      (coordinate) => {
        const isX = coordinate === 'x'
        const bgRepeat =
          (this.getAttribute('background-repeat') ?? 'repeat') === 'repeat'
        let pos = isX ? bgPosX : bgPosY
        let origin = isX ? bgPosX : bgPosY

        if (isPercentage(pos)) {
          // Should be percentage at this point
          const percentageValue = pos.match(/^(\d+(\.\d+)?)%$/)[1]
          const decimal = parseInt(percentageValue, 10) / 100

          if (bgRepeat) {
            pos = decimal
            origin = decimal
          } else {
            pos = (-50 + decimal * 100) / 100
            origin = (-50 + decimal * 100) / 100
          }
        } else if (bgRepeat) {
          // top (y) or center (x)
          origin = isX ? '0.5' : '0'
          pos = isX ? '0.5' : '0'
        } else {
          origin = isX ? '0' : '-0.5'
          pos = isX ? '0' : '-0.5'
        }

        return [origin, pos]
      },
      this,
    )

    // If background size is either cover or contain, we tell VML to keep the aspect
    // and fill the entire element.
    if (backgroundSize === 'cover' || backgroundSize === 'contain') {
      vSizeAttributes = {
        size: '1,1',
        aspect: backgroundSize === 'cover' ? 'atleast' : 'atmost',
      }
    } else if (backgroundSize !== 'auto') {
      const bgSplit = backgroundSize.split(' ')

      if (bgSplit.length === 1) {
        vSizeAttributes = {
          size: backgroundSize,
          aspect: 'atmost', // reproduces height auto
        }
      } else {
        vSizeAttributes = {
          size: bgSplit.join(','),
        }
      }
    }

    let vmlType =
      this.getAttribute('background-repeat') === 'no-repeat' ? 'frame' : 'tile'

    if (backgroundSize === 'auto') {
      vmlType = 'tile' // if no size provided, keep old behavior because outlook can't use original image size with "frame"
      ;[[vOriginX, vPosX], [vOriginY, vPosY]] = [
        [0.5, 0.5],
        [0, 0],
      ] // also ensure that images are still cropped the same way
    }

    const hasBackground = this.hasBackground()

    const padding = `${this.getShorthandAttrValue('padding', 'left')}px,${this.getShorthandAttrValue('padding', 'top')}px,${this.getShorthandAttrValue('padding', 'right')}px,${Math.min(this.getShorthandAttrValue('padding', 'bottom'), 80)}px`

    const textboxInset = hasBackground ? `${padding}` : '0,0,0,0'

    return `
      ${msoConditionalTag(`
        <v:rect ${this.htmlAttributes({
          style: fullWidth
            ? { 'mso-width-percent': '1000' }
            : { width: containerWidth },
          'xmlns:v': 'urn:schemas-microsoft-com:vml',
          fill: 'true',
          stroke: 'false',
        })}>
        <v:fill ${this.htmlAttributes({
          origin: `${vOriginX}, ${vOriginY}`,
          position: `${vPosX}, ${vPosY}`,
          src: this.getAttribute('background-url'),
          color: this.getAttribute('background-color'),
          type: vmlType,
          ...vSizeAttributes,
        })} />
        <v:textbox style="mso-fit-shape-to-text:true" inset="${textboxInset}">
      `)}
          ${content}
      ${msoConditionalTag(`
        </v:textbox>
      </v:rect>
      `)}
    `
  }

  renderSection() {
    const hasBackground = this.hasBackground()
    const isFirstSection = this.props.index === 0
    const darkClasses = this.getDarkClasses()
    const responsiveGapClass = !isFirstSection
      ? this.getResponsiveClasses().div
      : null

    const borderDarkClasses = [darkClasses.border].filter(Boolean).join(' ')

    const tableDarkClass = this.isFullWidth()
      ? null
      : [darkClasses.background, darkClasses.backgroundImage]
          .filter(Boolean)
          .join(' ') || undefined

    const supportOutlookClassic =
      this.context?.globalData?.supportOutlookClassic !== false
    const globalData = this.context?.globalData
    const initialVmlRuleCount = Array.isArray(globalData?.vmlButtonStyleRules)
      ? globalData.vmlButtonStyleRules.length
      : 0
    const wrappedChildren = this.renderWrappedChildren()
    const { headerIndex, footerIndex } = this.getSectionSlotIndexes()
    const hasSlots = headerIndex !== -1 || footerIndex !== -1
    const finalVmlRuleCount = Array.isArray(globalData?.vmlButtonStyleRules)
      ? globalData.vmlButtonStyleRules.length
      : 0
    const shouldAddVmlClass =
      hasBackground &&
      supportOutlookClassic &&
      finalVmlRuleCount > initialVmlRuleCount

    const tableClass =
      [
        tableDarkClass,
        shouldAddVmlClass ? 'vml' : null,
        this.getResponsiveClasses().table,
      ]
        .filter(Boolean)
        .join(' ') || undefined

    return `
      <div ${this.htmlAttributes({
        class:
          [
            this.isFullWidth() ? null : this.getAttribute('css-class'),
            responsiveGapClass,
          ]
            .filter(Boolean)
            .join(' ') || undefined,
        style: 'div',
      })}>
        <table
          ${this.htmlAttributes({
            align: 'center',
            background: this.isFullWidth()
              ? null
              : this.getAttribute('background-url'),
            border: '0',
            cellpadding: '0',
            cellspacing: '0',
            class: tableClass,
            style: 'table',
            role: this.getAttribute('role')
              ? this.getAttribute('role')
              : 'none',
            'aria-label': this.getAttribute('aria-label'),
            'aria-roledescription': this.getAttribute('aria-roledescription'),
          })}
        >
          <tr>
            <td
              ${this.htmlAttributes({
                class:
                  [borderDarkClasses, this.getResponsiveClasses().td]
                    .filter(Boolean)
                    .join(' ') || undefined,
                style: 'td',
              })}
            >
              ${
                hasSlots
                  ? wrappedChildren
                  : `
                  ${msoConditionalTag(`
                    <table role="none" border="0" cellpadding="0" cellspacing="0">
                  `)}
                    ${wrappedChildren}
                  ${msoConditionalTag(`
                    </table>
                  `)}
                `
              }
            </td>
          </tr>
        </table>
      </div>
    `
  }

  renderFullWidth() {
    const { background, backgroundImage } = this.getDarkClasses()
    const fullWidthClass =
      [
        this.getAttribute('css-class'),
        background,
        backgroundImage,
        this.getResponsiveClasses().table,
      ]
        .filter(Boolean)
        .join(' ') || undefined

    const content = this.hasBackground()
      ? this.renderWithBackground(`
        ${this.renderBefore()}
        ${this.renderSection()}
        ${this.renderAfter()}
      `)
      : `
        ${this.renderBefore()}
        ${this.renderSection()}
        ${this.renderAfter()}
      `

    return `
      <table
        ${this.htmlAttributes({
          align: 'center',
          class: fullWidthClass,
          background: this.getAttribute('background-url'),
          border: '0',
          cellpadding: '0',
          cellspacing: '0',
          role: 'none',
          style: 'tableFullwidth',
        })}
      >
        <tr>
          <td>
            ${content}
          </td>
        </tr>
      </table>
    `
  }

  renderSimple() {
    const section = this.renderSection()

    return `
      ${this.renderBefore()}
      ${this.hasBackground() ? this.renderWithBackground(section) : section}
      ${this.renderAfter()}
    `
  }

  render() {
    return this.isFullWidth() ? this.renderFullWidth() : this.renderSimple()
  }
}
