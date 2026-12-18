#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * Assert the protocol version identity: the top CHANGELOG entry, the
 * `keelbaseProtocolVersion` field, and the latest release tag agree.
 *
 * Warn-only when the field is ahead of every tag (a release candidate that has
 * not been tagged yet); fail when the field is behind the latest tag or
 * disagrees with the CHANGELOG. package.json's `version` is packaging-only and
 * is never treated as the protocol version.
 *
 * —— 中文 ——
 * 断言协议版本身份：CHANGELOG 顶条、`keelbaseProtocolVersion` 字段与最新发布 tag 一致。
 * 字段领先于所有 tag（尚未发布的候选）只告警；字段落后于最新 tag 或与 CHANGELOG 顶条
 * 不一致则失败。`package.json` 的 `version` 只是打包版本，从不被当作协议版本。
 */
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function stop(code, message) {
  const label = code === 0 ? 'OK' : code === 1 ? 'FAIL' : 'UNKNOWN'
  console.error(`${label} ${message}`)
  process.exit(code)
}

function read(path) {
  return readFileSync(join(root, path), 'utf8')
}

function semver(value) {
  return value.replace(/^v/, '').split('.').map((part) => Number(part))
}

function compare(a, b) {
  const left = semver(a)
  const right = semver(b)
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i]
  }
  return 0
}

let pkg
let changelog
try {
  pkg = JSON.parse(read('package.json'))
  changelog = read('CHANGELOG.md')
} catch (error) {
  stop(2, `cannot read package.json/CHANGELOG.md: ${error.message} / 读不出 package.json 或 CHANGELOG.md`)
}

const field = pkg.keelbaseProtocolVersion
if (!field) {
  stop(1, 'package.json has no keelbaseProtocolVersion / package.json 缺 keelbaseProtocolVersion')
}

const topMatch = changelog.match(/^##\s+v(\d+\.\d+\.\d+)\b/m)
if (!topMatch) {
  stop(1, 'CHANGELOG.md has no "## vX.Y.Z" entry / CHANGELOG.md 没有 "## vX.Y.Z" 条目')
}
const top = topMatch[1]

if (top !== field) {
  stop(1, `CHANGELOG top v${top} != keelbaseProtocolVersion ${field} / CHANGELOG 顶条与字段不一致`)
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

const latest = tags.find((tag) => /^v\d+\.\d+\.\d+$/.test(tag))

if (!latest) {
  console.log(`WARN no release tag yet for v${field}; treating it as a release candidate / 尚无 v${field} 发布 tag，按发布候选处理`)
  process.exit(0)
}

if (latest === `v${field}`) {
  console.log(`OK protocol v${field} matches top CHANGELOG and latest tag / 协议 v${field} 与顶条及最新 tag 一致`)
  process.exit(0)
}

if (compare(field, latest) > 0) {
  console.log(`WARN v${field} is ahead of the latest tag ${latest}; release candidate / v${field} 领先于最新 tag ${latest}，按发布候选处理`)
  process.exit(0)
}

stop(1, `keelbaseProtocolVersion ${field} is behind the latest tag ${latest} / 字段落后于最新 tag`)
