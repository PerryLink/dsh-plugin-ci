import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkPlugin, parsePatch, validatePatchRows } from '../lib/manifest.mjs'

async function fixture({ patch = true, readme = true, license = true, extra = {} } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-plugin-ci-test-'))
  await mkdir(join(dir, 'lib'), { recursive: true })
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'dsh-hello',
        version: '1.0.0',
        description: 'A hello plugin for tests.',
        engines: { dsh: '>=0.2.2-0 <0.3.0' },
        dsh: { bundle: { patch: './cordis.patch.yml' } },
        files: ['index.js'],
        ...extra,
      },
      null,
      2,
    ),
  )
  if (patch) {
    await writeFile(
      join(dir, 'cordis.patch.yml'),
      '- insert:\n    - id: dsh-hello\n      name: dsh-hello\n',
    )
  }
  if (readme) await writeFile(join(dir, 'README.md'), '# hello\n')
  if (license) await writeFile(join(dir, 'LICENSE'), 'MIT\n')
  return dir
}

test('parsePatch reads insert and override rows', () => {
  const rows = parsePatch('- insert:\n    - id: a\n      name: a\n- override:\n    - id: b\n      name: b\n')
  assert.deepEqual(rows, [
    { verb: 'insert', id: 'a' },
    { verb: 'override', id: 'b' },
  ])
})

test('validatePatchRows rejects an empty patch', () => {
  const findings = validatePatchRows([])
  assert.equal(findings[0].code, 'patch-empty')
})

test('checkPlugin accepts a valid fixture', async () => {
  const dir = await fixture()
  const result = checkPlugin(dir)
  assert.equal(result.ok, true, JSON.stringify(result.findings))
  assert.equal(result.rows, 1)
})

test('checkPlugin fails when the bundle patch is missing', async () => {
  const dir = await fixture({ patch: false })
  const result = checkPlugin(dir)
  assert.equal(result.ok, false)
  assert.ok(result.findings.some((finding) => finding.code === 'bundle-patch-not-found'))
})

test('checkPlugin warns on install scripts and override rows', async () => {
  const dir = await fixture({
    extra: { scripts: { postinstall: 'node install.mjs' } },
  })
  await writeFile(join(dir, 'cordis.patch.yml'), '- override:\n    - id: dsh-hello\n      name: dsh-hello\n')
  const result = checkPlugin(dir)
  assert.ok(result.findings.some((finding) => finding.code === 'install-script'))
  assert.ok(result.findings.some((finding) => finding.code === 'patch-override'))
})

test('checkPlugin warns when referencing packages removed in DSH 0.4.0', async () => {
  const dir = await fixture({
    extra: {
      peerDependencies: { '@deepseek-ai/dsh-agent-tool-presentation': '>=0.2.2-0 <0.4.0-0' },
    },
  })
  const result = checkPlugin(dir)
  assert.equal(result.ok, true)
  assert.ok(result.findings.some((finding) => finding.code === 'removed-040-package'))
  assert.ok(result.findings.some((finding) => finding.code === 'engines-dsh-pre-040'))
})
