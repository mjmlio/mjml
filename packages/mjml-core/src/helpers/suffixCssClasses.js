export default (classes, suffix) =>
  classes
    ? classes
        .split(/\s+/)
        .filter(Boolean)
        .map((c) => `${c}-${suffix}`)
        .join(' ')
    : ''
