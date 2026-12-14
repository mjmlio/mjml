const chai = require('chai')
const mjml = require('../lib')

describe('mj-preview fill-space', function () {
  async function renderPreview(attributes = '') {
    const input = `
      <mjml>
        <mj-head>
          <mj-preview${attributes}>Hello</mj-preview>
        </mj-head>
        <mj-body>
          <mj-section>
            <mj-column>
              <mj-text>Body</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html } = await mjml(input)
    return html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]
  }

  it('does not add filler by default', async function () {
    const preview = await renderPreview()

    chai.expect(preview).to.equal('Hello')
  })

  it('adds filler when enabled explicitly', async function () {
    const preview = await renderPreview(' fill-space="10"')

    chai
      .expect(preview)
      .to.equal(`Hello${' &#847; '.repeat(10)}${' &shy;'.repeat(10)}`)
  })

  it('does not add filler for negative values', async function () {
    const preview = await renderPreview(' fill-space="-1"')

    chai.expect(preview).to.equal('Hello')
  })

  it('clamps fill-space to 200 units', async function () {
    const preview = await renderPreview(' fill-space="1000000"')

    chai
      .expect(preview)
      .to.equal(`Hello${' &#847; '.repeat(200)}${' &shy;'.repeat(200)}`)
  })

  it('reports values above the cap during soft validation while clamping output', async function () {
    const input = `
      <mjml>
        <mj-head><mj-preview fill-space="201">Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
      </mjml>
    `
    const { html, errors } = await mjml(input, { validationLevel: 'soft' })
    const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]
    const previewErrors = errors.filter((error) => error.tagName === 'mj-preview')

    chai.expect(previewErrors).to.have.length(1)
    chai.expect(previewErrors[0].message).to.contain('fill-space')
    chai.expect(previewErrors[0].message).to.contain('from 0 to 200')
    chai.expect(preview).to.equal(`Hello${' &#847; '.repeat(200)}${' &shy;'.repeat(200)}`)
  })

  it('accepts the maximum fill-space value', async function () {
    const input = `
      <mjml>
        <mj-head><mj-preview fill-space="200">Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
      </mjml>
    `
    const { errors } = await mjml(input, { validationLevel: 'soft' })

    chai.expect(errors.filter((error) => error.tagName === 'mj-preview')).to.have.length(0)
  })

  it('throws a validation error for values above the cap in strict mode', async function () {
    const input = `
      <mjml>
        <mj-head><mj-preview fill-space="201">Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section>
      </mjml>
    `
    try {
      await mjml(input, { validationLevel: 'strict' })
    } catch (error) {
      chai.expect(error.errors).to.have.length(1)
      chai.expect(error.errors[0].message).to.contain('fill-space')
      chai.expect(error.errors[0].message).to.contain('from 0 to 200')
      return
    }

    throw new Error('Expected validation to reject fill-space above 200')
  })

  it('keeps fill-space values of 50 unchanged', async function () {
    const preview = await renderPreview(' fill-space="50"')

    chai
      .expect(preview)
      .to.equal(`Hello${' &#847; '.repeat(50)}${' &shy;'.repeat(50)}`)
  })

  it('limits fill-space-unit length to 36 characters', async function () {
    const unit = 'x'.repeat(100)
    const input = `
      <mjml>
        <mj-head><mj-preview fill-space="2" fill-space-unit="${unit}">Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
      </mjml>
    `
    const { html, errors } = await mjml(input, { validationLevel: 'soft' })
    const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]
    const previewErrors = errors.filter((error) => error.tagName === 'mj-preview')

    chai.expect(previewErrors).to.have.length(1)
    chai.expect(previewErrors[0].message).to.contain('fill-space-unit')
    chai.expect(previewErrors[0].message).to.contain('up to 36 characters')
    chai.expect(preview).to.equal(`Hello${` ${'x'.repeat(36)}`.repeat(2)}`)
  })

  it('does not split character references when truncating fill-space-unit', async function () {
    const cases = [
      { unit: '&#847; '.repeat(6), expected: '&#847; '.repeat(5), repeat: 200 },
      { unit: `${'x'.repeat(34)}&#847;`, expected: 'x'.repeat(34) },
      { unit: `${'x'.repeat(33)}&#x34f;`, expected: 'x'.repeat(33) },
      { unit: `${'x'.repeat(33)}&nbsp;`, expected: 'x'.repeat(33) },
      { unit: `${'x'.repeat(33)}&nbsp `, expected: 'x'.repeat(33) },
      { unit: `${'x'.repeat(31)}&amp;extra`, expected: `${'x'.repeat(31)}&amp;` },
      { unit: `${'x'.repeat(35)}& rest`, expected: `${'x'.repeat(35)}&` },
    ]

    await Promise.all(cases.flatMap(({ unit, expected, repeat = 2 }) =>
      ['soft', 'skip'].map(async (validationLevel) => {
        const input = `
          <mjml>
            <mj-head><mj-preview fill-space="${repeat}" fill-space-unit="${unit}">Hello</mj-preview></mj-head>
            <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
          </mjml>
        `
        const { html, errors } = await mjml(input, { validationLevel })
        const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]

        chai.expect(preview).to.equal(`Hello${` ${expected}`.repeat(repeat)}`)
        chai.expect(errors.filter((error) => error.tagName === 'mj-preview'))
          .to.have.length(validationLevel === 'soft' ? 1 : 0)
      }),
    ))
  })

  it('does not split Unicode surrogate pairs when truncating fill-space-unit', async function () {
    const emoji = '\u{1F600}'
    const cases = [
      { unit: `${'x'.repeat(35)}${emoji}`, expected: 'x'.repeat(35) },
      { unit: `${'x'.repeat(34)}${emoji}x`, expected: `${'x'.repeat(34)}${emoji}` },
      { unit: `${'x'.repeat(34)}${emoji}`, expected: `${'x'.repeat(34)}${emoji}`, valid: true },
    ]

    await Promise.all(cases.flatMap(({ unit, expected, valid }) =>
      ['soft', 'skip'].map(async (validationLevel) => {
        const input = `
          <mjml>
            <mj-head><mj-preview fill-space="2" fill-space-unit="${unit}">Hello</mj-preview></mj-head>
            <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
          </mjml>
        `
        const { html, errors } = await mjml(input, { validationLevel })
        const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]

        chai.expect(preview).to.equal(`Hello${` ${expected}`.repeat(2)}`)
        chai.expect(errors.filter((error) => error.tagName === 'mj-preview'))
          .to.have.length(validationLevel === 'soft' && !valid ? 1 : 0)
      }),
    ))
  })

  it('accepts a fill-space-unit at the 36-character limit', async function () {
    const unit = 'x'.repeat(36)
    const input = `
      <mjml>
        <mj-head><mj-preview fill-space-unit="${unit}">Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
      </mjml>
    `
    const { errors } = await mjml(input, { validationLevel: 'soft' })

    chai.expect(errors.filter((error) => error.tagName === 'mj-preview')).to.have.length(0)
  })
})
