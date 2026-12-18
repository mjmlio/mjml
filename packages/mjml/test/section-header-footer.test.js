const chai = require('chai')
const { load } = require('cheerio')
const { BodyComponent, components, registerComponent } = require('mjml-core')
const Section = require('../../mjml-section')
const mjml = require('../lib')

describe('mj-section header and footer', () => {
  it('preserves the CommonJS section constructor and exposes both slots', async () => {
    class CustomSection extends Section {}

    chai.expect(CustomSection.prototype).to.be.instanceOf(BodyComponent)
    chai.expect(Section.SectionHeader.componentName).to.equal('mj-section-header')
    chai.expect(Section.SectionFooter.componentName).to.equal('mj-section-footer')

    const previous = components['mj-section']
    try {
      registerComponent(Section)
      chai.expect(components['mj-section']).to.equal(Section)
    } finally {
      components['mj-section'] = previous
    }

    // Node's ESM resolver requires the extension on relative imports.
    // eslint-disable-next-line import/extensions
    const imported = await import('../../mjml-section/lib/index.js')
    chai.expect(imported.default).to.equal(Section)
    chai.expect(imported.SectionHeader).to.equal(Section.SectionHeader)
    chai.expect(imported.SectionFooter).to.equal(Section.SectionFooter)
  })

  it('renders full-width header and footer slots around columns', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section padding="30px" border="10px solid black">
            <mj-section-header background-color="pink" css-class="header">
              <mj-text>Header</mj-text>
            </mj-section-header>
            <mj-column><mj-text>Column one</mj-text></mj-column>
            <mj-column><mj-text>Column two</mj-text></mj-column>
            <mj-section-footer background-color="yellow" css-class="footer">
              <mj-button>Footer</mj-button>
            </mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('body').text()).to.include('Header')
    chai.expect($('body').text()).to.include('Column one')
    chai.expect($('body').text()).to.include('Column two')
    chai.expect($('body').text()).to.include('Footer')
    chai.expect(html).to.include('width:520px')
    chai.expect(html).to.include('background-color:pink')
    chai.expect(html).to.include('background-color:yellow')
    ;['header', 'footer'].forEach((slot) => {
      const cell = $(`table.${slot}`).children('tbody').children('tr').children('td').first()
      chai.expect(cell).to.have.length(1)
      chai.expect(cell.attr('style') || '').not.to.match(/padding(?:-[a-z]+)?:/)
    })
  })

  it('applies slot padding, border, class and responsive/dark modifiers', async () => {
    const { html, errors } = await mjml(`
      <mjml support-dark-mode="true">
        <mj-body>
          <mj-section>
            <mj-section-header
              css-class="header"
              background-color="white"
              background-color--dark="black"
              border="1px solid red"
              border-color--dark="blue"
              padding="12px"
              padding--responsive="4px"
            >
              <mj-text>Header</mj-text>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer css-class="footer" padding="8px">
              <mj-text>Footer</mj-text>
            </mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('class="header mj-dark-')
    const $ = load(html)
    const slotCell = (slot) =>
      $(`table.${slot}`).children('tbody').children('tr').children('td').first()
    chai.expect(slotCell('header').attr('style')).to.include('padding:12px;')
    chai.expect(slotCell('footer').attr('style')).to.include('padding:8px;')
    chai.expect(html).to.include('background-color: black')
    chai.expect(html).to.include('border-color: blue')
    chai.expect(html).to.include('padding: 4px !important')
  })

  it('applies the header/footer gap to the correct edges, including responsive styles', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section>
            <mj-section-header gap="30px" gap--responsive="10px">
              <mj-text>Header</mj-text>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer gap="40px" gap--responsive="15px">
              <mj-text>Footer</mj-text>
            </mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('padding-bottom:30px;')
    chai.expect(html).to.include('margin-bottom:30px;')
    chai.expect(html).to.include('padding-top:40px;')
    chai.expect(html).to.include('margin-top:40px;')
    chai.expect(html).to.include('margin-bottom: 10px !important;')
    chai.expect(html).to.include('padding-bottom: 10px !important;')
    chai.expect(html).to.include('margin-top: 15px !important;')
    chai.expect(html).to.include('padding-top: 15px !important;')
  })

  it('lets slot direction override the document and flow to children', async () => {
    const { html, errors } = await mjml(`
      <mjml direction="rtl">
        <mj-body>
          <mj-section>
            <mj-section-header direction="ltr" css-class="header">
              <mj-text css-class="header-text">Header</mj-text>
              <mj-text direction="rtl" css-class="header-rtl">RTL child</mj-text>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer direction="rtl" css-class="footer">
              <mj-text css-class="footer-text">Footer</mj-text>
            </mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('table.header').attr('dir')).to.equal('ltr')
    chai.expect($('table.header').attr('style')).to.include('direction:ltr')
    chai.expect($('table.footer').attr('dir')).to.equal('rtl')
    chai.expect($('table.footer').attr('style')).to.include('direction:rtl')
    chai.expect($('.header-text > div').attr('style')).to.include('text-align:left')
    chai.expect($('.header-rtl > div').attr('style')).to.include('text-align:right')
    chai.expect($('.footer-text > div').attr('style')).to.include('text-align:right')
    chai.expect($('table.header > tbody > tr > td > table').attr('dir')).to.equal('ltr')
    chai.expect($('table.footer > tbody > tr > td > table').attr('dir')).to.equal('rtl')
  })

  it('inherits document direction independently of section column order', async () => {
    const cases = [
      { document: 'ltr', order: 'rtl', direction: 'ltr', align: 'left', outlookDir: undefined },
      { document: 'rtl', order: 'ltr', direction: 'rtl', align: 'right', outlookDir: 'rtl' },
    ]
    const results = await Promise.all(cases.map(({ document, order }) => mjml(`
      <mjml direction="${document}"><mj-body>
        <mj-section column-order="${order}">
          <mj-section-header css-class="header"><mj-text>Header</mj-text></mj-section-header>
          <mj-column><mj-text>Column</mj-text></mj-column>
          <mj-section-footer css-class="footer"><mj-text>Footer</mj-text></mj-section-footer>
        </mj-section>
      </mj-body></mjml>
    `)))

    results.forEach(({ html, errors }, index) => {
      const { direction, align, outlookDir } = cases[index]
      const $ = load(html)
      chai.expect(errors).to.eql([])
      ;['header', 'footer'].forEach((slot) => {
        const table = $(`table.${slot}`)
        chai.expect(table.attr('style')).to.include(`direction:${direction};`)
        chai.expect(table.attr('style')).to.include(`text-align:${align};`)
        chai.expect(table.attr('dir')).to.equal(outlookDir)
        chai.expect(table.find('table').first().attr('dir')).to.equal(outlookDir)
      })
    })
  })

  it('keeps CSS direction when Outlook classic support is disabled', async () => {
    const { html, errors } = await mjml(`
      <mjml support-outlook-classic="false">
        <mj-body>
          <mj-section>
            <mj-section-header direction="rtl" css-class="header">
              <mj-text>Header</mj-text>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `)
    const $ = load(html)

    chai.expect(errors).to.eql([])
    chai.expect($('table.header').attr('dir')).to.equal(undefined)
    chai.expect($('table.header table').first().attr('dir')).to.equal(undefined)
    chai.expect($('table.header').attr('style')).to.include('direction:rtl')
  })

  it('keeps section columns sized independently from header and footer slots', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section gutter="20px">
            <mj-section-header><mj-text>Header</mj-text></mj-section-header>
            <mj-column><mj-text>One</mj-text></mj-column>
            <mj-column><mj-text>Two</mj-text></mj-column>
            <mj-section-footer><mj-text>Footer</mj-text></mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('mj-column-gutter-2-1-per-3-333333')
    chai.expect(html).to.include('mj-column-gutter-2-2-per-3-333333')
    chai.expect(html).to.include('mj-column-per-48-333333')
  })

  it('subtracts slot padding and borders from child content width', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section padding="30px" border="10px solid black">
            <mj-section-header padding="10px" border="2px solid red">
              <mj-image src="https://example.com/image.png" />
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width="446"')
  })

  it('preserves section Outlook button handling for slot content', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section background-url="https://example.com/background.png">
            <mj-section-header>
              <mj-button align="left" href="https://example.com">Header CTA</mj-button>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer><mj-text>Footer</mj-text></mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('class="vml"')
    chai.expect(html).to.match(/\.vml \.vml-button-[a-f0-9]+ td \{ mso-para-margin-left:25px;/)
    chai
      .expect(
        html.match(/<!--\[if mso\]><\/td><\/tr><\/table><table role="none"/g),
      )
      .to.have.length(2)
  })

  it('applies slot and button padding separately for Outlook background images', async () => {
    const { html, errors } = await mjml(`
      <mjml support-outlook-classic="true">
        <mj-body>
          <mj-section background-url="https://example.com/background.png">
            <mj-section-header css-class="header" padding="10px 20px 30px 40px" padding-left="12px">
              <mj-button align="left" padding-left="7px">Header CTA</mj-button>
            </mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer css-class="footer" padding="10px 15%">
              <mj-button align="left" padding-left="25%">Footer CTA</mj-button>
            </mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)
    const $ = load(html)
    chai.expect(errors).to.eql([])
    const slotCell = (name) =>
      $(`table.${name}`).children('tbody').children('tr').children('td').first()
    chai.expect(slotCell('header').attr('style')).to.include('mso-para-margin-left:12px;')
    chai.expect(slotCell('footer').attr('style')).to.include('mso-para-margin-left:15%;')
    const headerButton = $('table.header tr[class^="vml-button-"]').attr('class')
    const footerButton = $('table.footer tr[class^="vml-button-"]').attr('class')
    chai.expect(html).to.include(`.vml .${headerButton} td { mso-para-margin-left:7px; }`)
    chai.expect(html).to.include(`.vml .${footerButton} td { mso-para-margin-left:25%; }`)
  })

  it('does not add an Outlook slot margin without a background image or Outlook support', async () => {
    const cases = [
      { root: '', background: '' },
      { root: 'support-outlook-classic="false"', background: 'background-url="https://example.com/background.png"' },
    ]
    await Promise.all(cases.map(async ({ root, background }) => {
      const { html, errors } = await mjml(`
        <mjml ${root}><mj-body><mj-section ${background}>
          <mj-section-header css-class="header" padding-left="12px">
            <mj-button align="left">Header CTA</mj-button>
          </mj-section-header>
        </mj-section></mj-body></mjml>
      `)
      const $ = load(html)
      chai.expect(errors).to.eql([])
      const cell = $('table.header').children('tbody').children('tr').children('td').first()
      chai.expect(cell.attr('style')).not.to.include('mso-para-margin-left')
    }))
  })

  it('allows raw markup inside either slot', async () => {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section>
            <mj-section-header><mj-raw><tr><td>Raw header</td></tr></mj-raw></mj-section-header>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer><mj-raw><tr><td>Raw footer</td></tr></mj-raw></mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('Raw header')
    chai.expect(html).to.include('Raw footer')
  })

  it('validates duplicate slots and slot placement', async () => {
    const { errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-header><mj-text>Late header</mj-text></mj-section-header>
            <mj-section-footer><mj-text>Footer</mj-text></mj-section-footer>
            <mj-column><mj-text>Late column</mj-text></mj-column>
            <mj-section-footer><mj-text>Duplicate footer</mj-text></mj-section-footer>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors.map(({ message }) => message)).to.include.members([
      'mj-section-header must be placed before all columns and groups',
      'mj-section-footer must be placed after all columns and groups',
      'Only one mj-section-footer is allowed inside mj-section',
    ])
  })

  it('reports one placement error for a header after both a column and footer', async () => {
    const { errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section>
            <mj-column><mj-text>Column</mj-text></mj-column>
            <mj-section-footer><mj-text>Footer</mj-text></mj-section-footer>
            <mj-section-header><mj-text>Late header</mj-text></mj-section-header>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors.map(({ message }) => message)).to.eql([
      'mj-section-header must be placed before all columns and groups',
    ])
  })

  it('reports one footer placement error before multiple columns', async () => {
    const { errors } = await mjml(`
      <mjml>
        <mj-body>
          <mj-section>
            <mj-section-footer><mj-text>Footer</mj-text></mj-section-footer>
            <mj-column><mj-text>Column one</mj-text></mj-column>
            <mj-column><mj-text>Column two</mj-text></mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors.map(({ message }) => message)).to.eql([
      'mj-section-footer must be placed after all columns and groups',
    ])
  })

  it('renders each child once when header and footer slots are misordered', async () => {
    const { html, errors } = await mjml(`
      <mjml direction="rtl">
        <mj-body>
          <mj-section>
            <mj-section-footer><mj-text>Footer.</mj-text></mj-section-footer>
            <mj-column><mj-text>Column 1.</mj-text></mj-column>
            <mj-column><mj-text>Column 2.</mj-text></mj-column>
            <mj-section-header><mj-text>Header.</mj-text></mj-section-header>
          </mj-section>
        </mj-body>
      </mjml>
    `)

    chai.expect(errors.length).to.be.greaterThan(0)
    ;['Footer.', 'Column 1.', 'Column 2.', 'Header.'].forEach((text) => {
      chai.expect(html.split(text)).to.have.length(2)
    })
  })
})
