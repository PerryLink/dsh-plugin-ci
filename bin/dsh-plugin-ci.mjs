#!/usr/bin/env node
import { resolve } from 'node:path'
import { checkPlugin } from '../lib/manifest.mjs'
import { runMatrix } from '../lib/matrix.mjs'

function usage() {
  return `Usage:
  dsh-plugin-ci check [dir] [--json]
  dsh-plugin-ci matrix [dir] --versions <a,b> [--json] [--keep]

check   Validate package.json, dsh.bundle.patch, README, LICENSE and patch rows.
matrix  Pack the plugin and install it into isolated DSH_HOME profiles for each
        DSH version, then compose the profile (--dump-config). Requires npm and
        network access unless the versions are already cached.`
}

function parseArgs(argv) {
  const args = [...argv]
  const command = args.shift()
  const options = { json: false, keep: false, versions: [], dir: '.' }
  const positional = []
  while (args.length > 0) {
    const value = args.shift()
    if (value === '--json') options.json = true
    else if (value === '--keep') options.keep = true
    else if (value === '--versions') options.versions = String(args.shift() ?? '').split(',').map((item) => item.trim()).filter(Boolean)
    else if (value === '--help' || value === '-h') options.help = true
    else if (value.startsWith('--')) throw new Error(`unknown option: ${value}`)
    else positional.push(value)
  }
  if (positional[0]) options.dir = positional[0]
  return { command, options }
}

function printFindings(result, json) {
  if (json) {
    console.log(JSON.stringify(result, null, 2))
    return
  }
  const icon = { error: 'ERROR', warn: 'WARN', info: 'INFO' }
  console.log(`${result.ok ? 'OK' : 'FAILED'} ${result.name ?? ''} ${result.version ?? ''}`.trim())
  for (const finding of result.findings) console.log(`  ${icon[finding.level] ?? finding.level} ${finding.code}: ${finding.message}`)
  if (result.rows) console.log(`  rows: ${result.rows}`)
}

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2))
  if (!command || options.help) {
    console.log(usage())
    process.exit(command ? 0 : 1)
  }
  const dir = resolve(options.dir)
  if (command === 'check') {
    const result = checkPlugin(dir)
    printFindings(result, options.json)
    process.exit(result.ok ? 0 : 1)
  }
  if (command === 'matrix') {
    if (options.versions.length === 0) throw new Error('matrix needs --versions, e.g. --versions 0.2.2-rc.5,0.2.3-alpha.2')
    const result = await runMatrix({ dir, versions: options.versions, keep: options.keep })
    if (options.json) console.log(JSON.stringify(result, null, 2))
    else {
      console.log(`matrix ${result.ok ? 'PASS' : 'FAIL'} (${result.results.length} versions)`)
      for (const entry of result.results) console.log(`  ${entry.ok ? 'PASS' : 'FAIL'} ${entry.version}${entry.error ? `: ${entry.error.split('\n')[0]}` : ''}`)
      if (result.workDir) console.log(`  workDir: ${result.workDir}`)
    }
    process.exit(result.ok ? 0 : 1)
  }
  throw new Error(`unknown command: ${command}`)
}

main().catch((error) => {
  console.error(`dsh-plugin-ci: ${error.message}`)
  process.exit(2)
})
