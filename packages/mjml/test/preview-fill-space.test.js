const chai = require('chai')
const { load } = require('cheerio')
const mjml = require('../lib')

describe('mj-preview fill-space', function () {
  function wrapPreview(attributes = '') {
    return `
      <mjml>
        <mj-head><mj-preview${attributes}>Hello</mj-preview></mj-head>
        <mj-body><mj-section><mj-column><mj-text>Body</mj-text></mj-column></mj-section></mj-body>
      </mjml>
    `
  }

  async function renderPreview(attributes = '') {
    const { html } = await mjml(wrapPreview(attributes))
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
      .to.equal(`Hello${' &#847;'.repeat(10)}${' &shy;'.repeat(10)}`)
  })

  it('does not add filler for negative values', async function () {
    const preview = await renderPreview(' fill-space="-1"')

    chai.expect(preview).to.equal('Hello')
  })

  it('clamps fill-space to 200 units', async function () {
    const preview = await renderPreview(' fill-space="1000000"')

    chai
      .expect(preview)
      .to.equal(`Hello${' &#847;'.repeat(200)}${' &shy;'.repeat(200)}`)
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
    chai.expect(preview).to.equal(`Hello${' &#847;'.repeat(200)}${' &shy;'.repeat(200)}`)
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
      .to.equal(`Hello${' &#847;'.repeat(50)}${' &shy;'.repeat(50)}`)
  })

  it('preserves valid entity and whitespace units, including the 36-character limit', async function () {
    const units = [
      '&#847; '.repeat(5),
      '&#847;'.repeat(6),
      ' &#x34f; &nbsp; ',
      '&unknown; &another123;',
      '&zwnj;&shy;',
      ' ',
      '',
    ]
    await Promise.all(units.map(async (unit) => {
      const { html, errors } = await mjml(
        wrapPreview(` fill-space="2" fill-space-unit="${unit}"`),
        { validationLevel: 'soft' },
      )
      const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]
      chai.expect(errors.filter((error) => error.tagName === 'mj-preview')).to.have.length(0)
      chai.expect(preview).to.equal(`Hello${` ${unit}`.repeat(2)}`)
    }))
  })

  it('bounds filler to 7,400 characters at the maximum unit length and repeat count', async function () {
    const unit = '&#847;'.repeat(6)
    const preview = await renderPreview(` fill-space="200" fill-space-unit="${unit}"`)

    chai.expect(preview).to.equal(`Hello${` ${unit}`.repeat(200)}`)
    chai.expect(preview.length - 'Hello'.length).to.equal(7400)
  })

  it('falls back to the default unit for invalid or oversized values', async function () {
    const units = [
      `${'&#847;'.repeat(6)} `,
      '&#847;'.repeat(10000),
      '<span style="font-size:0">&#847;</span>',
      'text',
      '&#847',
      '&#xZZ;',
      '&#;',
      '&;',
      '&nbsp; text',
      '&',
    ]

    await Promise.all(units.flatMap((unit) =>
      ['soft', 'skip'].map(async (validationLevel) => {
        const { html, errors } = await mjml(
          wrapPreview(` fill-space="2" fill-space-unit='${unit}'`),
          { validationLevel },
        )
        const preview = html.match(/<div style="display:none[^>]*>([\s\S]*?)<\/div>/)[1]
        const previewErrors = errors.filter((error) => error.tagName === 'mj-preview')
        chai.expect(preview).to.equal(`Hello${' &#847;'.repeat(2)}${' &shy;'.repeat(2)}`)
        chai.expect(previewErrors).to.have.length(validationLevel === 'soft' ? 1 : 0)
        if (validationLevel === 'soft') {
          chai.expect(previewErrors[0].message).to.contain('fill-space-unit')
          chai.expect(previewErrors[0].message).to.contain('up to 36 characters')
        }
        const $ = load(html)
        chai.expect($('div[style^="display:none"]').text()).not.to.contain('Body')
        chai.expect($('body').text()).to.contain('Body')
      }),
    ))
  })

  it('rejects invalid units in strict validation mode', async function () {
    try {
      await mjml(wrapPreview(' fill-space="2" fill-space-unit="text"'), { validationLevel: 'strict' })
    } catch (error) {
      chai.expect(error.errors).to.have.length(1)
      chai.expect(error.errors[0].message).to.contain('fill-space-unit')
      return
    }

    throw new Error('Expected validation to reject the invalid fill-space-unit')
  })
})
