const chai = require('chai')
const { execFile } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const util = require('util')

const run = util.promisify(execFile)

const CLI_ENTRY = path.resolve(__dirname, '../bin/mjml')

const TEMPLATE = `
<mjml>
  <mj-body>
    <mj-section>
      <mj-column>
        <mj-unknown-tag />
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>
`

describe('mjml CLI file paths in errors', function () {
  let rootDir
  let expectedPath
  let doubledPath

  this.beforeAll(function () {
    rootDir = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'mjml-cli-file-path-')),
    )
    const nestedDir = path.join(rootDir, 'foo', 'bar', 'baz')
    fs.mkdirSync(nestedDir, { recursive: true })
    fs.writeFileSync(path.join(nestedDir, 'index.mjml'), TEMPLATE)

    expectedPath = path.join(nestedDir, 'index.mjml')
    doubledPath = path.join(nestedDir, 'foo', 'bar', 'baz', 'index.mjml')
  })

  this.afterAll(function () {
    if (rootDir) {
      fs.rmSync(rootDir, { recursive: true, force: true })
    }
  })

  const runCli = async (args) => {
    try {
      const result = await run('node', [CLI_ENTRY, ...args], { cwd: rootDir })
      return { stderr: result.stderr }
    } catch (e) {
      return { stderr: e.stderr || '' }
    }
  }

  it('logs the right path when validating files matched by a glob', async function () {
    const { stderr } = await runCli(['--validate', 'foo/**/*.mjml'])

    chai.expect(stderr).to.include(`of ${expectedPath} (mj-unknown-tag)`)
    chai.expect(stderr).to.not.include(doubledPath)
  })

  it('logs the right path when validating a relative file path', async function () {
    const { stderr } = await runCli(['--validate', 'foo/bar/baz/index.mjml'])

    chai.expect(stderr).to.include(`of ${expectedPath} (mj-unknown-tag)`)
    chai.expect(stderr).to.not.include(doubledPath)
  })

  it('logs the right path when rendering a relative file path', async function () {
    const { stderr } = await runCli(['foo/bar/baz/index.mjml', '-s'])

    chai.expect(stderr).to.include(`of ${expectedPath} (mj-unknown-tag)`)
    chai.expect(stderr).to.not.include(doubledPath)
  })
})
