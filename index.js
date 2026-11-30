/**
 * dsh-plugin-ci: static manifest gate and cross-version matrix for DSH plugins.
 *
 * This package is developer tooling, not a runtime plugin. It is safe to import
 * from a CLI or a GitHub Action.
 */
export { checkPlugin, parsePatch, readJson, validatePatchRows } from './lib/manifest.mjs'
export { packPlugin, runMatrix, sanitizeVersion } from './lib/matrix.mjs'
