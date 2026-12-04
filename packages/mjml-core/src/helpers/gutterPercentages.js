export const roundGutterPercentage = (value) => Number(value.toFixed(2))

// Round widths down so their rounded padding cannot push a row over 100%.
export const floorGutterPercentage = (value) =>
  Math.floor(Math.round(value * 1000000) / 10000) / 100
