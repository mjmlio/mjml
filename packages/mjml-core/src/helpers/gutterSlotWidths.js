import widthParser from './widthParser'

export default function gutterSlotWidths(
  children,
  containerWidth,
  nonRawSiblings,
  groupOuterWidth,
) {
  const exactWidths = children.map((child) => {
    const width = child.attributes.width || child.globalAttributes?.width ||
      `${100 / nonRawSiblings}%`
    const { parsedWidth, unit } = widthParser(width, { parseFloatToInt: false })
    if (unit === '%') return (containerWidth * parsedWidth) / 100
    return groupOuterWidth
      ? (parsedWidth * containerWidth) / groupOuterWidth
      : parsedWidth
  })
  const widths = exactWidths.map((width) => Math.floor(width))
  const total = Math.round(exactWidths.reduce((sum, width) => sum + width, 0))
  const remainder = total - widths.reduce((sum, width) => sum + width, 0)
  const order = exactWidths.map((width, index) => ({
    index,
    fraction: width - widths[index],
  })).sort((a, b) => b.fraction - a.fraction || a.index - b.index)
  order.slice(0, remainder).forEach(({ index }) => {
    widths[index] += 1
  })
  return widths
}
