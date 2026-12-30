import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Read and parse a JSON file. */
export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

/**
 * Parse the small subset of `cordis.patch.yml` this tool needs: row verbs and
 * the `id` of every row. It is deliberately not a YAML parser; a full YAML
 * dependency would make the CI tool heavier than the plugin it checks.
 *
 * @param {string} text
 * @returns {{ verb: string, id: string }[]}
 */
export function parsePatch(text) {
  const rows = []
  let verb = null
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').trimEnd()
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    const top = /^-\s*(insert|override|remove):\s*$/.exec(line.trim())
    if (top) {
      verb = top[1]
      continue
    }
    const inline = /^-\s*(insert|override|remove):\s*(.+)$/.exec(line.trim())
    if (inline) {
      verb = inline[1]
      continue
    }
    const id = /^\s*-\s*id:\s*(.+?)\s*$/.exec(line)
    if (id && verb) rows.push({ verb, id: id[1] })
  }
  return rows
}

/**
 * Validate parsed patch rows: each row needs a non-empty id, and `override` /
 * `remove` must name a row the host may already have.
 *
 * @param {{ verb: string, id: string }[]} rows
 * @returns {{ level: 'error'|'warn', code: string, message: string }[]}
 */
export function validatePatchRows(rows) {
  const findings = []
  if (!Array.isArray(rows) || rows.length === 0) {
    findings.push({ level: 'error', code: 'patch-empty', message: 'cordis.patch.yml has no insert/override rows' })
    return findings
  }
  const seen = new Set()
  for (const row of rows) {
    if (!row.id || !String(row.id).trim()) {
      findings.push({ level: 'error', code: 'patch-id-missing', message: `${row.verb} row has no id` })
      continue
    }
    if (seen.has(row.id)) {
      findings.push({ level: 'warn', code: 'patch-duplicate-id', message: `row id ${row.id} appears more than once` })
    }
    seen.add(row.id)
    if (row.verb === 'override') {
      findings.push({
        level: 'warn',
        code: 'patch-override',
        message: `row ${row.id} overrides a host row; review the whole config survives upgrades`,
      })
    }
  }
  return findings
}

/**
 * Check a plugin directory for the manifest contract a DSH bundle needs.
 *
 * @param {string} dir
 * @returns {{ ok: boolean, dir: string, name?: string, version?: string, rows: number, findings: object[] }}
 */
export function checkPlugin(dir) {
  const findings = []
  const add = (level, code, message) => findings.push({ level, code, message })
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    add('error', 'dir-missing', `plugin directory not found: ${dir}`)
    return { ok: false, dir, rows: 0, findings }
  }
  const packagePath = join(dir, 'package.json')
  if (!existsSync(packagePath)) {
    add('error', 'package-missing', 'package.json not found')
    return { ok: false, dir, rows: 0, findings }
  }
  let pkg
  try {
    pkg = readJson(packagePath)
  } catch (error) {
    add('error', 'package-invalid', `package.json is not valid JSON: ${error.message}`)
    return { ok: false, dir, rows: 0, findings }
  }
  if (typeof pkg.name !== 'string' || !pkg.name.trim()) add('error', 'name-missing', 'package.json has no name')
  else if (!pkg.name.startsWith('dsh-')) add('warn', 'name-prefix', `name ${pkg.name} does not use the dsh- prefix`)
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+].+)?$/.test(pkg.version)) {
    add('error', 'version-invalid', 'package.json has no valid semver version')
  }
  if (typeof pkg.description !== 'string' || pkg.description.trim().length < 10) {
    add('warn', 'description-short', 'description should say what the plugin does')
  }
  if (!pkg.engines || typeof pkg.engines.dsh !== 'string' || !pkg.engines.dsh.trim()) {
    add('warn', 'engines-dsh-missing', 'engines.dsh is missing; readers cannot enforce compatibility')
  }
  const patchRel = pkg.dsh?.bundle?.patch
  let rows = 0
  if (typeof patchRel !== 'string' || !patchRel.trim()) {
    add('error', 'bundle-patch-missing', 'dsh.bundle.patch is missing')
  } else {
    const patchPath = join(dir, patchRel)
    if (!existsSync(patchPath)) {
      add('error', 'bundle-patch-not-found', `dsh.bundle.patch does not exist: ${patchRel}`)
    } else {
      const parsed = parsePatch(readFileSync(patchPath, 'utf8'))
      rows = parsed.length
      findings.push(...validatePatchRows(parsed))
    }
  }
  if (!existsSync(join(dir, 'README.md'))) add('error', 'readme-missing', 'README.md not found')
  if (!existsSync(join(dir, 'LICENSE')) && !existsSync(join(dir, 'LICENSE.md'))) {
    add('warn', 'license-missing', 'LICENSE not found; npm consumers need a license')
  }
  const scripts = pkg.scripts ?? {}
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare']) {
    if (typeof scripts[hook] === 'string' && scripts[hook].trim()) {
      add('warn', 'install-script', `scripts.${hook} runs at install time; a CI matrix should record why`)
    }
  }
  if (!Array.isArray(pkg.files) || pkg.files.length === 0) {
    add('info', 'files-missing', 'package.json has no files allowlist; npm may publish extra files')
  }
  const depBlocks = [pkg.dependencies, pkg.peerDependencies, pkg.devDependencies]
  if (depBlocks.some((block) => block && typeof block === 'object' && '@deepseek-ai/dsh-agent-tool-presentation' in block)) {
    add(
      'warn',
      'removed-040-package',
      '@deepseek-ai/dsh-agent-tool-presentation was removed in DSH 0.4.0-alpha.1; mount dsh-tool-registry-native or dsh-tool-registry-ptc directly',
    )
  }
  const dshEngine = typeof pkg.engines?.dsh === 'string' ? pkg.engines.dsh : ''
  if (dshEngine && !/0\.4\.0/.test(dshEngine) && !/>=0\.3\.0(?!.*<0\.4)/.test(dshEngine)) {
    add(
      'info',
      'engines-dsh-pre-040',
      `engines.dsh (${dshEngine}) does not declare DSH 0.4.0-alpha.1 compatibility`,
    )
  }
  if (dshEngine && /<0\.4\.1(?!-0)\b/.test(dshEngine)) {
    add(
      'warn',
      'engines-dsh-unclosed-prerelease-041',
      `engines.dsh (${dshEngine}) uses unclosed <0.4.1; dsh-app-boot evaluates semver with includePrerelease: true, so use <0.4.1-0 to block 0.4.1-alpha.1`,
    )
  }
  const nodeEngine = typeof pkg.engines?.node === 'string' ? pkg.engines.node : ''
  if (nodeEngine && />=24\.9\.0\b/.test(nodeEngine)) {
    add(
      'warn',
      'engines-node-pre-041',
      `engines.node (${nodeEngine}) should be updated to ^24.22.3 || >=26.13.1 for DSH 0.4.1-alpha.1`,
    )
  }
  const cordisPeer = typeof pkg.peerDependencies?.['@deepseek-ai/cordis'] === 'string'
    ? pkg.peerDependencies['@deepseek-ai/cordis']
    : ''
  if (cordisPeer && !/(?:\^4\.3\.0|>=4\.3\.0|<5\.0\.0|\^4\.0\.|\^4\.2\.)/.test(cordisPeer)) {
    add(
      'warn',
      'peer-cordis-pre-430',
      `peerDependencies["@deepseek-ai/cordis"] (${cordisPeer}) does not cover Cordis 4.3.0 used by DSH 0.4.1-alpha.1`,
    )
  }
  if (!Array.isArray(pkg.dsh?.capabilities) || pkg.dsh.capabilities.length === 0) {
    add(
      'info',
      'dsh-capabilities-missing',
      'dsh.capabilities is missing or empty; declare explicit capabilities (e.g. tools:register, fs:read, network:egress) for 0.4.1 auditability',
    )
  }
  const errors = findings.filter((finding) => finding.level === 'error')
  return { ok: errors.length === 0, dir, name: pkg.name, version: pkg.version, rows, findings }
}
