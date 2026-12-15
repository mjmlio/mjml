const chai = require('chai')
const { load } = require('cheerio')
const mjml = require('../lib')
const { extractStyle } = require('./utils')

describe('mj-wrapper and mj-section border-radius', function () {
  it('should render correct border-radius (and border-collapse) in CSS style values on mj-wrapper and mj-section', async function () {
    const input = `
    <mjml>
      <mj-body>
        <mj-wrapper border="1px solid red" border-radius="10px">
          <mj-section>
            <mj-column>
              <mj-text font-size="20px" color="#F45E43" font-family="helvetica">Hello World</mj-text>
            </mj-column>
          </mj-section>
        </mj-wrapper>
      </mj-body>
    </mjml>
    `

    const { html } = await mjml(input)

    const $ = load(html)

    // border radius values should be correct
    chai
      .expect(
        $(
          'body > div > div > table:first-child > tbody > tr > td, body > div > div',
        )
          .map(function getAttr() {
            const style = $(this).attr('style')
            return extractStyle(style, 'border-radius')
          })
          .get(),
        'Border-radius in CSS style values on mj-wrapper',
      )
      .to.eql(['10px', '10px'])

    // overflow value should be correct
    chai
      .expect(
        $('body > div > div')
          .map(function getAttr() {
            const style = $(this).attr('style')
            return extractStyle(style, 'overflow')
          })
          .get(),
        'Overflow in CSS style values on mj-wrapper',
      )
      .to.eql(['hidden'])

    // border collapse values should be correct
    chai
      .expect(
        $('body > div > div > table:first-child')
          .map(function getAttr() {
            const style = $(this).attr('style')
            return extractStyle(style, 'border-collapse')
          })
          .get(),
        'Border-collapse in CSS style values on mj-wrapper',
      )
      .to.eql(['separate'])
  })

  for (const component of ['mj-wrapper', 'mj-section']) {
    it(`adds clear:both to a rounded ${component}`, async function () {
      const section =
        component === 'mj-wrapper'
          ? '<mj-wrapper css-class="rounded" border-radius="12px"><mj-section><mj-column><mj-text>Content</mj-text></mj-column></mj-section></mj-wrapper>'
          : '<mj-section css-class="rounded" border-radius="12px"><mj-column><mj-text>Content</mj-text></mj-column></mj-section>'
      const { html, errors } = await mjml(`
        <mjml><mj-body>${section}</mj-body></mjml>
      `)
      const $ = load(html)
      const rounded = $('div.rounded').attr('style')

      chai.expect(errors).to.eql([])
      chai.expect(rounded).to.match(/(?:^|;)\s*clear:\s*both\s*(?:;|$)/)
    })
  }
})
