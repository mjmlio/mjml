const hasMagic = (segment) => /[*?{}[\]!()]/.test(segment)

// Split a pattern into its nearest non-glob ancestor directory and the glob
// below it. A path without glob characters is all base.
export const splitGlob = (pattern) => {
  const segments = pattern.replace(/\\/g, '/').split('/')
  const magicIndex = segments.findIndex(hasMagic)
  if (magicIndex === -1) {
    return { base: segments.join('/'), glob: '' }
  }
  return {
    base: segments.slice(0, magicIndex).join('/') || '.',
    glob: segments.slice(magicIndex).join('/'),
  }
}

export const globBase = (pattern) => splitGlob(pattern).base
