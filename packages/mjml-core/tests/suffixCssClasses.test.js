const chai = require('chai')
const suffixCssClasses = require('../lib/helpers/suffixCssClasses')

describe('suffixCssClasses', () => {
  const testValues = [
    { description: 'single class', input: 'foo', output: 'foo-outlook' },
    {
      description: 'two classes separated by a space',
      input: 'foo bar',
      output: 'foo-outlook bar-outlook',
    },
    {
      description: 'repeated spaces',
      input: 'foo  bar',
      output: 'foo-outlook bar-outlook',
    },
    {
      description: 'leading and trailing spaces',
      input: ' foo bar ',
      output: 'foo-outlook bar-outlook',
    },
    {
      description: 'newline separated classes',
      input: 'foo\nbar',
      output: 'foo-outlook bar-outlook',
    },
    {
      description: 'tab separated classes',
      input: 'foo\tbar',
      output: 'foo-outlook bar-outlook',
    },
    {
      description: 'mixed whitespace (spaces, tabs and carriage returns)',
      input: ' foo\t bar\r\nbaz ',
      output: 'foo-outlook bar-outlook baz-outlook',
    },
    { description: 'empty string', input: '', output: '' },
    { description: 'whitespace-only string', input: '   ', output: '' },
    {
      description: 'whitespace-only string with mixed whitespace',
      input: ' \t\r\n ',
      output: '',
    },
  ]

  testValues.forEach(({ description, input, output }) => {
    it(`suffixes css classes correctly: ${description}`, () => {
      chai
        .expect(
          suffixCssClasses(input, 'outlook'),
          `suffixCssClasses test failed for "${input}"`,
        )
        .to.equal(output)
    })
  })
})
