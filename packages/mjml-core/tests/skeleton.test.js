const chai = require('chai')
const { load } = require('cheerio')
const skeleton = require('../lib/helpers/skeleton')

describe('skeleton', () => {
  // The conditional style tag for Outlook does not get parsed by cheerio,
  // so each outputStyleCount excludes it
  const testValues = [
    {
      options: {},
      outputStyleCount: 1,
    },
    {
      options: {
        componentsHeadStyle: [
          () => '.custom-component-1 .custom-child { background: red; }',
        ],
      },
      outputStyleCount: 2,
    },
    {
      options: {
        headStyle: {
          'custom-component': () =>
            '.custom-component .custom-child { background: orange; }',
        },
      },
      outputStyleCount: 2,
    },
    {
      options: {
        componentsHeadStyle: [
          () => '.custom-component-1 .custom-child { background: yellow; }',
        ],
        headStyle: {
          'custom-component': () =>
            '.custom-component .custom-child { background: green; }',
        },
      },
      outputStyleCount: 2,
    },
    {
      options: {
        style: ['#title { background: blue; }'],
      },
      outputStyleCount: 2,
    },
    {
      options: {
        componentsHeadStyle: [
          () => '.custom-component-1 .custom-child { background: purple; }',
        ],
        headStyle: {
          'custom-component': () =>
            '.custom-component .custom-child { background: black; }',
        },
        style: [() => '#title { background: white; }'],
      },
      outputStyleCount: 3,
    },
  ]

  testValues.forEach(({ options, outputStyleCount }, index) => {
    it(`renders expected <style> tag count (case ${index + 1})`, () => {
      const $ = load(skeleton(options))

      chai
        .expect($('head style').get().length, 'Unexpected number of style tags')
        .to.equal(outputStyleCount)
    })
  })

  it('omits amp4email attribute on <html> by default', () => {
    const html = skeleton({})
    chai.expect(html).to.not.include('amp4email')
    chai.expect(html).to.not.include('⚡4email')
  })

  it('adds amp4email attribute on <html> when enabled', () => {
    const html = skeleton({ amp4email: true })
    chai.expect(html).to.include('<html amp4email ')
  })

  it('adds ⚡4email attribute on <html> when set to ⚡4email', () => {
    const html = skeleton({ amp4email: '⚡4email' })
    chai.expect(html).to.include('<html ⚡4email ')
  })
})
