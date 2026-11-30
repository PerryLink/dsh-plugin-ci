import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runMatrix, sanitizeVersion } from '../lib/matrix.mjs'

test('sanitizeVersion removes path separators', () => {
  assert.equal(sanitizeVersion('0.2.3-alpha.2'), '0.2.3-alpha.2')
  assert.equal(sanitizeVersion('../x'), '.._x')
})

test('runMatrix packs once and tests every version with isolated DSH_HOME', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-plugin-ci-matrix-'))
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: 'dsh-hello', version: '1.0.0' }))
  const calls = []
  const exec = async (command, args, options) => {
    calls.push({ command, args, env: options?.env, cwd: options?.cwd })
    if (command === 'npm') return { stdout: JSON.stringify([{ filename: 'dsh-hello-1.0.0.tgz' }]), stderr: '' }
    return { stdout: 'ok', stderr: '' }
  }
  const result = await runMatrix({ dir, versions: ['0.2.2-rc.5', '0.2.3-alpha.2'], exec })
  assert.equal(result.ok, true)
  assert.equal(result.results.length, 2)
  assert.equal(calls.filter((call) => call.command === 'npm').length, 1)
  for (const call of calls.filter((entry) => entry.command === 'npx')) {
    assert.ok(call.env.DSH_HOME.includes('home-'))
  }
})

test('runMatrix records a failed version without throwing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-plugin-ci-matrix-'))
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: 'dsh-hello', version: '1.0.0' }))
  const exec = async (command, args) => {
    if (command === 'npm') return { stdout: JSON.stringify([{ filename: 'x.tgz' }]), stderr: '' }
    if (args.includes('add')) throw Object.assign(new Error('boom'), { stderr: 'install failed' })
    return { stdout: 'ok', stderr: '' }
  }
  const result = await runMatrix({ dir, versions: ['0.2.3-alpha.2'], exec })
  assert.equal(result.ok, false)
  assert.match(result.results[0].error, /install failed/)
})
