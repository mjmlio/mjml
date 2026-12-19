const chai = require('chai')
const helper = require('../lib/helpers/shorthandParser')

const shorthandParser = helper && helper.default
const { borderParser } = helper

describe('borderParser', () => {
  const testValues = [
    { description: 'width first', input: '2px solid #000', output: 2 },
    { description: 'width after the style', input: 'solid 3px red', output: 3 },
    {
      description: 'width before a color function',
      input: '2px solid rgb(0, 0, 0)',
      output: 2,
    },
    {
      description: 'width after a color function',
      input: 'rgb(0, 0, 0) solid 3px',
      output: 3,
    },
    {
      description: 'nested function inside the color',
      input: 'rgb(calc(10), 0, 0) solid 3px',
      output: 3,
    },
    {
      description: 'rgba() with several numeric arguments',
      input: 'solid rgba(10, 20, 30, 0.5) 4px',
      output: 4,
    },
    {
      description: 'color-mix() color',
      input: 'color-mix(in srgb, red, blue) solid 2px',
      output: 2,
    },
    { description: 'fractional width', input: 'solid 1.5px red', output: 1.5 },
    {
      description: 'fractional width without a leading digit',
      input: 'solid .5em red',
      output: 0.5,
    },
    { description: 'none', input: 'none', output: 0 },
    {
      description: 'unresolved custom property',
      input: 'solid var(--border-width, 2px) red',
      output: 0,
    },
    {
      description: 'color function without a width',
      input: 'rgb(0, 0, 0)',
      output: 0,
    },
    {
      description: 'unbalanced parentheses',
      input: 'solid rgb(0, 0, 0 3px',
      output: 0,
    },
    { description: 'no width token', input: 'solid red', output: 0 },
  ]

  testValues.forEach(({ description, input, output }) => {
    it(`parses the border width: ${description} ("${input}")`, () => {
      chai.expect(borderParser(input)).to.equal(output)
    })
  })
})

describe('shorthandParser', () => {
  const directions = ['top', 'right', 'bottom', 'left']

  const testValues = [
    {
      input: '1px',
      output: { top: 1, right: 1, bottom: 1, left: 1 },
    },
    {
      input: '1px 0',
      output: { top: 1, right: 0, bottom: 1, left: 0 },
    },
    {
      input: '1px 2px 3px',
      output: { top: 1, right: 2, bottom: 3, left: 2 },
    },
    {
      input: '1px 2px 3px 4px',
      output: { top: 1, right: 2, bottom: 3, left: 4 },
    },
    {
      input: ' 1px 2px  3px 4px ',
      output: { top: 1, right: 2, bottom: 3, left: 4 },
    },
  ]

  testValues.forEach(({ input, output }, index) => {
    it(`parses shorthand values correctly (case ${index + 1})`, () => {
      directions.forEach((dir) => {
        chai
          .expect(
            shorthandParser(input, dir),
            `shorthandParser test failed for ${dir}`,
          )
          .to.deep.equal(output[dir])
      })
    })
  })
})
