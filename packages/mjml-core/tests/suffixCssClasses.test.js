const chai = require('chai')
const suffixCssClasses = require('../lib/helpers/suffixCssClasses')

describe('suffixCssClasses', () => {
  const testValues = [
    { input: 'foo', output: 'foo-outlook' },
    { input: 'foo bar', output: 'foo-outlook bar-outlook' },
    { input: 'foo  bar', output: 'foo-outlook bar-outlook' },
    { input: ' foo bar ', output: 'foo-outlook bar-outlook' },
    { input: 'foo\nbar', output: 'foo-outlook bar-outlook' },
    { input: '', output: '' },
  ]

  testValues.forEach(({ input, output }, index) => {
    it(`suffixes css classes correctly (case ${index + 1})`, () => {
      chai
        .expect(
          suffixCssClasses(input, 'outlook'),
          'suffixCssClasses test failed',
        )
        .to.equal(output)
    })
  })
})
