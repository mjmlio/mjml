import fs from 'fs'
import path from 'path'
import { minimatch } from 'minimatch'

import { splitGlob } from '../helpers/globBase'

export const isDirectory = (file) => {
  // A trailing slash means a directory, even if it does not exist yet
  if (/[/\\]$/.test(file)) {
    return true
  }

  try {
    const outputPath = path.resolve(process.cwd(), file)

    return fs.statSync(outputPath).isDirectory()
  } catch (e) {
    return false
  }
}

const replaceExtension = (input) =>
  input.replace(
    '.mjml',
    input.replace('.mjml', '').match(/(.)*\.(.)+$/g) ? '' : '.html',
  )

const stripPath = (input) => input.match(/[^/\\]+$/g)[0]

// Folder of the input file below the glob that matched it. Files listed
// explicitly have none, even when a glob matches them too.
const getRelativeDir = (input, patterns) => {
  const file = path.resolve(input)
  if (patterns.some((pattern) => path.resolve(pattern) === file)) {
    return ''
  }

  for (const pattern of patterns) {
    const { base, glob } = splitGlob(pattern)
    const relative = path.relative(base, file)
    if (glob && minimatch(relative, glob)) {
      return path.dirname(relative)
    }
  }

  return ''
}

const makeGuessOutputName = (outputPath, patterns) => {
  if (isDirectory(outputPath)) {
    return (input) =>
      path.join(
        outputPath,
        getRelativeDir(input, patterns),
        replaceExtension(stripPath(input)),
      )
  }

  return (input) => {
    if (!outputPath) {
      return replaceExtension(stripPath(input))
    }

    return outputPath
  }
}

export default (outputPath, patterns) => {
  const guessOutputName = makeGuessOutputName(outputPath, patterns)

  return ({ file, compiled: { html } }) =>
    new Promise((resolve, reject) => {
      const outputName = guessOutputName(file)

      const done = (err) =>
        // eslint-disable-next-line prefer-promise-reject-errors
        err ? reject({ outputName, err }) : resolve(outputName)

      fs.mkdir(path.dirname(outputName), { recursive: true }, (err) =>
        err ? done(err) : fs.writeFile(outputName, html, done),
      )
    })
}
