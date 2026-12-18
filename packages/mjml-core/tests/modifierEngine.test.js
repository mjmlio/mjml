const assert = require('assert')
const { execFileSync } = require('child_process')
const postcss = require('postcss')
const {
  formatGroupedRules,
  registerModifierClassTargets,
  registerModifierRule,
  registerModifierRuleGroup,
} = require('../lib/helpers/modifierEngine')
const {
  isSafeModifierCssValue,
  isSafeModifierUrl,
} = require('../lib/helpers/modifierCssSafety')
const {
  registerOutlookDarkModeBackgroundRule,
  registerOutlookDarkModeImage,
} = require('../lib/helpers/outlookDarkMode')

describe('modifier CSS safety', () => {
  it('rejects structural syntax and malformed CSS outside template expressions', () => {
    for (const value of [
      'red; color:blue',
      'red} body {display:none',
      'red</STYLE><b>x</b>',
      'red/*',
      'calc(100%',
      "'unclosed",
      "'red;blue'",
      '{{x; color:red}}',
      '{{</style>}}',
      "'{{x' ;} body {color:red}}'",
    ]) {
      assert.strictEqual(isSafeModifierCssValue(value), false, value)
    }

    for (const value of [
      'rgb(255, 0, 0)',
      '#{{hex}}',
      '{{first}} [[second]]',
    ]) {
      assert.strictEqual(isSafeModifierCssValue(value), true, value)
    }
    assert.strictEqual(
      isSafeModifierCssValue('url("https://example.com/a;{b}")', undefined, true),
      true,
    )
  })

  it('checks template content in URLs without rejecting literal URL punctuation', () => {
    assert.strictEqual(isSafeModifierUrl('https://x/a;{b}/{{image}}'), true)
    assert.strictEqual(isSafeModifierUrl("https://x/{{ lookup 'image' }}"), true)
    assert.strictEqual(isSafeModifierUrl('https://x/{{ lookup "image" }}'), false)
    assert.strictEqual(isSafeModifierUrl('https://x/{{ "</style>" }}'), false)
  })

  it('recognises the longest configured template prefix', () => {
    const syntaxes = [
      { prefix: '{{', suffix: '}}' },
      { prefix: '{{{', suffix: '}}}' },
    ]
    assert.strictEqual(isSafeModifierCssValue('#{{{hex}}}', syntaxes), true)
  })

  it('filters every group member and retains safe declarations after an unsafe first member', () => {
    const data = {}
    const className = registerModifierRuleGroup(data, {
      modifier: 'responsive',
      cssDeclarations: [
        { cssProperty: 'color', cssValue: 'red; display:none' },
        { cssProperty: 'padding', cssValue: '5px' },
        { cssProperty: 'width', cssValue: '1px} body {display:none' },
        { cssProperty: 'height', cssValue: '10px' },
      ],
    })
    assert.ok(className)
    assert.deepStrictEqual(data.modifierRules.map((rule) => rule.cssProperty), [
      'padding', 'height',
    ])
    assert.strictEqual(registerModifierRule(data, {
      modifier: 'dark', cssProperty: 'color', cssValue: 'red</style>',
    }), null)
  })

  it('rejects unsafe values in the separate Outlook registration path', () => {
    const data = {}
    assert.strictEqual(registerOutlookDarkModeBackgroundRule(data, {
      className: 'image', backgroundColor: 'red; } body { display:none',
    }), false)
    assert.strictEqual(registerOutlookDarkModeImage(data, {
      darkSrc: 'https://x/{{ lookup "image" }}',
    }), null)
  })

  it('handles long URLs containing unmatched template prefixes', () => {
    assert.strictEqual(isSafeModifierUrl(`https://example.com/${'{{'.repeat(50000)}`), true)
  })
})

describe('modifier rule grouping', () => {
  for (const reverse of [false, true]) {
    for (const [shorthand, longhand, baseValue, overrideValue] of [
      ['padding', 'padding-top', '0', '5px'],
      ['background-position', 'background-position-x', 'center', 'left'],
      ['border-color', 'border-top-color', 'black', 'red'],
      ['margin', 'margin-top', '0', '5px'],
    ]) {
      it(`preserves ${shorthand} overrides with ${reverse ? 'reversed' : 'original'} registration order`, () => {
        const groups = [
          [{ className: 'a', cssProperty: longhand, cssValue: overrideValue }],
          [
            { className: 'b', cssProperty: shorthand, cssValue: baseValue },
            { className: 'b', cssProperty: longhand, cssValue: overrideValue },
          ],
        ]
        if (reverse) groups.reverse()

        const css = formatGroupedRules(groups.flat())
        const selectors = reverse ? '.b,\n  .a' : '.a,\n  .b'
        const expected = `  .b { ${shorthand}: ${baseValue} !important; }\n` +
          `  ${selectors} { ${longhand}: ${overrideValue} !important; }`

        assert.strictEqual(css, expected)
      })
    }
  }

  it('retains the final repeated declaration on overlapping selectors', () => {
    const css = formatGroupedRules([
      { selector: '.a', cssProperty: 'color', cssValue: 'red' },
      { selector: '.b', cssProperty: 'color', cssValue: 'blue' },
      { selector: '.a', cssProperty: 'color', cssValue: 'red' },
    ])

    assert.strictEqual(css, [
      '  .b { color: blue !important; }',
      '  .a { color: red !important; }',
    ].join('\n'))
  })

  it('concatenates non-adjacent independent declarations globally', () => {
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'a', cssProperty: 'font-size', cssValue: '14px' },
      { className: 'b', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'font-size', cssValue: '14px' },
    ])

    assert.strictEqual(css, '  .a,\n  .b { color: red !important; font-size: 14px !important; }')
  })

  it('splits contradictory shorthand ordering while retaining independent concatenation', () => {
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'padding', cssValue: '0' },
      { className: 'a', cssProperty: 'padding-top', cssValue: '5px' },
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'padding-top', cssValue: '5px' },
      { className: 'b', cssProperty: 'padding', cssValue: '0' },
      { className: 'b', cssProperty: 'color', cssValue: 'red' },
    ])

    assert.ok(css.includes('.a,\n  .b { padding-top: 5px !important; color: red !important; }'), css)
    assert.ok(css.indexOf('.a { padding: 0') < css.indexOf('padding-top: 5px'), css)
    assert.ok(css.indexOf('padding-top: 5px') < css.indexOf('.b { padding: 0'), css)
  })

  it('preserves order when different classes with conflicting values coexist', () => {
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'color', cssValue: 'blue' },
      { className: 'c', cssProperty: 'color', cssValue: 'red' },
    ])

    assert.strictEqual(css, [
      '  .a { color: red !important; }',
      '  .b { color: blue !important; }',
      '  .c { color: red !important; }',
    ].join('\n'))
  })

  it('preserves conservative order across many distinct declarations', () => {
    const rules = Array.from({ length: 250 }, (value, index) => ({
      className: `class-${index}`,
      cssProperty: 'color',
      cssValue: `value-${index}`,
    }))
    const root = postcss.parse(formatGroupedRules(rules))

    assert.strictEqual(root.nodes.length, rules.length)
    assert.deepStrictEqual(
      root.nodes.map((rule) => rule.selectors[0]),
      rules.map(({ className }) => `.${className}`),
    )
  })

  it('groups adjacent identical declarations and deduplicates selectors', () => {
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'color', cssValue: 'red' },
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
    ])

    assert.strictEqual(css, '  .a,\n  .b { color: red !important; }')
  })

  it('retains registration order and selector forms when extensive grouping is needed', function extensiveGrouping() {
    this.timeout(5000)
    const rules = Array.from({ length: 500 }, (value, index) => [
      {
        className: `a-${index}`,
        selectorSuffix: ['', ' img', ' img'],
        cssProperty: 'padding',
        cssValue: `${index % 4}px`,
      },
      {
        selector: `.a-${index} img`,
        cssProperty: 'padding-top',
        cssValue: `${(index * 3) % 5}px`,
      },
    ]).flat()
    const css = execFileSync(process.execPath, ['-e', `
      const { formatGroupedRules } = require(process.argv[1])
      const rules = JSON.parse(require('fs').readFileSync(0, 'utf8'))
      process.stdout.write(formatGroupedRules(rules, '[data-ogsb] '))
    `, require.resolve('../lib/helpers/modifierEngine')], {
      input: JSON.stringify(rules),
      timeout: 3000,
      encoding: 'utf8',
    })
    const root = postcss.parse(css)

    assert.strictEqual(root.nodes.length, rules.length)
    root.nodes.forEach((rule, index) => {
      const original = rules[index]
      assert.deepStrictEqual(rule.selectors, original.selector
        ? [`[data-ogsb] ${original.selector}`]
        : [`[data-ogsb] .${original.className}`, `[data-ogsb] .${original.className} img`])
      assert.strictEqual(rule.first.prop, original.cssProperty)
      assert.strictEqual(rule.first.value, original.cssValue)
      assert.strictEqual(rule.first.important, true)
    })
  })

  it('preserves selector prefixes, suffix arrays and explicit selectors', () => {
    const css = formatGroupedRules([
      {
        className: 'a',
        selectorSuffix: ['', ' img', ' img'],
        cssProperty: 'padding',
        cssValue: '0',
      },
      { selector: '.a img', cssProperty: 'padding-top', cssValue: '5px' },
    ], '[data-ogsb] ')

    assert.strictEqual(css, [
      '  [data-ogsb] .a,\n  [data-ogsb] .a img { padding: 0 !important; }',
      '  [data-ogsb] .a img { padding-top: 5px !important; }',
    ].join('\n'))
  })

  it('retains compact output for many identical multi-declaration components', () => {
    const rules = Array.from({ length: 30 }, (value, index) => [
      { className: `card-${index}`, cssProperty: 'padding', cssValue: '0' },
      { className: `card-${index}`, cssProperty: 'padding-top', cssValue: '5px' },
      { className: `card-${index}`, cssProperty: 'font-size', cssValue: '14px' },
      { className: `card-${index}`, cssProperty: 'color', cssValue: 'red' },
    ]).flat()
    const root = postcss.parse(formatGroupedRules(rules))

    assert.strictEqual(root.nodes.length, 1)
    assert.strictEqual(root.first.selectors.length, 30)
    assert.strictEqual(root.first.nodes.length, 4)
  })

  it('preserves background-position axis overrides', () => {
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'background-position-y', cssValue: 'top' },
      { className: 'b', cssProperty: 'background-position', cssValue: 'center' },
      { className: 'b', cssProperty: 'background-position-y', cssValue: 'top' },
    ])

    assert.strictEqual(css, [
      '  .b { background-position: center !important; }',
      '  .a,\n  .b { background-position-y: top !important; }',
    ].join('\n'))
  })

  it('handles empty rules and empty suffix lists', () => {
    assert.strictEqual(formatGroupedRules([]), '')
    assert.strictEqual(formatGroupedRules([
      { className: 'a', selectorSuffix: [], cssProperty: 'color', cssValue: 'red' },
    ]), '')
  })

  it('concatenates conflicting values on separately registered class targets', () => {
    const globalData = {}
    for (const className of ['a', 'b', 'c']) registerModifierClassTargets(globalData, className)
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'color', cssValue: 'blue' },
      { className: 'c', cssProperty: 'color', cssValue: 'red' },
    ], '', globalData.modifierClassTargets)

    assert.strictEqual(css, [
      '  .a,\n  .c { color: red !important; }',
      '  .b { color: blue !important; }',
    ].join('\n'))
  })

  it('retains compact grouping for 2000 separately targeted padding components', () => {
    const globalData = {}
    const rules = Array.from({ length: 2000 }, (value, index) => {
      const className = `card-${index}`
      registerModifierClassTargets(globalData, className)
      return [
        { className, cssProperty: 'padding', cssValue: `${index % 4 + 1}px` },
        { className, cssProperty: 'padding-top', cssValue: `${(index * 3) % 5 + 1}px` },
      ]
    }).flat()
    const root = postcss.parse(formatGroupedRules(rules, '', globalData.modifierClassTargets))

    assert.strictEqual(root.nodes.length, 9)
    assert.strictEqual(root.nodes.reduce((count, rule) => count + rule.selectors.length, 0), 4000)
  })

  it('retains compact grouping and effective padding when two of 500 classes overlap', () => {
    const globalData = {}
    const rules = Array.from({ length: 500 }, (value, index) => {
      const className = `card-${index}`
      registerModifierClassTargets(globalData, className)
      return [
        { className, cssProperty: 'padding', cssValue: `${index % 4 + 1}px` },
        { className, cssProperty: 'padding-top', cssValue: `${(index * 3) % 5 + 1}px` },
      ]
    }).flat()
    registerModifierClassTargets(globalData, 'card-1 card-2')
    const root = postcss.parse(formatGroupedRules(rules, '', globalData.modifierClassTargets))

    assert.ok(root.nodes.length < 30, `Expected compact grouping, got ${root.nodes.length} rules`)
    for (const classes of [
      ...Array.from({ length: 500 }, (value, index) => [`card-${index}`]),
      ['card-1', 'card-2'],
    ]) {
      const original = {}
      const grouped = {}
      const apply = (state, property, value) => {
        const properties = property === 'padding'
          ? ['padding-top', 'padding-right', 'padding-bottom', 'padding-left']
          : [property]
        properties.forEach((name) => { state[name] = value })
      }
      rules.forEach(({ className, cssProperty, cssValue }) => {
        if (classes.includes(className)) apply(original, cssProperty, cssValue)
      })
      root.walkRules((rule) => {
        if (rule.selectors.some((selector) => classes.includes(selector.slice(1)))) {
          rule.walkDecls((declaration) => apply(grouped, declaration.prop, declaration.value))
        }
      })
      assert.deepStrictEqual(grouped, original, classes.join(' '))
    }
  })

  it('does not assume separate generated classes are disjoint when they coexist', () => {
    const globalData = {}
    registerModifierClassTargets(globalData, 'a b')
    registerModifierClassTargets(globalData, 'b c')
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'color', cssValue: 'blue' },
      { className: 'c', cssProperty: 'color', cssValue: 'red' },
    ], '', globalData.modifierClassTargets)

    assert.strictEqual(css, [
      '  .a { color: red !important; }',
      '  .b { color: blue !important; }',
      '  .c { color: red !important; }',
    ].join('\n'))
  })

  it('preserves conflicts when classes share multiple rendered targets', () => {
    const globalData = {}
    registerModifierClassTargets(globalData, 'a b')
    registerModifierClassTargets(globalData, 'a b c')
    registerModifierClassTargets(globalData, 'b c')
    const css = formatGroupedRules([
      { className: 'a', cssProperty: 'color', cssValue: 'red' },
      { className: 'b', cssProperty: 'color', cssValue: 'blue' },
      { className: 'c', cssProperty: 'color', cssValue: 'red' },
    ], '', globalData.modifierClassTargets)

    assert.strictEqual(css, [
      '  .a { color: red !important; }',
      '  .b { color: blue !important; }',
      '  .c { color: red !important; }',
    ].join('\n'))
  })

  it('retains conservative ordering for explicit selectors even with known class targets', () => {
    const globalData = {}
    registerModifierClassTargets(globalData, 'a')
    registerModifierClassTargets(globalData, 'b')
    registerModifierClassTargets(globalData, 'c')
    const css = formatGroupedRules([
      { selector: '.a:hover', cssProperty: 'color', cssValue: 'red' },
      { selector: '.b:hover', cssProperty: 'color', cssValue: 'blue' },
      { selector: '.c:hover', cssProperty: 'color', cssValue: 'red' },
    ], '', globalData.modifierClassTargets)

    assert.strictEqual(css, [
      '  .a:hover { color: red !important; }',
      '  .b:hover { color: blue !important; }',
      '  .c:hover { color: red !important; }',
    ].join('\n'))
  })

  it('preserves custom-property ordering without expanding the built-in property map', () => {
    const css = formatGroupedRules([
      { selector: '.a', cssProperty: 'font', cssValue: '16px sans-serif' },
      { selector: '.a', cssProperty: 'line-height', cssValue: '20px' },
      { selector: '.b', cssProperty: 'line-height', cssValue: '20px' },
      { selector: '.b', cssProperty: 'font', cssValue: '16px sans-serif' },
    ])
    const root = postcss.parse(css)
    const properties = (selector) => root.nodes.filter((rule) => rule.selectors.includes(selector))
      .flatMap((rule) => rule.nodes.map((declaration) => declaration.prop))

    assert.deepStrictEqual(properties('.a'), ['font', 'line-height'])
    assert.deepStrictEqual(properties('.b'), ['line-height', 'font'])
  })

  it('ignores empty class lists and records whitespace-separated classes once per target', () => {
    const globalData = {}
    registerModifierClassTargets(globalData, undefined)
    registerModifierClassTargets(globalData, ' \n ')
    assert.strictEqual(globalData.modifierClassTargets, undefined)
    registerModifierClassTargets(globalData, 'a \n b a')
    assert.strictEqual(globalData.modifierClassTargets.size, 2)
    assert.strictEqual(globalData.modifierClassTargets.get('a').size, 1)
    assert.deepStrictEqual(globalData.modifierClassTargets.get('a'), globalData.modifierClassTargets.get('b'))
  })

  it('retains conservative ordering for descendant suffixes and unrecorded classes', () => {
    for (const selectorSuffix of ['', ' img']) {
      const globalData = {}
      registerModifierClassTargets(globalData, 'b')
      if (selectorSuffix) registerModifierClassTargets(globalData, 'a')
      const css = formatGroupedRules([
        { className: 'a', selectorSuffix, cssProperty: 'color', cssValue: 'red' },
        { className: 'b', selectorSuffix, cssProperty: 'color', cssValue: 'blue' },
        { className: 'c', selectorSuffix, cssProperty: 'color', cssValue: 'red' },
      ], '', globalData.modifierClassTargets)

      assert.strictEqual(css, [
        `  .a${selectorSuffix} { color: red !important; }`,
        `  .b${selectorSuffix} { color: blue !important; }`,
        `  .c${selectorSuffix} { color: red !important; }`,
      ].join('\n'))
    }
  })

  it('preserves effective declarations for all class combinations across varied rule sequences', () => {
    const footprints = {
      padding: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
      'border-color': ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'],
      'background-position': ['background-position-x', 'background-position-y'],
      margin: ['margin-top'],
    }
    const declarations = [
      ['padding', '0'], ['padding-top', '5px'], ['padding-top', '7px'],
      ['padding-bottom', '9px'], ['margin', '0'], ['margin-top', '5px'],
      ['font-size', '14px'], ['line-height', '20px'],
      ['color', 'red'], ['color', 'blue'], ['background-position', 'center'],
      ['background-position-x', 'left'], ['border-color', 'black'], ['border-top-color', 'red'],
    ]
    let seed = 12345
    const random = (length) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed % length
    }
    const apply = (state, property, value) => {
      (footprints[property] || [property]).forEach((longhand) => {
        state[longhand] = `${property}: ${value}`
      })
    }
    const globalData = {}
    for (const classes of ['a', 'b', 'c', 'a b', 'a c', 'b c', 'a b c']) {
      registerModifierClassTargets(globalData, classes)
    }

    for (let sample = 0; sample < 80; sample += 1) {
      const rules = Array.from({ length: 18 }, () => {
        const [cssProperty, cssValue] = declarations[random(declarations.length)]
        return { className: ['a', 'b', 'c'][random(3)], cssProperty, cssValue }
      })
      for (const targets of [undefined, globalData.modifierClassTargets]) {
        const css = formatGroupedRules(rules, '', targets)
        const root = postcss.parse(css)

        for (let mask = 1; mask < 8; mask += 1) {
          const classMask = mask
          const classes = ['a', 'b', 'c'].filter((value, index) =>
            Math.floor(classMask / (2 ** index)) % 2 === 1)
          const original = {}
          const grouped = {}
          rules.forEach(({ className, cssProperty, cssValue }) => {
            if (classes.includes(className)) apply(original, cssProperty, cssValue)
          })
          root.walkRules((rule) => {
            if (!rule.selectors.some((selector) => classes.includes(selector.slice(1)))) return
            rule.walkDecls((declaration) => apply(grouped, declaration.prop, declaration.value))
          })

          assert.deepStrictEqual(grouped, original, JSON.stringify({ sample, classes, rules, css }))
        }
      }
    }
  })
})
