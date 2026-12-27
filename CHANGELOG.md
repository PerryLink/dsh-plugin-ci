# Changelog

## [Unreleased]

## [0.2.3] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.2] - 2026-12-26

- feat(manifest): report engines.dsh ranges that do not cover DSH 0.4.0-alpha.1

## [0.2.1] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.0] - 2026-12-24

### Changed

- feat(manifest): warn on @deepseek-ai/dsh-agent-tool-presentation removed in DSH 0.4.0

## [0.1.10] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.1.9] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.1.8] - 2026-12-19

- **Trusted Publishing verification release**: 本版仅版本号/文档更新，无代码或依赖变更；用于验证 npm Trusted Publisher（OIDC）配置生效并生成 provenance。

## [0.1.7] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

- Compatibility: accept DeepSeek Harness 0.3.x in `engines.dsh` (`<0.3.0` widened to `<0.4.0-0`); 0.2.x support unchanged.

## [0.1.6] - 2026-12-13

### Changed

- Docs: the README image is now a **real tool-result-card screenshot** (`docs/assets/dsh-plugin-ci-tool-card-2026-12-13.png`), captured from the DeepSeek Harness Web UI after really running `node bin/dsh-plugin-ci.mjs check ../dsh-cite-verify --json` in this repository against the `dsh-cite-verify` plugin checkout. The session is a host-validated v4 fixture built from the genuine command output, rendered under an isolated `DSH_HOME` and captured with Playwright; `capture.json` and `screenshots.json` record the command, selectors, assertions and sha256. The generated hero artwork remains available for old links.

### Fixed

- Docs: the Install section still showed `npx dsh-plugin-ci ...`, but the package is not on npm yet (the Status line says publication is pending), so that command could not resolve. The quickstart and the preview asset now use `npx github:PerryLink/dsh-plugin-ci ...`, matching the Status line and the GitHub Action. No code change.

## [0.1.5] - 2026-12-13

### Fixed

- Docs: removed a duplicated compatibility section and a reference to a non-existent `docs/compatibility.md` (five-language parity).

## [0.1.4] - 2026-12-13

### Changed

- Docs structure: added the canonical PerryLink family table where missing, made relative image URLs absolute (raw.githubusercontent.com), and added a compatibility section where absent. No code/API change.

## [0.1.3] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.1.2] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).
  The repository is tooling, not a bundle plugin, so the `check` chain no longer points
  `dsh-plugin-ci check .` at itself: it runs the tool suite and a CLI argument-parse smoke,
  matching the `check = own acceptance chain` convention of the sibling tooling packages.

## [0.1.1] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-30

### Added

- Initial release: Manifest gate and cross-version matrix for DeepSeek Harness plugins.
