import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** Turn a version into a directory-safe fragment. */
export function sanitizeVersion(version) {
  return String(version).replace(/[^0-9A-Za-z._-]+/g, '_')
}

/**
 * Pack a plugin directory into a tarball npm can install. Returns the absolute
 * tarball path in `workDir`.
 */
export async function packPlugin(dir, workDir, exec = defaultExec) {
  const result = await exec('npm', ['pack', '--json', '--pack-destination', workDir], {
    cwd: dir,
    timeout: 120_000,
  })
  let parsed
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    throw new Error(`npm pack did not return JSON: ${result.stdout.slice(0, 500)}`)
  }
  const filename = parsed?.[0]?.filename
  if (typeof filename !== 'string' || !filename) throw new Error('npm pack returned no filename')
  return join(workDir, filename)
}

async function defaultExec(command, args, options) {
  return execFileAsync(command, args, {
    timeout: options?.timeout ?? 300_000,
    maxBuffer: 20 * 1024 * 1024,
    windowsHide: true,
    ...options,
  })
}

/**
 * Run a plugin against several DSH versions in isolated DSH_HOME directories.
 *
 * @param {object} options
 * @param {string} options.dir
 * @param {string[]} options.versions
 * @param {(command: string, args: string[], options: object) => Promise<{stdout: string, stderr: string}>} [options.exec]
 * @param {number} [options.timeoutMs]
 * @param {boolean} [options.keep]
 * @returns {Promise<{ ok: boolean, tarball: string, results: object[], workDir?: string }>}
 */
export async function runMatrix({ dir, versions, exec = defaultExec, timeoutMs = 300_000, keep = false }) {
  if (!Array.isArray(versions) || versions.length === 0) throw new Error('at least one DSH version is required')
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-plugin-ci-'))
  const tarball = await packPlugin(dir, workDir, exec)
  const results = []
  for (const version of versions) {
    const safe = sanitizeVersion(version)
    const home = join(workDir, `home-${safe}`)
    await mkdir(home, { recursive: true })
    const env = { ...process.env, DSH_HOME: home, NO_COLOR: '1', CI: '1' }
    const spec = `@deepseek-ai/dsh@${version}`
    const entry = { version, ok: false, steps: [] }
    try {
      const add = await exec('npx', ['-y', spec, 'plugin', '--profile', 'ci', 'add', tarball], {
        env,
        timeout: timeoutMs,
      })
      entry.steps.push({ name: 'plugin-add', ok: true, output: tail(add.stdout) })
      const dump = await exec('npx', ['-y', spec, '--profile', 'ci', '--dump-config'], {
        env,
        timeout: timeoutMs,
      })
      entry.steps.push({ name: 'dump-config', ok: true, output: tail(dump.stdout) })
      entry.ok = true
    } catch (error) {
      entry.error = String(error?.stderr || error?.message || error)
      entry.steps.push({ name: 'failed', ok: false, output: tail(entry.error) })
    }
    results.push(entry)
  }
  const ok = results.every((entry) => entry.ok)
  if (!keep) await rm(workDir, { recursive: true, force: true })
  return { ok, tarball, results, ...(keep ? { workDir } : {}) }
}

function tail(text, limit = 4000) {
  const value = String(text ?? '')
  return value.length > limit ? value.slice(-limit) : value
}
