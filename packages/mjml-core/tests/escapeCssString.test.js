const assert = require('assert')

const escapeCssString = require('../lib/helpers/escapeCssString')

describe('escapeCssString', () => {
  it('escapes style closing tags, quotes, backslashes, and newlines', () => {
    const escaped = escapeCssString(
      'https://example.com/b.png?</STYLE> "quoted"\\path\nnext',
    )

    assert.strictEqual(
      escaped,
      '"https://example.com/b.png?<\\/STYLE> \\"quoted\\"\\\\path\\a next"',
    )
  })

  it('preserves template expressions and lone less-than characters', () => {
    assert.strictEqual(
      escapeCssString('<%= darkUrl %>?x=1<2'),
      '"<%= darkUrl %>?x=1<2"',
    )
  })

  it('preserves literal backslash sequences in URLs', () => {
    const url = 'https://example.com/?label=\\name&r=\\r&t=\\t'

    assert.strictEqual(escapeCssString(url), JSON.stringify(url))
  })

  it('escapes control characters as CSS hexadecimal escapes', () => {
    assert.strictEqual(
      escapeCssString('\u0000\b\u0001\r\n\t\u007f'),
      '"\\0 \\8 \\1 \\d \\a \\9 \\7f "',
    )
  })
})
