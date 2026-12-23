#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * Assert the protocol version identity: the top CHANGELOG entry, the
 * `keelbaseProtocolVersion` field, and the latest release tag agree.
 *
 * Every comparison here is between two machine values, so both sides go through
 * `normalizeContractVersion` from `runner/lib/protocol-algorithms.mjs` — the single source that
 * `version-normalize-v1-vector.json` pins — before they are compared. The CHANGELOG heading and the
 * tag keep their display form (`vX.Y.Z`); the field may be written either way. A value that is not
 * exactly `X.Y.Z` after normalization is malformed and fails closed (exit 2) rather than being
 * compared as merely different.
 *
 * Warn-only when the field is ahead of every tag (a release candidate that has
 * not been tagged yet); fail when the field is behind the latest tag or
 * disagrees with the CHANGELOG. package.json's `version` is packaging-only and
 * is never treated as the protocol version.
 *
 * —— 中文 ——
 * 断言协议版本身份：CHANGELOG 顶条、`keelbaseProtocolVersion` 字段与最新发布 tag 一致。
 *
 * 这里的每一处比较都是两个机器值之间的比较，故两侧都先过 `runner/lib/protocol-algorithms.mjs` 的
 * `normalizeContractVersion` —— 与 `version-normalize-v1-vector.json` 钉住的是同一份单源 —— 再比。
 * CHANGELOG 标题与 tag 保持展示形态（`vX.Y.Z`），字段两种写法都接受。归一后不是恰为 `X.Y.Z` 的值
 * 是畸形，fail-closed（exit 2），不会被当作「只是不同」去比较。
 *
 * 字段领先于所有 tag（尚未发布的候选）只告警；字段落后于最新 tag 或与 CHANGELOG 顶条
 * 不一致则失败。`package.json` 的 `version` 只是打包版本，从不被当作协议版本。
 *
 * usage: node scripts/check-protocol-identity.mjs [--root <dir>]
 */
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { normalizeContractVersion, isContractVersion } from '../runner/lib/protocol-algorithms.mjs'

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Normalize one side and say whether it is a legal contract version afterwards. Callers must branch
 * on `valid` before comparing: a malformed value is not a difference, it is an unknown.
 *
 * 归一其中一侧，并说明归一后是否为合法契约版本。调用方必须先看 `valid` 再比较：畸形值不是「不同」，
 * 而是「未知」。
 */
export function readVersion(value) {
  const normalized = normalizeContractVersion(value)
  return { normalized, valid: isContractVersion(normalized) }
}

/**
 * Compare two legal contract versions numerically. Both sides are normalized first, so `v1.29.0`
 * and `1.29.0` are the same version; a malformed side throws instead of ranking somewhere arbitrary.
 *
 * 按数值比较两个合法契约版本。两侧都先归一，故 `v1.29.0` 与 `1.29.0` 是同一个版本；畸形的一侧抛错，
 * 而不是排到一个任意的位置。
 */
export function compareVersions(a, b) {
  const left = readVersion(a)
  const right = readVersion(b)
  if (!left.valid || !right.valid) {
    throw new Error(`cannot compare malformed versions: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`)
  }
  const l = left.normalized.split('.').map(Number)
  const r = right.normalized.split('.').map(Number)
  for (let i = 0; i < 3; i += 1) {
    if (l[i] !== r[i]) return l[i] - r[i]
  }
  return 0
}

/**
 * The verdict for one (field, CHANGELOG, tags) triple. `label` is the word printed; `code` is the exit
 * code: 0 accepted, 1 a disagreement, 2 a value that cannot be judged (malformed or unreadable).
 *
 * 一组 (字段, CHANGELOG, tags) 的判决。`label` 是打印的判词；`code` 是退出码：0 接受、1 不一致、
 * 2 判不了（畸形或读不出）。
 */
export function judgeIdentity({ field, changelog, tags }) {
  if (field === undefined || field === null) {
    return {
      code: 1,
      label: 'FAIL',
      message: 'package.json has no keelbaseProtocolVersion / package.json 缺 keelbaseProtocolVersion',
    }
  }

  const fieldVersion = readVersion(field)
  if (!fieldVersion.valid) {
    return {
      code: 2,
      label: 'UNKNOWN',
      message:
        `keelbaseProtocolVersion ${JSON.stringify(field)} is not a contract version after ` +
        `normalization (${JSON.stringify(fieldVersion.normalized)}) / ` +
        `keelbaseProtocolVersion 归一后不是契约版本`,
    }
  }

  // The heading is a display string, so it keeps its `v`; it still goes through the same
  // normalization before the comparison.
  //
  // 标题是展示串，故保留 `v`；比较前仍然过同一套归一。
  const topMatch = changelog.match(/^##\s+(v\d+\.\d+\.\d+)\b/m)
  if (!topMatch) {
    return {
      code: 1,
      label: 'FAIL',
      message: 'CHANGELOG.md has no "## vX.Y.Z" entry / CHANGELOG.md 没有 "## vX.Y.Z" 条目',
    }
  }
  const top = readVersion(topMatch[1])

  if (top.normalized !== fieldVersion.normalized) {
    return {
      code: 1,
      label: 'FAIL',
      message:
        `CHANGELOG top ${topMatch[1]} != keelbaseProtocolVersion ${field} ` +
        `(normalized ${top.normalized} vs ${fieldVersion.normalized}) / ` +
        `CHANGELOG 顶条与字段不一致`,
    }
  }

  const latest = tags.find((tag) => /^v\d+\.\d+\.\d+$/.test(tag))

  if (!latest) {
    return {
      code: 0,
      label: 'WARN',
      message:
        `no release tag yet for v${fieldVersion.normalized}; treating it as a release candidate / ` +
        `尚无 v${fieldVersion.normalized} 发布 tag，按发布候选处理`,
    }
  }

  const latestVersion = readVersion(latest)

  if (latestVersion.normalized === fieldVersion.normalized) {
    return {
      code: 0,
      label: 'OK',
      message:
        `protocol v${fieldVersion.normalized} matches top CHANGELOG and latest tag ${latest} / ` +
        `协议 v${fieldVersion.normalized} 与顶条及最新 tag 一致`,
    }
  }

  if (compareVersions(fieldVersion.normalized, latestVersion.normalized) > 0) {
    return {
      code: 0,
      label: 'WARN',
      message:
        `v${fieldVersion.normalized} is ahead of the latest tag ${latest}; release candidate / ` +
        `v${fieldVersion.normalized} 领先于最新 tag ${latest}，按发布候选处理`,
    }
  }

  return {
    code: 1,
    label: 'FAIL',
    message:
      `keelbaseProtocolVersion ${field} is behind the latest tag ${latest} / ` +
      `字段落后于最新 tag`,
  }
}

function stop(code, message) {
  const label = code === 0 ? 'OK' : code === 1 ? 'FAIL' : 'UNKNOWN'
  console.error(`${label} ${message}`)
  process.exit(code)
}

function parseArgs(argv) {
  let root = REPO_ROOT
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--root') {
      const value = argv[i + 1]
      if (!value) stop(2, '--root needs a directory / --root 需要一个目录')
      root = resolve(value)
      i += 1
    } else if (arg === '--help' || arg === '-h') {
      console.log('usage: node scripts/check-protocol-identity.mjs [--root <dir>]')
      process.exit(0)
    } else {
      stop(2, `unknown argument ${arg} / 未知参数 ${arg}`)
    }
  }
  return { root }
}

function read(root, path) {
  return readFileSync(join(root, path), 'utf8')
}

function main(argv) {
  const { root } = parseArgs(argv)

  let pkg
  let changelog
  try {
    pkg = JSON.parse(read(root, 'package.json'))
    changelog = read(root, 'CHANGELOG.md')
  } catch (error) {
    stop(2, `cannot read package.json/CHANGELOG.md: ${error.message} / 读不出 package.json 或 CHANGELOG.md`)
  }

  let tags = []
  try {
    tags = execFileSync('git', ['-C', root, 'tag', '--list', 'v*', '--sort=-v:refname'], {
      encoding: 'utf8',
    })
      .split(/\r?\n/)
      .filter(Boolean)
  } catch {
    tags = []
  }

  const verdict = judgeIdentity({ field: pkg.keelbaseProtocolVersion, changelog, tags })
  const line = `${verdict.label} ${verdict.message}`
  if (verdict.code === 0) {
    console.log(line)
  } else {
    console.error(line)
  }
  process.exit(verdict.code)
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href

if (invokedDirectly) {
  main(process.argv.slice(2))
}
