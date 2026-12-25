const chai = require('chai')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const CLI_ENTRY = path.resolve(__dirname, '../bin/mjml')

const buildTemplate = (text) => `
<mjml>
  <mj-body>
    <mj-section>
      <mj-column>
        <mj-text>${text}</mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>
`

describe('mjml CLI file output', function () {
  let rootDir

  this.beforeEach(function () {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mjml-cli-output-'))
  })

  this.afterEach(function () {
    fs.rmSync(rootDir, { recursive: true, force: true })
  })

  const writeTemplate = (name, text = name) => {
    const filePath = path.join(rootDir, name)
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, buildTemplate(text))
  }

  const runCli = (args, input) => {
    const { status, stderr } = spawnSync('node', [CLI_ENTRY, ...args], {
      cwd: rootDir,
      input,
      encoding: 'utf8',
    })
    chai.expect(status, stderr).to.equal(0)
  }

  const readOutput = (name) => fs.readFileSync(path.join(rootDir, name), 'utf8')

  it('keeps the folder structure of files matched by a glob', function () {
    writeTemplate('src/mail001/index.mjml', 'First mail')
    writeTemplate('src/mail002/index.mjml', 'Second mail')
    fs.mkdirSync(path.join(rootDir, 'out'))

    runCli(['src/**/index.mjml', '-o', 'out'])

    chai.expect(readOutput('out/mail001/index.html')).to.include('First mail')
    chai.expect(readOutput('out/mail002/index.html')).to.include('Second mail')
  })

  it('creates the output directory when the path ends with a slash', function () {
    writeTemplate('src/a.mjml')
    writeTemplate('src/b.mjml')

    runCli(['src/*.mjml', '-o', 'new/out/'])

    chai.expect(readOutput('new/out/a.html')).to.include('src/a.mjml')
    chai.expect(readOutput('new/out/b.html')).to.include('src/b.mjml')
  })

  it('writes explicitly listed files directly in the output directory', function () {
    writeTemplate('src/one/a.mjml')
    writeTemplate('src/two/b.mjml')
    fs.mkdirSync(path.join(rootDir, 'out'))

    runCli(['src/one/a.mjml', 'src/two/b.mjml', '-o', 'out'])

    chai
      .expect(fs.readdirSync(path.join(rootDir, 'out')).sort())
      .to.eql(['a.html', 'b.html'])
  })

  it('places each file by the glob that matched it', function () {
    writeTemplate('src/a/nested/index.mjml', 'Nested in a')
    writeTemplate('src/a/top.mjml', 'Top of a')
    writeTemplate('src/nested/index.mjml', 'Nested in src')
    fs.mkdirSync(path.join(rootDir, 'out'))

    runCli(['src/a/*.mjml', 'src/**/index.mjml', '-o', 'out'])

    chai.expect(readOutput('out/top.html')).to.include('Top of a')
    chai.expect(readOutput('out/a/nested/index.html')).to.include('Nested in a')
    chai.expect(readOutput('out/nested/index.html')).to.include('Nested in src')
  })

  it('keeps explicitly listed files in the output root next to a glob', function () {
    writeTemplate('src/one/listed.mjml')
    writeTemplate('src/(draft)/listed-too.mjml')
    writeTemplate('src/two/index.mjml')
    fs.mkdirSync(path.join(rootDir, 'out'))

    runCli([
      'src/**/index.mjml',
      'src/one/listed.mjml',
      'src/(draft)/listed-too.mjml',
      '-o',
      'out',
    ])

    chai
      .expect(fs.readdirSync(path.join(rootDir, 'out')).sort())
      .to.eql(['listed-too.html', 'listed.html', 'two'])
    chai.expect(readOutput('out/two/index.html')).to.include('src/two')
  })

  it('does not add a second extension, and ignores dots in folder names', function () {
    writeTemplate('src/v1.0/index.mjml')
    writeTemplate('src/v1.0/welcome.html.mjml')
    fs.mkdirSync(path.join(rootDir, 'out'))

    runCli(['src/**/*.mjml', '-o', 'out'])

    chai
      .expect(fs.readdirSync(path.join(rootDir, 'out/v1.0')).sort())
      .to.eql(['index.html', 'welcome.html'])
  })

  it('writes stdin input to the output file', function () {
    runCli(['-i', '-o', 'out.html'], buildTemplate('From stdin'))

    chai.expect(readOutput('out.html')).to.include('From stdin')
  })
})
