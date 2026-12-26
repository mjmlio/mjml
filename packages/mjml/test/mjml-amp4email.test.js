const chai = require('chai')
const { load } = require('cheerio')
const mjml = require('../lib')

const wrapBody = (attrs = '') => `
  <mjml${attrs ? ` ${attrs}` : ''}>
    <mj-body>
      <mj-section>
        <mj-column>
          <mj-text>AMP email test</mj-text>
        </mj-column>
      </mj-section>
    </mj-body>
  </mjml>
`

describe('mjml amp4email attribute', function () {
  this.timeout(10000)

  it('does not add amp4email or ⚡4email on <html> by default', async function () {
    const { html, errors } = await mjml(wrapBody())
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('amp4email')).to.equal(undefined)
    chai.expect($('html').attr('⚡4email')).to.equal(undefined)
  })

  it('adds amp4email attribute on <html> for <mjml amp4email>', async function () {
    const { html, errors } = await mjml(wrapBody('amp4email'))
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('amp4email')).to.equal('')
    chai.expect(html).to.match(/<html amp4email\b/)
  })

  it('adds amp4email attribute on <html> for <mjml amp4email="true">', async function () {
    const { html, errors } = await mjml(wrapBody('amp4email="true"'))
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('amp4email')).to.equal('')
    chai.expect(html).to.match(/<html amp4email\b/)
  })

  it('does not add amp4email attribute on <html> for <mjml amp4email="false">', async function () {
    const { html, errors } = await mjml(wrapBody('amp4email="false"'))
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('amp4email')).to.equal(undefined)
  })

  it('adds ⚡4email attribute on <html> for <mjml ⚡4email>', async function () {
    const { html, errors } = await mjml(wrapBody('⚡4email'))
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('⚡4email')).to.equal('')
    chai.expect(html).to.include('<html ⚡4email ')
  })

  it('adds ⚡4email attribute on <html> for <mjml amp4email="⚡4email">', async function () {
    const { html, errors } = await mjml(wrapBody('amp4email="⚡4email"'))
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('html').attr('⚡4email')).to.equal('')
    chai.expect(html).to.include('<html ⚡4email ')
  })

  it('preserves amp4email when minified and beautified', async function () {
    const { html: minified } = await mjml(wrapBody('amp4email'), {
      minify: true,
    })
    const { html: beautified } = await mjml(wrapBody('amp4email'), {
      beautify: true,
    })

    chai.expect(minified).to.match(/^<!doctype html><html amp4email\b/)
    chai.expect(beautified).to.match(/<html amp4email\b/)
  })
})
