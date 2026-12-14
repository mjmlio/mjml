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
})
