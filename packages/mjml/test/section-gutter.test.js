const chai = require('chai')
const { load } = require('cheerio')
const mjml = require('../lib')

const percentageLayout = (html, selector, desktop = false) => {
  const $ = load(html)
  return $(selector).children('div').toArray().map((element) => {
    const classes = $(element).attr('class').split(' ')
    let style = $(element).attr('style')
    if (desktop) {
      const widthClass = classes.find((name) => /^mj-(column|group)-per-/.test(name))
      const paddingClass = classes.find((name) => /^mj-(column|group)-gutter-/.test(name))
      style = html.match(new RegExp(`\\.${widthClass}[^{}]*\\{([^}]+)\\}`))[1] +
        html.match(new RegExp(`\\.${paddingClass}[^{}]*\\{([^}]+)\\}`))[1]
    }
    const width = style.match(/(?:^|[;\s])width:\s*([\d.]+)%/)[1]
    const padding = style.match(/padding:\s*([\d.% ]+)/)[1].trim().split(' ')
    const values = [width, padding[1].slice(0, -1), padding[3].slice(0, -1)]
    values.forEach((value) => chai.expect(value).to.match(/^\d+(?:\.\d{1,2})?$/))
    return values.map((value) => Math.round(parseFloat(value) * 100))
  })
}

describe('mj-section gutter', function () {
  it('fits image and image-cell widths within Outlook gutter cells', async function () {
    const cases = [
      { gutter: '20px', direction: 'ltr', grouped: false },
      { gutter: '20px', direction: 'ltr', grouped: false, widths: ['200px', '400px'] },
      { gutter: '15px', direction: 'rtl', grouped: false },
      { gutter: '2.1%', direction: 'ltr', grouped: true },
      { gutter: '15px', direction: 'rtl', grouped: true, adjacent: true },
      { gutter: '20px', direction: 'ltr', grouped: true, adjacent: true, widths: ['35%', '65%', '300px'] },
    ]

    await Promise.all(cases.map(async ({ gutter, direction, grouped, adjacent, widths = [] }) => {
      const image = '<mj-image padding="0" width="400px" fluid-on-mobile="true" href="https://example.com" src="https://example.com/image.png" />'
      const column = (index) => `<mj-column${widths[index] ? ` width="${widths[index]}"` : ''}>${image}</mj-column>`
      const group = `<mj-group direction="${direction}">${column(0)}${column(1)}</mj-group>`
      const children = grouped ? group + (adjacent ? column(2) : '') : column(0) + column(1)
      const { html, errors } = await mjml(`
        <mjml><mj-body><mj-section gutter="${gutter}" direction="${direction}">
          ${children}
        </mj-section></mj-body></mjml>
      `)
      chai.expect(errors).to.eql([])
      const cells = Array.from(html.matchAll(
        /<td (?:class="" )?style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
      )).map((match) => ({
        width: Number(match[1]),
        right: Number(match[2]),
        left: Number(match[3]),
      }))
      const $ = load(html)
      const images = $('img').toArray()
      chai.expect(html.match(/<img\b/g)).to.have.lengthOf(images.length)
      chai.expect(images).to.have.lengthOf(cells.length)
      chai.expect(cells).to.have.lengthOf(adjacent ? 3 : 2)
      images.forEach((imageElement, index) => {
        const available = cells[index].width - cells[index].left - cells[index].right
        const image = $(imageElement)
        chai.expect(Number(image.attr('width'))).to.equal(available)
        chai.expect(image.closest('td').attr('style')).to.include(`width:${available}px;`)
        chai.expect(image.closest('td').attr('class')).to.include('mj-full-width-mobile')
        chai.expect(image.closest('table').attr('class')).to.include('mj-full-width-mobile')
        chai.expect(image.parent('a').attr('href')).to.equal('https://example.com')
      })
      chai.expect(html).to.include('table.mj-full-width-mobile { width: 100% !important; }')
    }))
  })

  it('preserves smaller image widths and accounts for column and image padding and borders', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="20px">
        <mj-column padding="10px" border="2px solid black" inner-border="3px solid black">
          <mj-image width="400px" padding="0 5px" border="1px solid black" src="https://example.com/large.png" />
          <mj-image width="100px" padding="0" src="https://example.com/small.png" />
        </mj-column>
        <mj-column />
      </mj-section></mj-body></mjml>
    `)
    chai.expect(errors).to.eql([])
    const $ = load(html)
    const large = $('img[src="https://example.com/large.png"]')
    const small = $('img[src="https://example.com/small.png"]')
    chai.expect(large.attr('width')).to.equal('248')
    chai.expect(large.closest('td').attr('style')).to.include('width:248px;')
    chai.expect(small.attr('width')).to.equal('100')
    chai.expect(small.closest('td').attr('style')).to.include('width:100px;')
  })

  it('does not change image sizing without a section gutter', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section>
        <mj-column><mj-image padding="0" width="400px" src="https://example.com/image.png" /></mj-column>
        <mj-column />
      </mj-section></mj-body></mjml>
    `)
    chai.expect(errors).to.eql([])
    const $ = load(html)
    const image = $('img')
    chai.expect(image).to.have.lengthOf(1)
    chai.expect(image.attr('width')).to.equal('300')
    chai.expect(image.closest('td').attr('style')).to.include('width:300px;')
  })

  it('uses the rounded pixel gutter for Outlook content widths', async function () {
    await Promise.all([
      { gutter: '2.1%', direction: 'ltr', grouped: false, gap: 13 },
      { gutter: '2.1%', direction: 'rtl', grouped: true, gap: 13 },
      { gutter: '2.05%', direction: 'rtl', grouped: false, gap: 12 },
      { gutter: '2.05%', direction: 'ltr', grouped: true, gap: 12 },
    ].map(async ({ gutter, direction, grouped, gap }) => {
      const columns = '<mj-column /><mj-column /><mj-column />'
      const children = grouped ? `<mj-group direction="${direction}">${columns}</mj-group>` : columns
      const { html, errors } = await mjml(`
        <mjml><mj-body><mj-section gutter="${gutter}" direction="${direction}">
          ${children}
        </mj-section></mj-body></mjml>
      `)
      chai.expect(errors).to.eql([])
      const cells = Array.from(html.matchAll(
        /<td (?:class="" )?style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
      ), ([, width, right, left]) => ({
        width: Number(width),
        right: Number(right),
        left: Number(left),
      }))
      chai.expect(cells).to.have.lengthOf(3)
      const visualCells = direction === 'rtl' ? cells.reverse() : cells
      visualCells.slice(0, -1).forEach((cell, index) => {
        chai.expect(cell.right + visualCells[index + 1].left).to.equal(gap)
      })
      chai.expect(visualCells.reduce((sum, cell) => sum + cell.width, 0)).to.equal(600)
      const contentWidths = visualCells.map((cell) => cell.width - cell.left - cell.right)
      chai.expect(Math.max(...contentWidths) - Math.min(...contentWidths)).to.be.at.most(1)
    }))
  })

  it('keeps Outlook group gutters and total cell widths balanced after pixel rounding', async function () {
    await Promise.all([
      { gutter: '15px', direction: 'ltr' },
      { gutter: '2.5%', direction: 'rtl' },
    ].map(async ({ gutter, direction }) => {
      const { html, errors } = await mjml(`
        <mjml><mj-body><mj-section gutter="${gutter}">
          <mj-group direction="${direction}">
            <mj-column /><mj-column /><mj-column /><mj-column />
          </mj-group>
        </mj-section></mj-body></mjml>
      `)
      chai.expect(errors).to.eql([])
      const cells = Array.from(html.matchAll(
        /<td style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
      ), ([, width, right, left]) => ({
        width: Number(width),
        right: Number(right),
        left: Number(left),
      }))
      chai.expect(cells).to.have.lengthOf(4)
      const visualCells = direction === 'rtl' ? cells.reverse() : cells
      visualCells.slice(0, -1).forEach((cell, index) => {
        chai.expect(cell.right + visualCells[index + 1].left).to.equal(15)
      })
      chai.expect(visualCells.reduce((sum, cell) => sum + cell.width, 0)).to.equal(600)
      const contentWidths = visualCells.map((cell) => cell.width - cell.left - cell.right)
      chai.expect(Math.max(...contentWidths) - Math.min(...contentWidths)).to.be.at.most(1)
    }))
  })

  it('accounts for rounded group padding in first-position Outlook child widths', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="15px">
        <mj-group css-class="leading-group">
          <mj-column /><mj-column />
        </mj-group>
        <mj-column />
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    const outerMatch = html.match(
      /leading-group-outlook" style="[^"]*width:(\d+)px[^"]*padding:0px (\d+)px 0px (\d+)px;/,
    )
    const childMatches = Array.from(html.matchAll(
      /<td style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
    ))
    const childCells = childMatches.map((match) => ({
      width: Number(match[1]),
      right: Number(match[2]),
      left: Number(match[3]),
    }))

    chai.expect(outerMatch).to.not.equal(null)
    chai.expect(Number(outerMatch[1])).to.equal(300)
    chai.expect(Number(outerMatch[2])).to.equal(8)
    chai.expect(childCells).to.have.lengthOf(2)
    chai.expect(childCells[0].width + childCells[1].width).to.equal(292)
    chai.expect(childCells[0].right + childCells[1].left).to.equal(15)
  })

  it('uses the rounded Outlook inner budget for mixed-width grouped columns', async function () {
    const layouts = [
      {
        name: 'percentage',
        columns: '<mj-column width="20%" /><mj-column width="30%" /><mj-column width="50%" />',
        leading: [58, 88, 146],
        trailing: [59, 88, 146],
      },
      {
        name: 'pixel',
        columns: '<mj-column width="60px" /><mj-column width="90px" /><mj-column width="150px" />',
        leading: [58, 88, 146],
        trailing: [59, 88, 146],
      },
    ]

    await Promise.all(layouts.flatMap((layout) =>
      ['ltr', 'rtl'].flatMap((direction) =>
        ['leading', 'trailing'].map(async (position) => {
          const group = `<mj-group css-class="mixed-group">${layout.columns}</mj-group>`
          const column = '<mj-column />'
          const children = position === 'leading'
            ? `${group}${column}`
            : `${column}${group}`
          const { html, errors } = await mjml(`
            <mjml><mj-body><mj-section gutter="15px" direction="${direction}">
              ${children}
            </mj-section></mj-body></mjml>
          `)

          chai.expect(errors).to.eql([])
          const childMatches = Array.from(html.matchAll(
            /<td style="vertical-align:top;width:(\d+)px;padding:[^"]+"/g,
          ))
          const childWidths = childMatches.map((match) => Number(match[1]))
          const groupedWidths = position === 'leading'
            ? childWidths.slice(0, 3)
            : childWidths.slice(-3)
          const innerWidth = position === 'leading' ? 292 : 293

          chai.expect(groupedWidths).to.eql(layout[position])
          chai.expect(groupedWidths.reduce((sum, width) => sum + width, 0))
            .to.equal(innerWidth)
        }),
      ),
    ))
  })

  it('rounds mixed section slots together without filling unused space', async function () {
    const cases = [
      { widths: ['20%', '70%', '10%'], box: 601 },
      { widths: ['25%', '50%'], box: 601 },
      { widths: ['120px', '30%', '50%'], box: 601 },
      { widths: ['20%', '70%', '10%'], box: 579, section: 'padding="0 10px" border="1px solid black"' },
    ]

    await Promise.all(cases.flatMap(({ widths, box, section = '' }) =>
      ['ltr', 'rtl'].map(async (direction) => {
        const columns = widths.map((width) => `<mj-column width="${width}" />`).join('')
        const { html, errors } = await mjml(`
          <mjml><mj-body width="601px"><mj-section gutter="20px" direction="${direction}" ${section}>
            ${columns}
          </mj-section></mj-body></mjml>
        `)
        chai.expect(errors).to.eql([])
        const cells = Array.from(html.matchAll(
          /<td class="" style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
        )).map((match) => ({
          width: Number(match[1]),
          right: Number(match[2]),
          left: Number(match[3]),
        }))
        const exact = widths.map((width) => width.endsWith('%')
          ? (box * parseFloat(width)) / 100
          : parseFloat(width))
        chai.expect(cells).to.have.lengthOf(widths.length)
        chai.expect(cells.reduce((sum, cell) => sum + cell.width, 0))
          .to.equal(Math.round(exact.reduce((sum, width) => sum + width, 0)))
        cells.forEach((cell, index) => {
          chai.expect(Math.abs(cell.width - exact[index])).to.be.lessThan(1)
        })
        const visual = direction === 'rtl' ? cells.slice().reverse() : cells
        visual.slice(0, -1).forEach((cell, index) => {
          chai.expect(cell.right + visual[index + 1].left).to.equal(20)
        })
      }),
    ))
  })

  it('preserves declared group slot totals and their rounded parent budget', async function () {
    const layouts = [
      { widths: ['25%', '50%'] },
      { widths: ['20%', '30%', '50%'] },
      { widths: ['60px', '90px', '150px'] },
      { widths: ['25%', '150px'] },
      { widths: ['100px', '150px', '250px'] },
    ]
    await Promise.all(layouts.flatMap(({ widths }) =>
      ['ltr', 'rtl'].flatMap((direction) =>
        ['leading', 'trailing'].flatMap((position) =>
          [{ gutter: '15px', gap: 15 }, { gutter: '2.1%', gap: 6 }].map(async ({ gutter, gap }) => {
            const columns = widths.map((width) => `<mj-column width="${width}" />`).join(
              '<mj-raw><!-- marker --></mj-raw>',
            )
            const group = `<mj-group css-class="budget-group" direction="${direction}">${columns}</mj-group>`
            const other = '<mj-column css-class="budget-other" />'
            const children = position === 'leading' ? group + other : other + group
            const { html, errors } = await mjml(`
              <mjml><mj-body width="601px"><mj-section gutter="${gutter}" direction="${direction}">
                ${children}
              </mj-section></mj-body></mjml>
            `)
            chai.expect(errors).to.eql([])
            const outer = html.match(
              /class="budget-group-outlook" style="[^"]*width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/,
            )
            const otherCell = html.match(
              /class="budget-other-outlook" style="[^"]*width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;/,
            )
            chai.expect(outer).to.not.equal(null)
            chai.expect(otherCell).to.not.equal(null)
            const outerWidth = Number(outer[1])
            const innerWidth = outerWidth - Number(outer[2]) - Number(outer[3])
            chai.expect(outerWidth + Number(otherCell[1])).to.equal(601)
            const sectionCells = [
              { right: Number(outer[2]), left: Number(outer[3]) },
              { right: Number(otherCell[2]), left: Number(otherCell[3]) },
            ]
            if (position === 'trailing') sectionCells.reverse()
            if (direction === 'rtl') sectionCells.reverse()
            chai.expect(sectionCells[0].right + sectionCells[1].left)
              .to.equal(gutter === '15px' ? 15 : 13)
            const cells = Array.from(html.matchAll(
              /<td style="vertical-align:top;width:(\d+)px;padding:0px (\d+)px 0px (\d+)px;"/g,
            )).map((match) => ({
              width: Number(match[1]),
              right: Number(match[2]),
              left: Number(match[3]),
            }))
            const exact = widths.map((width) => width.endsWith('%')
              ? (innerWidth * parseFloat(width)) / 100
              : (innerWidth * parseFloat(width)) / 300)
            chai.expect(cells).to.have.lengthOf(widths.length)
            chai.expect(cells.reduce((sum, cell) => sum + cell.width, 0))
              .to.equal(Math.round(exact.reduce((sum, width) => sum + width, 0)))
            cells.forEach((cell, index) => {
              chai.expect(Math.abs(cell.width - exact[index])).to.be.lessThan(1)
            })
            const visual = direction === 'rtl' ? cells.slice().reverse() : cells
            visual.slice(0, -1).forEach((cell, index) => {
              chai.expect(cell.right + visual[index + 1].left).to.equal(gap)
            })
          }),
        ),
      ),
    ))
  })

  it('shares rounded section slots with multiple groups and their Outlook children', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body width="601px"><mj-section gutter="20px">
        <mj-column width="20%" css-class="first-slot" />
        <mj-group width="70%" css-class="middle-slot">
          <mj-column width="25%" /><mj-column width="50%" />
        </mj-group>
        <mj-group width="10%" css-class="last-slot"><mj-column /></mj-group>
      </mj-section></mj-body></mjml>
    `)
    chai.expect(errors).to.eql([])
    const widths = ['first', 'middle', 'last'].map((name) => {
      const match = html.match(new RegExp(
        `class="${name}-slot-outlook" style="[^"]*width:(\\d+)px;padding:0px (\\d+)px 0px (\\d+)px;`,
      ))
      chai.expect(match).to.not.equal(null)
      return { width: Number(match[1]), right: Number(match[2]), left: Number(match[3]) }
    })
    chai.expect(widths.map((cell) => cell.width)).to.eql([120, 421, 60])
    chai.expect(widths.reduce((sum, cell) => sum + cell.width, 0)).to.equal(601)
    chai.expect(widths[0].right + widths[1].left).to.equal(20)
    chai.expect(widths[1].right + widths[2].left).to.equal(20)
    const children = Array.from(html.matchAll(
      /<td style="vertical-align:top;width:(\d+)px;padding:0px \d+px 0px \d+px;"/g,
    )).map((match) => Number(match[1]))
    chai.expect(children).to.eql([100, 201, 50])
  })

  it('uses resolved class widths when allocating grouped Outlook slots', async function () {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-head><mj-attributes><mj-class name="quarter" width="25%" /></mj-attributes></mj-head>
        <mj-body><mj-section gutter="20px"><mj-group>
          <mj-column mj-class="quarter" /><mj-column width="50%" />
        </mj-group></mj-section></mj-body>
      </mjml>
    `)
    chai.expect(errors).to.eql([])
    const widths = Array.from(html.matchAll(
      /<td style="vertical-align:top;width:(\d+)px;padding:[^"]+"/g,
    )).map((match) => Number(match[1]))
    chai.expect(widths).to.eql([150, 300])
  })

  it('ignores raw elements when calculating grouped gutters and Outlook widths', async function () {
    const raw = '<mj-raw><!-- group marker --></mj-raw>'
    const cases = [
      { columns: ['<mj-column />', '<mj-column />'], direction: 'ltr' },
      { columns: ['<mj-column />', '<mj-column />', '<mj-column />'], direction: 'rtl' },
      {
        columns: ['<mj-column width="20%" />', '<mj-column width="30%" />', '<mj-column width="50%" />'],
        direction: 'rtl',
      },
    ]

    await Promise.all(cases.map(async ({ columns, direction }) => {
      const render = async (children) => mjml(`
        <mjml><mj-body><mj-section gutter="20px">
          <mj-group css-class="raw-test" direction="${direction}">${children}</mj-group>
        </mj-section></mj-body></mjml>
      `)
      const [baseline, withRaw] = await Promise.all([
        render(columns.join('')),
        render(`${raw}${columns.join(raw)}${raw}`),
      ])
      chai.expect(baseline.errors).to.eql([])
      chai.expect(withRaw.errors).to.eql([])
      chai.expect(withRaw.html).to.include('<!-- group marker -->')

      const groupColumns = (html) => {
        const $ = load(html)
        return $('.raw-test').children('div').toArray().map((element) => ({
          class: $(element).attr('class'),
          style: $(element).attr('style'),
        }))
      }
      const outlookCells = (html) =>
        html.match(/<td style="vertical-align:top;width:[^"]*"/g)

      chai.expect(groupColumns(withRaw.html)).to.eql(groupColumns(baseline.html))
      chai.expect(outlookCells(withRaw.html)).to.eql(outlookCells(baseline.html))
      const layout = percentageLayout(withRaw.html, '.raw-test')
      chai.expect(layout.flat().reduce((sum, value) => sum + value, 0)).to.be.at.most(10000)
    }))
  })

  it('prevents client rounding from overflowing grouped columns while preserving equal widths', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px"><mj-column /><mj-group css-class="rounding-group">
          <mj-column /><mj-column /><mj-column />
        </mj-group></mj-section>
        <mj-section gutter="23px"><mj-group css-class="seven-columns" direction="rtl">
          <mj-column /><mj-column /><mj-column /><mj-column /><mj-column /><mj-column /><mj-column />
        </mj-group></mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    const threeColumns = percentageLayout(html, '.rounding-group')
    chai.expect(threeColumns.map(([width]) => width)).to.eql([2873, 2873, 2873])
    chai.expect(threeColumns.flat().reduce((sum, value) => sum + value, 0)).to.equal(9999)
    const sevenColumns = percentageLayout(html, '.seven-columns')
    chai.expect(new Set(sevenColumns.map(([width]) => width)).size).to.equal(1)
    chai.expect(sevenColumns.flat().reduce((sum, value) => sum + value, 0)).to.be.at.most(10000)
  })

  it('keeps rounded desktop widths and gutters within 100% for equal and mixed section layouts', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px" css-class="equal-row"><mj-column /><mj-column /><mj-column /></mj-section>
        <mj-section gutter="20px" css-class="mixed-row"><mj-column width="20%" /><mj-column width="30%" /><mj-column width="50%" /></mj-section>
        <mj-section gutter="20px" css-class="group-row"><mj-column /><mj-group><mj-column /><mj-column /></mj-group></mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    const rows = ['equal-row', 'mixed-row', 'group-row'].map((name) =>
      percentageLayout(html, `.${name} > table > tbody > tr > td`, true))
    rows.forEach((row) => {
      chai.expect(row.flat().reduce((sum, value) => sum + value, 0)).to.be.at.most(10000)
    })
    chai.expect(new Set(rows[0].map(([width]) => width)).size).to.equal(1)
    const mixedBoundary = rows[1].slice(0, 2).flat().reduce((sum, value) => sum + value, 0)
    chai.expect(mixedBoundary).to.equal(5000)
    chai.expect(rows[2][0].reduce((sum, value) => sum + value, 0)).to.equal(5000)
  })

  it('centres mixed-width and column/group boundaries at the same halfway point', async function () {
    const column = '<mj-column />'
    const group = '<mj-group><mj-column /><mj-column /><mj-column /></mj-group>'
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px"><mj-column width="20%" /><mj-column width="30%" /><mj-column width="50%" /></mj-section>
        <mj-section gutter="20px">${column}${group}</mj-section>
        <mj-section gutter="20px">${group}${column}</mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('.mj-column-per-18-33 { width:18.33% !important; max-width: 18.33%; }')
    chai.expect(html).to.include('.mj-column-per-26-66 { width:26.66% !important; max-width: 26.66%; }')
    chai.expect(html).to.match(/\.mj-column-per-48-33[^{}]*\{ width:48\.33% !important; max-width: 48\.33%; \}/)
    chai.expect(html).to.match(/\.mj-group-per-48-33[^{}]*\{ width:48\.33% !important; max-width: 48\.33%; \}/)
    chai.expect(html).to.include('width:120px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:180px;padding:0px 10px 0px 10px;')
    chai.expect(html).to.include('width:300px;padding:0px 0px 0px 10px;')
    chai.expect(html).to.include('width:300px;padding:0px 10px 0px 0px;')
  })

  it('balances Outlook cell widths around gutters while keeping content widths equal', async function () {
    const columns = '<mj-column /><mj-column /><mj-column />'
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px" padding="30px" border="10px solid black">${columns}</mj-section>
        <mj-section gutter="20px" padding="30px">${columns}</mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:170px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:180px;padding:0px 10px 0px 10px;')
    chai.expect(html).to.include('width:170px;padding:0px 0px 0px 10px;')
    chai.expect(html).to.include('width:177px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:187px;padding:0px 10px 0px 10px;')
    chai.expect(html).to.include('width:176px;padding:0px 0px 0px 10px;')
  })

  it('preserves mixed column widths and RTL gutter padding in Outlook', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="20px" direction="rtl">
        <mj-column width="20%" /><mj-column width="30%" /><mj-column width="50%" />
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:120px;padding:0px 0px 0px 10px;')
    chai.expect(html).to.include('width:180px;padding:0px 10px 0px 10px;')
    chai.expect(html).to.include('width:300px;padding:0px 10px 0px 0px;')
  })

  it('balances odd Outlook gutters for pixel-width columns', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="15px">
        <mj-column width="200px" /><mj-column width="200px" /><mj-column width="200px" />
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:198px;padding:0px 8px 0px 0px;')
    chai.expect(html).to.include('width:205px;padding:0px 8px 0px 7px;')
    chai.expect(html).to.include('width:197px;padding:0px 0px 0px 7px;')
  })

  it('uses the full gutter between a column and a group in both orders', async function () {
    const column = '<mj-column><mj-text>Outside</mj-text></mj-column>'
    const group = '<mj-group><mj-column><mj-text>One</mj-text></mj-column><mj-column><mj-text>Two</mj-text></mj-column></mj-group>'
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px">${column}${group}</mj-section>
        <mj-section gutter="20px">${group}${column}</mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:100%;padding:0% 0% 6.9% 0%;')
    chai.expect(html).to.include('width:100%;padding:6.9% 0% 0% 0%;')
    chai.expect(html).to.not.include('box-sizing:')
    chai.expect(html).to.not.include('style="table-layout:fixed;"')
    chai.expect(html).to.match(/\.mj-column-gutter-2-1-per-3-333333-group-01[^{}]*\{ padding: 0% 1\.67% 0% 0% !important; \}/)
    chai.expect(html).to.match(/\.mj-column-gutter-2-2-per-3-333333-group-10[^{}]*\{ padding: 0% 0% 0% 1\.67% !important; \}/)
    chai.expect(html).to.include('width:300px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:300px;padding:0px 0px 0px 10px;')
    chai.expect(html).to.include('width:145px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:145px;padding:0px 0px 0px 10px;')
  })

  it('matches each adjacent group gutter on mobile using its declared width', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="18px">
        <mj-group width="25%"><mj-column /><mj-column /></mj-group>
        <mj-column />
        <mj-group width="300px"><mj-column /><mj-column /></mj-group>
      </mj-section><mj-section gutter="4%">
        <mj-group width="25%"><mj-column /><mj-column /></mj-group>
        <mj-column />
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:100%;padding:12.77% 0% 6.19% 0%;')
    chai.expect(html).to.include('width:100%;padding:4% 0% 0% 0%;')
    chai.expect(html).to.include('padding:0% 6.38% 0% 0%;')
    chai.expect(html).to.include('padding:0% 3.09% 0% 0%;')
    chai.expect(html).to.include('padding:0% 2% 0% 0%;')
  })

  it('uses the group inner width when matching its mobile gutter', async function () {
    const { html, errors } = await mjml(`
      <mjml>
        <mj-head><mj-attributes><mj-all padding="10px" /></mj-attributes></mj-head>
        <mj-body><mj-section gutter="20px">
          <mj-column /><mj-group><mj-column /><mj-column /></mj-group>
        </mj-section></mj-body>
      </mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:100%;padding:0% 0% 7.69% 0%;')
    chai.expect(html).to.include('padding:0% 3.85% 0% 0%;')
  })

  it('preserves fractional gutter parsing and raw positions outside groups', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="15.5px">
        <mj-column /><mj-raw><!-- raw --></mj-raw><mj-column />
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('.mj-column-per-48-33 { width:48.33% !important; max-width: 48.33%; }')
    chai.expect(html).to.include('.mj-column-gutter-3-1-per-2-5 { padding: 0% 1.25% 0% 0% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-3-per-2-5 { padding: 0% 0% 0% 1.25% !important; }')
  })

  it('distributes gutters across three grouped columns and mobile standalone columns', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="15px">
        <mj-column><mj-text>Outside</mj-text></mj-column>
        <mj-group direction="rtl">
          <mj-column><mj-text>One</mj-text></mj-column>
          <mj-column><mj-text>Two</mj-text></mj-column>
          <mj-column><mj-text>Three</mj-text></mj-column>
        </mj-group>
      </mj-section><mj-section gutter="15px">
        <mj-column><mj-text>First</mj-text></mj-column>
        <mj-column><mj-text>Last</mj-text></mj-column>
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:100%;padding:0% 0% 1.25% 0%;')
    chai.expect(html).to.include('width:29.91%;padding:0% 0% 0% 3.42%;')
    chai.expect(html).to.include('width:29.91%;padding:0% 1.71% 0% 1.71%;')
    chai.expect(html).to.include('width:29.91%;padding:0% 3.42% 0% 0%;')
    chai.expect(html).to.include('width:98px;padding:0px 0px 0px 10px;')
    chai.expect(html).to.include('width:98px;padding:0px 5px 0px 5px;')
  })

  it('mirrors group boundaries in RTL sections and separates neighboring rules', async function () {
    const column = '<mj-column><mj-text>Outside</mj-text></mj-column>'
    const group = '<mj-group><mj-column><mj-text>Inside</mj-text></mj-column></mj-group>'
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="20px" direction="rtl">${column}${column}${group}</mj-section>
        <mj-section gutter="20px" direction="rtl">${group}${column}${column}</mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.match(/\.mj-column-gutter-3-2-per-3-333333-rtl-group-01[^{}]*\{ padding: 0% 1\.67% 0% 1\.67% !important; \}/)
    chai.expect(html).to.match(/\.mj-column-gutter-3-2-per-3-333333-rtl-group-10[^{}]*\{ padding: 0% 1\.67% 0% 1\.67% !important; \}/)
    chai.expect(html).to.include('width:200px;padding:0px 10px 0px 10px;')
  })

  it('converts percentage group gutters to pixels in Outlook cells', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="4%">
        <mj-group><mj-column /><mj-column /></mj-group>
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:300px;padding:0px 12px 0px 0px;')
    chai.expect(html).to.include('width:300px;padding:0px 0px 0px 12px;')
  })

  it('keeps grouped pixel-width columns responsive when the gutter is in pixels', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body><mj-section gutter="20px">
        <mj-column />
        <mj-group><mj-column width="150px" /><mj-column width="150px" /></mj-group>
      </mj-section></mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('width:46.55%;padding:0% 3.45% 0% 0%;')
    chai.expect(html).to.include('width:46.55%;padding:0% 0% 0% 3.45%;')
    chai.expect(html).to.include('width:145px;padding:0px 10px 0px 0px;')
    chai.expect(html).to.include('width:145px;padding:0px 0px 0px 10px;')
  })

  it('reduces explicit column widths by half of the group boundary gutter', async function () {
    const { html, errors } = await mjml(`
      <mjml><mj-body>
        <mj-section gutter="4%"><mj-group><mj-column /></mj-group><mj-column width="30%" /></mj-section>
        <mj-section gutter="4%"><mj-group><mj-column /></mj-group><mj-column width="40%" /></mj-section>
      </mj-body></mjml>
    `)

    chai.expect(errors).to.eql([])
    chai.expect(html).to.include('.mj-column-per-28 { width:28% !important; max-width: 28%; }')
    chai.expect(html).to.include('.mj-column-per-38 { width:38% !important; max-width: 38%; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-per-4-group-10 { padding: 0% 0% 0% 2% !important; }')
  })

  it('should render gutter classes from mj-section and adjust desktop widths', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="4%">
            <mj-column>
              <mj-text>Left</mj-text>
            </mj-column>
            <mj-column>
              <mj-text>Right</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'section-level gutter should not produce validation errors').to.eql([])
    chai.expect(html).to.include('.mj-column-per-48 { width:48% !important; max-width: 48%; }')
    chai.expect(html).to.include('.mj-column-gutter-2-1-per-4 { padding: 0% 2% 0% 0% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-per-4 { padding: 0% 0% 0% 2% !important; }')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-1-per-4 mj-outlook-group-fix"')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-2-per-4 mj-outlook-group-fix"')
  })

  it('should keep rtl gutter rules isolated from ltr section gutter rules', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="4%">
            <mj-column>
              <mj-text>Left</mj-text>
            </mj-column>
            <mj-column>
              <mj-text>Right</mj-text>
            </mj-column>
          </mj-section>
          <mj-section gutter="4%">
            <mj-group direction="rtl">
              <mj-column>
                <mj-text>Group Left</mj-text>
              </mj-column>
              <mj-column>
                <mj-text>Group Right</mj-text>
              </mj-column>
            </mj-group>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'rtl gutter should not produce validation errors').to.eql([])
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-1-per-4 mj-outlook-group-fix"')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-2-per-4 mj-outlook-group-fix"')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-1-per-4-rtl mj-outlook-group-fix"')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-2-per-4-rtl mj-outlook-group-fix"')
    chai.expect(html).to.include('mj-column-gutter-2-1-per-4-rtl')
    chai.expect(html).to.include('mj-column-gutter-2-2-per-4-rtl')
  })

  it('should not emit group gutter padding media-query rules when gutter is already inline', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="4%" padding="4%">
            <mj-group>
              <mj-column>
                <mj-text>Group Left</mj-text>
              </mj-column>
              <mj-column>
                <mj-text>Group Right</mj-text>
              </mj-column>
            </mj-group>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'group gutter case should not produce validation errors').to.eql([])
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-1-per-4 mj-outlook-group-fix"')
    chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-2-per-4 mj-outlook-group-fix"')
    chai.expect(html).to.include('style="font-size:0px;text-align:left;direction:ltr;display:inline-block;vertical-align:top;width:48%;padding:0% 2% 0% 0%;"')
    chai.expect(html).to.include('style="font-size:0px;text-align:left;direction:ltr;display:inline-block;vertical-align:top;width:48%;padding:0% 0% 0% 2%;"')
    chai.expect(html).to.not.include('.mj-column-gutter-2-1-per-4 { padding: 0% 2% 0% 0% !important; }')
    chai.expect(html).to.not.include('.mj-column-gutter-2-2-per-4 { padding: 0% 0% 0% 2% !important; }')
  })

  describe('advanced combinations', function () {
    it('should support section full-width border padding and rtl direction with gutter', async function () {
      const input = `
        <mjml>
          <mj-body>
            <mj-section full-width="full-width" background-color="#f2f2f2" gutter="4%" padding="4%" border="10px solid black" direction="rtl">
              <mj-column>
                <mj-text>S10-C1</mj-text>
              </mj-column>
              <mj-column>
                <mj-text>S10-C2</mj-text>
              </mj-column>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html, errors } = await mjml(input)

      chai.expect(errors, 'section full-width + border + rtl should not produce errors').to.eql([])
      chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-1-per-4-rtl mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-per-48 mj-column-gutter-2-2-per-4-rtl mj-outlook-group-fix"')
      chai.expect(html).to.include('.mj-column-gutter-2-1-per-4-rtl { padding: 0% 0% 0% 2% !important; }')
      chai.expect(html).to.include('.mj-column-gutter-2-2-per-4-rtl { padding: 0% 2% 0% 0% !important; }')
    })

    it('should apply group direction over section direction for gutter classes', async function () {
      const input = `
        <mjml>
          <mj-body>
            <mj-section background-color="#f2f2f2" gutter="24px" padding="24px" direction="rtl">
              <mj-group direction="ltr">
                <mj-column>
                  <mj-text>S13-G1-C1</mj-text>
                </mj-column>
                <mj-column>
                  <mj-text>S13-G1-C2</mj-text>
                </mj-column>
                <mj-column>
                  <mj-text>S13-G1-C3</mj-text>
                </mj-column>
              </mj-group>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html, errors } = await mjml(input)

      chai.expect(errors, 'group direction override should not produce errors').to.eql([])
      chai.expect(html).to.include('class="mj-column-per-30-43 mj-column-gutter-3-1-per-4-347826-inner mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-per-30-43 mj-column-gutter-3-2-per-4-347826-inner mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-per-30-43 mj-column-gutter-3-3-per-4-347826-inner mj-outlook-group-fix"')
      chai.expect(html).to.not.include('mj-column-gutter-3-1-per-4-347826-rtl')
    })

    it('should keep gutter calculation stable with per-column direction border padding and inner-border', async function () {
      const input = `
        <mjml>
          <mj-body>
            <mj-section background-color="#f2f2f2" gutter="4%" padding="4%">
              <mj-column direction="rtl" border="4px solid #2f855a" padding="20px" inner-border="4px solid #276749">
                <mj-text>A</mj-text>
              </mj-column>
              <mj-column direction="ltr" border="2px dashed #744210" padding="8px" inner-border="3px solid #975a16">
                <mj-text>B</mj-text>
              </mj-column>
              <mj-column direction="rtl" border="1px solid #2c5282" padding="16px" inner-border="2px solid #2b6cb0">
                <mj-text>C</mj-text>
              </mj-column>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html, errors } = await mjml(input)

      chai.expect(errors, 'column-level border/padding/inner-border with gutter should not error').to.eql([])
      chai.expect(html).to.include('class="mj-column-per-30-66 mj-column-gutter-3-1-per-4 mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-per-30-66 mj-column-gutter-3-2-per-4 mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-per-30-66 mj-column-gutter-3-3-per-4 mj-outlook-group-fix"')
    })

    it('should support four-column px widths with percentage gutter and balanced px rounding', async function () {
      const input = `
        <mjml>
          <mj-body>
            <mj-section background-color="#f2f2f2" gutter="2%" padding="4%">
              <mj-column width="120px">
                <mj-text>1</mj-text>
              </mj-column>
              <mj-column width="120px">
                <mj-text>2</mj-text>
              </mj-column>
              <mj-column width="120px">
                <mj-text>3</mj-text>
              </mj-column>
              <mj-column width="120px">
                <mj-text>4</mj-text>
              </mj-column>
            </mj-section>
          </mj-body>
        </mjml>
      `

      const { html, errors } = await mjml(input)

      chai.expect(errors, 'four-column px rounding scenario should not produce errors').to.eql([])
      chai.expect(html).to.include('class="mj-column-px-111 mj-column-gutter-4-1-px-12 mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-px-111 mj-column-gutter-4-2-px-12 mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-px-111 mj-column-gutter-4-3-px-12 mj-outlook-group-fix"')
      chai.expect(html).to.include('class="mj-column-px-111 mj-column-gutter-4-4-px-12 mj-outlook-group-fix"')
      chai.expect(html).to.include('.mj-column-gutter-4-1-px-12 { padding: 0px 6px 0px 0px !important; }')
      chai.expect(html).to.include('mj-column-gutter-4-2-px-12')
      chai.expect(html).to.include('.mj-column-gutter-4-4-px-12 { padding: 0px 0px 0px 6px !important; }')
    })
  })

  it('should render pixel gutter with pixel-width columns', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="20px">
            <mj-column width="250px">
              <mj-text>Left</mj-text>
            </mj-column>
            <mj-column width="250px">
              <mj-text>Right</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'pixel gutter with px columns should not produce validation errors').to.eql([])
    chai.expect(html).to.include('.mj-column-px-240 { width:240px !important; max-width: 240px; }')
    chai.expect(html).to.include('.mj-column-gutter-2-1-px-20 { padding: 0px 10px 0px 0px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-px-20 { padding: 0px 0px 0px 10px !important; }')
  })

  it('should render three-column layout with pixel gutter', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="15px">
            <mj-column>
              <mj-text>One</mj-text>
            </mj-column>
            <mj-column>
              <mj-text>Two</mj-text>
            </mj-column>
            <mj-column>
              <mj-text>Three</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'three-column pixel gutter should not produce validation errors').to.eql([])
    chai.expect(html).to.include('.mj-column-gutter-3-1-per-2-5 { padding: 0% 1.25% 0% 0% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-2-per-2-5 { padding: 0% 1.25% 0% 1.25% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-3-per-2-5 { padding: 0% 0% 0% 1.25% !important; }')
  })

  it('should handle mixed percentage columns with pixel gutter', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="10px">
            <mj-column width="60%">
              <mj-text>Wide</mj-text>
            </mj-column>
            <mj-column width="40%">
              <mj-text>Narrow</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'mixed width percentage with pixel gutter should not produce errors').to.eql([])
    chai.expect(html).to.include('.mj-column-per-59-17 { width:59.17% !important; max-width: 59.17%; }')
    chai.expect(html).to.include('.mj-column-per-39-17 { width:39.17% !important; max-width: 39.17%; }')
    chai.expect(html).to.include('.mj-column-gutter-2-1-per-1-666667 { padding: 0% 0.83% 0% 0% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-per-1-666667 { padding: 0% 0% 0% 0.83% !important; }')
  })

  it('should handle mixed pixel columns with percentage gutter', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="3%">
            <mj-column width="300px">
              <mj-text>Left</mj-text>
            </mj-column>
            <mj-column width="200px">
              <mj-text>Right</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'mixed pixel width with percentage gutter should not produce errors').to.eql([])
    // 3% of 600px = 18px gutter; 300px - 9px = 291px, 200px - 9px = 191px
    chai.expect(html).to.include('.mj-column-px-291 { width:291px !important; max-width: 291px; }')
    chai.expect(html).to.include('.mj-column-px-191 { width:191px !important; max-width: 191px; }')
    // Padding converted to px: 18px gutter
    chai.expect(html).to.include('.mj-column-gutter-2-1-px-18 { padding: 0px 9px 0px 0px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-px-18 { padding: 0px 0px 0px 9px !important; }')
  })

  it('should round decimal pixel outputs when percentage gutter is applied to px columns', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="4%" padding="4%">
            <mj-column width="200px">
              <mj-text>One</mj-text>
            </mj-column>
            <mj-column width="200px">
              <mj-text>Two</mj-text>
            </mj-column>
            <mj-column width="200px">
              <mj-text>Three</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'decimal px values should be rounded without validation errors').to.eql([])
    chai.expect(html).to.include('.mj-column-px-185 { width:185px !important; max-width: 185px; }')
    chai.expect(html).to.include('.mj-column-px-184 { width:184px !important; max-width: 184px; }')
    chai.expect(html).to.include('.mj-column-gutter-3-1-px-24 { padding: 0px 12px 0px 0px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-2-px-24 { padding: 0px 12px 0px 12px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-3-px-24 { padding: 0px 0px 0px 12px !important; }')
    chai.expect(html).to.not.include('185.28px')
    chai.expect(html).to.not.include('11.04px')
    chai.expect(html).to.not.include('303.6px')
  })

  it('should pair px gutter rounding and balance px widths when rounded gutter is odd', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="3.9%" padding="4%">
            <mj-column width="200px">
              <mj-text>One</mj-text>
            </mj-column>
            <mj-column width="200px">
              <mj-text>Two</mj-text>
            </mj-column>
            <mj-column width="200px">
              <mj-text>Three</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'odd rounded px gutter should not produce validation errors').to.eql([])
    chai.expect(html).to.include('.mj-column-gutter-3-1-px-23 { padding: 0px 12px 0px 0px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-2-px-23 { padding: 0px 12px 0px 11px !important; }')
    chai.expect(html).to.include('.mj-column-gutter-3-3-px-23 { padding: 0px 0px 0px 11px !important; }')

    // Width rounding is distributed across siblings so total width remains consistent
    chai.expect(html).to.include('.mj-column-px-185 { width:185px !important; max-width: 185px; }')
    chai.expect(html).to.include('.mj-column-px-184 { width:184px !important; max-width: 184px; }')
  })

  it('should handle mixed percentage gutter with default columns', async function () {
    const input = `
      <mjml>
        <mj-body>
          <mj-section gutter="5%">
            <mj-column>
              <mj-text>Col 1</mj-text>
            </mj-column>
            <mj-column>
              <mj-text>Col 2</mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `

    const { html, errors } = await mjml(input)

    chai.expect(errors, 'percentage gutter with default columns should not produce errors').to.eql([])
    // Verify gutter padding classes are present
    chai.expect(html).to.include('.mj-column-gutter-2-1-per-5 { padding: 0% 2.5% 0% 0% !important; }')
    chai.expect(html).to.include('.mj-column-gutter-2-2-per-5 { padding: 0% 0% 0% 2.5% !important; }')
  })
})