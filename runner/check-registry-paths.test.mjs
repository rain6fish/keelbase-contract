// SPDX-License-Identifier: Apache-2.0
// CLI contract tests for the registry-path gate: the positive tree passes, a v1 entry whose `schema`
// names no `$id` fails, and a v1/v2 pair landing on different files fails. Each case builds a throwaway
// registry tree in `os.tmpdir()` and drives the real command with `--root`.
//
// registry 路径闸的 CLI 契约测试：正例树通过；v1 某条的 `schema` 命中不到任何 `$id` 时退 1；v1/v2 同一 id
// 落到不同文件时退 1。每个用例在 `os.tmpdir()` 里建一棵一次性 registry 树，用 `--root` 驱动真正会跑的命令。
//
// usage: node --test runner/check-registry-paths.test.mjs

import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('./check-registry-paths.mjs', import.meta.url))

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

// Two entries: `a` exercises an `$id` that is not the file name, `b` an `$id` that is.
// 两条：`a` 的 `$id` 与文件名不同，`b` 的 `$id` 就是文件名。
function makeTree(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'registry-paths-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  writeJson(path.join(dir, 'schemas/v3/a.schema.json'), { $id: 'a-v3.schema.json' })
  writeJson(path.join(dir, 'schemas/v3/b.schema.json'), { $id: 'b.schema.json' })
  writeJson(path.join(dir, 'wire-schema-registry.json'), {
    registryVersion: 'v1',
    schemasDir: 'schemas/',
    objects: [
      { id: 'a', version: 'v3', schema: 'a-v3.schema.json' },
      { id: 'b', version: 'v3', schema: 'b.schema.json' },
    ],
  })
  writeJson(path.join(dir, 'wire-schema-registry-v2.json'), {
    registryVersion: 'v2',
    schemasDir: 'schemas/',
    objects: [
      { id: 'a', version: 'v3', schema: 'a.schema.json' },
      { id: 'b', version: 'v3', schema: 'b.schema.json' },
    ],
  })
  return dir
}

function runGate(dir) {
  const r = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', dir], { encoding: 'utf8' })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}

function editJson(file, mutate) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  mutate(data)
  writeJson(file, data)
}

test('the positive tree passes both encodings and the cross-assertion', (t) => {
  const dir = makeTree(t)
  const r = runGate(dir)
  assert.equal(r.status, 0, r.out)
  assert.match(r.out, /v1 2\/2/)
  assert.match(r.out, /v2 2\/2/)
  assert.match(r.out, /交叉断言 2\/2/)
})

test('a v1 schema that names no $id exits 1', (t) => {
  const dir = makeTree(t)
  editJson(path.join(dir, 'wire-schema-registry.json'), (reg) => {
    reg.objects[0].schema = 'nope.schema.json'
  })
  const r = runGate(dir)
  assert.equal(r.status, 1, r.out)
  assert.match(r.out, /v1 1\/2/)
})

test('a v1/v2 pair landing on different files exits 1', (t) => {
  const dir = makeTree(t)
  // A second file for `a`, so v2 can resolve by path while pointing elsewhere than v1's `$id` does.
  // 给 `a` 再加一个文件，好让 v2 能按路径解析、却指向与 v1 的 `$id` 不同的文件。
  writeJson(path.join(dir, 'schemas/v2/a.schema.json'), { $id: 'a.schema.json' })
  editJson(path.join(dir, 'wire-schema-registry-v2.json'), (reg) => {
    reg.objects[0].version = 'v2'
  })
  const r = runGate(dir)
  assert.equal(r.status, 1, r.out)
  assert.match(r.out, /交叉断言 1\/2/)
})
