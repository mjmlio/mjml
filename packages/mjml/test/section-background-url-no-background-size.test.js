const chai = require('chai')
const { load } = require('cheerio')
const mjml = require('../lib')

describe('mj-section background-url', function () {
  for (const fullWidth of [false, true]) {
    for (const image of [false, true]) {
      it(`sets the div background only for regular sections (${image ? 'with' : 'without'} an image, ${fullWidth ? 'full-width' : 'regular'})`, async function () {
        const input = `
          <mjml support-dark-mode="true">
            <mj-body>
              <mj-section css-class="test-section"
                ${fullWidth ? 'full-width="full-width"' : ''}
                ${image ? 'background-url="https://example.com/bg.png"' : ''}
                background-color="#0F1438"
                background-color--dark="#111111">
                <mj-column><mj-text>Hello</mj-text></mj-column>
              </mj-section>
            </mj-body>
          </mjml>
        `

        const { html } = await mjml(input)
        const $ = load(html)
        const root = $('.test-section')
        const div = fullWidth ? root.find('div').first() : root
        const style = div.attr('style')

        chai.expect(div.length).to.equal(1)
        if (fullWidth) {
          chai.expect(style).not.to.include('background-color:')
          chai.expect(root.attr('style')).to.include('background:#0F1438')
        } else {
          chai.expect(style).to.include('background-color:#0F1438;')
        }
      })
    }
  }

  for (const [padding, extraAttributes, bottom] of [
    ['120px 130px 79px 140px', '', 79],
    ['120px 130px 80px 140px', '', 80],
    ['120px 130px 100px 140px', '', 80],
    ['120px 130px 20px 140px', 'full-width="full-width" padding-bottom="100px"', 80],
  ]) {
    it(`caps only the VML bottom inset for padding ${padding} ${extraAttributes}`, async function () {
      const input = `
        <mjml>
          <mj-body>
            <mj-section background-url="https://example.com/bg.png" padding="${padding}" ${extraAttributes}>
              <mj-column><mj-text>Hello</mj-text></mj-column>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html } = await mjml(input)

      chai.expect(html).to.include(`inset="140px,120px,130px,${bottom}px"`)
      chai.expect(html).to.include(`padding:${padding};`)
      if (extraAttributes) {
        chai.expect(html).to.include('padding-bottom:100px;')
      }
    })
  }

  for (const fullWidth of [false, true]) {
    it(`keeps the background color in the shorthand for ${fullWidth ? 'full-width' : 'regular'} sections`, async function () {
      const input = `
        <mjml support-dark-mode="true">
          <mj-body>
            <mj-section
              ${fullWidth ? 'full-width="full-width"' : ''}
              background-url="https://example.com/bg.png"
              background-color="#0F1438"
              background-position="right bottom"
              background-repeat="no-repeat"
              background-size="600px"
              background-color--dark="#111111"
              background-url--dark="https://example.com/dark.png"
            >
              <mj-column><mj-text>Hello</mj-text></mj-column>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html } = await mjml(input)
      const $ = load(html)
      const table = $('table[background="https://example.com/bg.png"]')
      const style = table.attr('style')

      chai.expect(table.length).to.equal(1)
      chai.expect(style).to.include("background:#0F1438 url('https://example.com/bg.png') right bottom / 600px no-repeat;")
      chai.expect(style).to.include('background-position:right bottom;')
      chai.expect(style).to.include('background-repeat:no-repeat;')
      chai.expect(style).to.include('background-size:600px;')
      chai.expect(style).not.to.match(/(?:^|;)\s*background-color:/)
      const head = $('head style').text()
      const darkColor = head.match(/\.(mj-dark-\d+) \{ background-color: #111111 !important; \}/)
      const darkImage = head.match(/\.(mj-dark-\d+) \{ background-image: url\("https:\/\/example\.com\/dark\.png"\) !important; \}/)
      chai.expect(darkColor).not.to.equal(null)
      chai.expect(darkImage).not.to.equal(null)
      chai.expect(table.hasClass(darkColor[1])).to.equal(true)
      chai.expect(table.hasClass(darkImage[1])).to.equal(true)
    })
  }

  it('should not throw when background-size is omitted', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section background-url="https://example.com/bg.png" background-color="#ffffff">
            <mj-column>
              <mj-text>Hello</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html } = await mjml(input)

    chai.expect(html).to.include('https://example.com/bg.png')
    chai.expect(html).to.include('<v:fill')
  })

  it('should keep single quotes around background urls when beautifying output', async function () {
    const input = `
      <mjml>
        <mj-head>
          <mj-title>Background URL</mj-title>
        </mj-head>
        <mj-body>
          <mj-section
            background-url="https://example.com/bg.png"
            background-color="#ffffff"
            background-size="cover"
          >
            <mj-column>
              <mj-text>Hello</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html } = await mjml(input, { beautify: true })

    chai.expect(html).to.include("url('https://example.com/bg.png')")
    chai.expect(html).to.not.include('url(&quot;https://example.com/bg.png&quot;)')
  })
})
