# dsh-plugin-ci

[![npm version](https://img.shields.io/npm/v/dsh-plugin-ci?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-plugin-ci) [![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=flat-square&labelColor=2B3245)](#安全边界与兼容性) [![dshfind downloads](https://dshfind.com/api/badge/PerryLink/dsh-plugin-ci?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-plugin-ci?ref=badge)

[简体中文](README.md) · [English](README-en.md)

**面向 DeepSeek Harness 插件的跨版本 CI 兼容矩阵与清单门禁——一条命令验证 `package.json`、patch 行以及多版本隔离 `DSH_HOME` 安装组合。**

<!-- automd:compat -->
> **兼容性**：目标 DeepSeek Harness `>=0.3.0-rc.4 <0.5.0-0 || >=0.4.0-alpha.1 <0.5.0-0`（支持 `0.4.0-rc.1` 与 `0.4.1-alpha.1` 矩阵验证）· Node.js `^24.22.3 || >=26.13.1` · 协议 `Apache-2.0` · 最近核验 `dsh-v0.4.1-alpha.1`（2026-12-29）
<!-- /automd:compat -->

> 社区 CI 工具，由 PerryLink 维护（与 DeepSeek 官方无关）。完整英文文档见 [README-en.md](README-en.md)。

## 简介

`dsh-plugin-ci` 是面向 DeepSeek Harness 插件仓库的轻量级命令行工具与复合 GitHub Action（`action.yml`），而非宿主常驻插件。它提供两道 CI 门禁：离线静态清单检查（`check`）与跨 DSH 版本隔离安装矩阵（`matrix`），确保插件在 `0.4.0-rc.1` 与 `0.4.1-alpha.1` 等多代宿主上都能正确打包、安装并完成 `--dump-config` 组合。

## 快速上手

1. 离线运行静态清单与 patch 门禁（零网络、零写入）：

```bash
npx dsh-plugin-ci check .
npx dsh-plugin-ci check ./my-plugin --json
```

2. 运行跨 DSH 版本隔离安装矩阵（需本机 `npm` 与可访问的包源或本地缓存）：

```bash
npx dsh-plugin-ci matrix . --versions 0.4.0-rc.1,0.4.1-alpha.1
npx dsh-plugin-ci matrix . --versions 0.4.0-rc.1,0.4.1-alpha.1 --json --keep
```

3. 在 GitHub Actions 中直接引用仓库内置的 `action.yml`：

```yaml
- uses: PerryLink/dsh-plugin-ci@main
  with:
    versions: "0.4.0-rc.1,0.4.1-alpha.1"
```

## 命令与参数

| 命令 | 必填/可选参数 | 作用说明 |
| --- | --- | --- |
| `dsh-plugin-ci check [dir]` | `[--json]` | 静态校验 `package.json`、`dsh.bundle.patch`、`README.md`、`LICENSE` 及 patch 行结构；不执行插件代码 |
| `dsh-plugin-ci matrix [dir]` | `--versions <a,b>` `[--json]` `[--keep]` | 将目标插件 `npm pack` 后分别安装进各版本隔离 `DSH_HOME` profile，并执行 `--dump-config` 验证组合；`--keep` 保留临时工作目录便于排错 |

**退出码**：`0` 全部通过；`1` 门禁存在 `error` 或矩阵任一版本失败；`2` 参数错误或运行异常。

## 安全边界与兼容性

- **运行形态**：独立 Node ESM CLI（`bin/dsh-plugin-ci.mjs`）+ GitHub Action（`action.yml`），不需要通过 `dsh plugin add` 挂载到宿主 profile。
- **隔离沙箱**：`matrix` 在独立临时 `DSH_HOME` 目录中完成打包与安装测试，不触碰用户本地真实的 DSH 配置目录。
- **零遥测**：除 `matrix` 按需通过 npm 拉取指定版本的 DSH CLI 外，不向第三方发送任何遥测数据。
- **兼容性**：Node.js `^24.22.3 || >=26.13.1`；支持对 `0.3.x`、`0.4.0-rc.x` 及 `0.4.1-alpha.1` 宿主版本跑兼容矩阵。

## 开发与许可证

```bash
pnpm install
pnpm test
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证发布。
