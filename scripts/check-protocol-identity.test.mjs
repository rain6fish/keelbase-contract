// SPDX-License-Identifier: Apache-2.0
// Tests for the protocol version identity check: the CLI's exit codes on whole throwaway repositories,
// the three spellings of one version, a real difference that must stay red, and the malformed values
// that must fail closed. The normalization itself is the contract repository's single source
// (`runner/lib/protocol-algorithms.mjs`), so the vector that pins it is replayed here too.
//
// 协议版本身份检查的测试：在完整的临时仓上驱动 CLI 的退出码、同一版本的三种写法、必须保持红的真差异，
// 以及必须 fail-closed 的畸形值。归一本身是契约仓的单源（`runner/lib/protocol-algorithms.mjs`），
// 所以钉住它的向量也在这里重放一遍。
//
// usage: node --test scripts/check-protocol-identity.test.mjs
//        KEELBASE4J_DIR=<KeelBase4J checkout> node --test scripts/check-protocol-identity.test.mjs

import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { readVersion, compareVersions, judgeIdentity } from './check-protocol-identity.mjs'

const SCRIPT = fileURLToPath(new URL('./check-protocol-identity.mjs', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const VECTOR = path.join(REPO_ROOT, 'version-normalize-v1-vector.json')

function git(cwd, args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`)
  return r.stdout
}

/**
 * A throwaway repository with one commit (so tags resolve) and the tags named. It carries only what the
 * checker reads: `package.json` and `CHANGELOG.md`. `field` omitted means the key is absent.
 *
 * 一个临时仓：一次提交（tag 才解析得到）加上给定的 tag。里面只有检查器会读的两样：`package.json`
 * 与 `CHANGELOG.md`。`field` 省略即该键不存在。
 */
function makeRepo({ field, changelog = '## v1.29.0 — 2026-12-17\n', tags = ['v1.29.0'] }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'protocol-identity-'))
  git(dir, ['-c', 'init.defaultBranch=main', 'init', '-q', '.'])
  git(dir, ['config', 'user.name', 't'])
  git(dir, ['config', 'user.email', 't@t'])
  const pkg = { name: 'fixture', version: '1.1.0' }
  if (field !== undefined) pkg.keelbaseProtocolVersion = field
  fs.writeFileSync(path.join(dir, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), changelog, 'utf8')
  git(dir, ['add', '.'])
  git(dir, ['commit', '-q', '-m', 'fixture'])
  for (const tag of tags) git(dir, ['tag', tag])
  return dir
}

function run(args, cwd = REPO_ROOT) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' })
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' }
}

function verify(fixture, expectedStatus) {
  const dir = makeRepo(fixture)
  try {
    const result = run(['--root', dir])
    const output = `${result.stdout}${result.stderr}`
    assert.equal(result.status, expectedStatus, `exit ${result.status} (wanted ${expectedStatus}): ${output}`)
    return output
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test('one version, three spellings: the two sides are normalized before they are compared', () => {
  assert.equal(readVersion('1.29.0').normalized, readVersion('v1.29.0').normalized)
  assert.equal(readVersion('v1.29.0').normalized, readVersion('V1.29.0').normalized)
  assert.equal(compareVersions('v1.29.0', '1.29.0'), 0)
  assert.equal(compareVersions('v1.29.0', 'v1.29.0'), 0)
  assert.equal(compareVersions('1.29.0', '1.29.0'), 0)
  assert.equal(compareVersions('  v1.29.0 ', '1.29.0'), 0)
})

test('a real difference still ranks, and does not rank as equal', () => {
  assert.equal(compareVersions('v1.29.0', 'v1.29.1'), -1)
  assert.equal(compareVersions('1.30.0', 'v1.29.9'), 1)
  assert.throws(() => compareVersions('vv1.29.0', '1.29.0'), /malformed/)
})

test('every case of the shared vector holds here', () => {
  const vector = JSON.parse(fs.readFileSync(VECTOR, 'utf8'))
  assert.ok(Array.isArray(vector.cases) && vector.cases.length > 0, 'vector has cases')
  for (const c of vector.cases) {
    const actual = readVersion(c.in)
    assert.deepEqual(actual, { normalized: c.expect.normalized, valid: c.expect.valid }, `case ${c.id}`)
  }
})

test('CLI: bare field, v CHANGELOG and v tag agree', () => {
  verify({ field: '1.29.0' }, 0)
})

test('CLI: v field, v CHANGELOG and v tag agree', () => {
  verify({ field: 'v1.29.0' }, 0)
})

test('CLI: uppercase V field agrees', () => {
  verify({ field: 'V1.29.0' }, 0)
})

test('CLI: a field behind the latest tag is still red', () => {
  const output = verify({ field: '1.28.0', changelog: '## v1.28.0\n', tags: ['v1.28.0', 'v1.29.0'] }, 1)
  assert.match(output, /behind/)
})

test('CLI: a field ahead of the latest tag is a release candidate', () => {
  const output = verify({ field: '1.30.0', changelog: '## v1.30.0\n', tags: ['v1.29.0'] }, 0)
  assert.match(output, /WARN/)
})

test('CLI: the field disagreeing with the CHANGELOG top entry is red', () => {
  verify({ field: '1.29.0', changelog: '## v1.28.0\n', tags: ['v1.29.0'] }, 1)
})

test('CLI: no release tag is a warning, not a failure', () => {
  const output = verify({ field: '1.29.0', tags: [] }, 0)
  assert.match(output, /WARN/)
})

test('CLI: malformed values fail closed instead of comparing as different', () => {
  verify({ field: 'vv1.29.0' }, 2)
  verify({ field: '1.29' }, 2)
  verify({ field: '1.29.0-rc1' }, 2)
  verify({ field: '' }, 2)
})

test('CLI: a missing field is a failure, not a silent pass', () => {
  verify({ field: undefined }, 1)
})

test('CLI: an unreadable root and an unknown argument are usage errors', () => {
  const missing = path.join(os.tmpdir(), 'protocol-identity-does-not-exist')
  assert.equal(run(['--root', missing]).status, 2)
  assert.equal(run(['--wat']).status, 2)
  assert.equal(run(['--root']).status, 2)
})

test('judgeIdentity reports the same verdicts without the filesystem', () => {
  assert.equal(judgeIdentity({ field: '1.29.0', changelog: '## v1.29.0\n', tags: ['v1.29.0'] }).code, 0)
  assert.equal(judgeIdentity({ field: 'v1.29.0', changelog: '## v1.29.0\n', tags: ['v1.29.0'] }).code, 0)
  assert.equal(judgeIdentity({ field: '1.28.0', changelog: '## v1.28.0\n', tags: ['v1.29.0'] }).code, 1)
  assert.equal(judgeIdentity({ field: 'vv1.29.0', changelog: '## v1.29.0\n', tags: ['v1.29.0'] }).code, 2)
})

// The same rule is implemented a second time, in bash, for the Java runtime's jar check
// (`KeelBase4J/scripts/check-jar-contract-version.sh`). That script is not importable and the two
// repositories do not share code, so the alignment is proven instead of assumed: when a KeelBase4J
// checkout is named, its own `normalize_version()` runs on every vector input and must land on the
// same normalized value as this repository's single source.
//
// 同一条规则在 Java 运行时的 jar 检查里还有一份 bash 实现（`KeelBase4J/scripts/check-jar-contract-version.sh`）。
// 那个脚本不可 import，两仓也不共享代码，所以对齐是**被证明**的而不是假定的：给出 KeelBase4J 检出时，
// 用它的 `normalize_version()` 跑每一个向量输入，归一的落点必须与本仓单源一致。
const KEELBASE4J_DIR = process.env.KEELBASE4J_DIR

test(
  'the 4J bash normalizer agrees with this repository on every vector input',
  { skip: KEELBASE4J_DIR ? false : 'set KEELBASE4J_DIR to a KeelBase4J checkout' },
  () => {
    const script = path.join(KEELBASE4J_DIR, 'scripts', 'check-jar-contract-version.sh')
    const source = fs.readFileSync(script, 'utf8')
    const match = source.match(/^normalize_version\(\) \{\n[\s\S]*?\n\}\n/m)
    assert.ok(match, `no normalize_version() in ${script}`)

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'protocol-identity-bash-'))
    try {
      const helper = path.join(dir, 'normalize.sh')
      fs.writeFileSync(helper, `#!/usr/bin/env bash\nset -u\n${match[0]}\nnormalize_version "$1"\n`, 'utf8')
      const vector = JSON.parse(fs.readFileSync(VECTOR, 'utf8'))
      for (const c of vector.cases) {
        const r = spawnSync('bash', [helper, c.in], { encoding: 'utf8' })
        assert.equal(r.status, 0, `bash failed on ${c.id}: ${r.stderr}`)
        assert.equal(
          r.stdout.replace(/\r?\n$/, ''),
          readVersion(c.in).normalized,
          `4J and this repository disagree on ${c.id}`,
        )
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  },
)
