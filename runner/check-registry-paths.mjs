#!/usr/bin/env node

// SPDX-License-Identifier: Apache-2.0
/**
 * Registry path resolution — both encodings of `objects[].schema`.
 *
 * v1 (`wire-schema-registry.json`) writes the schema's **`$id`** into that field. For every entry,
 * exactly one file directly under `schemas/<version>/` must carry that `$id`. Three schemas choose an
 * `$id` that differs from their file name — `sse-event` (`sse-event-v3.schema.json`),
 * `confirmation-request` (`confirmation-request-v4.schema.json`) and `my-confirmation-item`
 * (`my-confirmation-item-v3.schema.json`). Reading v1 by file name therefore looks like three broken
 * links; it is the field's meaning, not a typo, and the `-vN` spelling is each schema's own `$id`.
 *
 * v2 (`wire-schema-registry-v2.json`) writes the **bare file name**, resolved as
 * `schemas/<version>/<schema>` with the entry's own `version` beside it.
 *
 * Both are checked, and each v1 entry must land on the same file as its v2 twin — one registry cannot
 * point at one file while the other points at another. Nothing else checks this: `verify-full-profile.mjs`
 * keys schemas by `$id`, and `verify-protocol-conformance.mjs` reads vectors.
 *
 * Report-only by default; `--strict` exits 1 on any failure. `package.json` runs the strict form.
 * `--root <dir>` points the gate at another tree; `check-registry-paths.test.mjs` uses it for the
 * positive case and the two falsifications.
 *
 * Usage:  node runner/check-registry-paths.mjs            # report-only, always exit 0
 *         node runner/check-registry-paths.mjs --strict   # exit 1 on any failure
 *         node runner/check-registry-paths.mjs --root <dir>
 *
 * ── 中文 ────────────────────────────────────────────────────────────────────────
 *
 * **registry 路径解析 —— `objects[].schema` 的两套编码。**
 *
 * v1（`wire-schema-registry.json`）在该字段装的是 schema 自己的 **`$id`**。每条登记项，`schemas/<version>/`
 * 顶层**恰好一个**文件的 `$id` 必须等于它。有三个 schema 的 `$id` 与文件名不同 —— `sse-event`
 * （`sse-event-v3.schema.json`）、`confirmation-request`（`confirmation-request-v4.schema.json`）、
 * `my-confirmation-item`（`my-confirmation-item-v3.schema.json`）。所以按文件名读 v1 会看到三条「断链」；
 * 那是**字段语义**，不是打字错误，`-vN` 是各 schema 自己定的 `$id`。
 *
 * v2（`wire-schema-registry-v2.json`）写的是**裸文件名**，按 `schemas/<version>/<schema>` 解析，
 * 版本由条目自己的 `version` 带。
 *
 * 两套都核，且每条 v1 必须与 v2 同一个 id 落在**同一个文件**上 —— 一份索引指一个文件、另一份指另一个，不行。
 * 别处都不查这一点：`verify-full-profile.mjs` 按 `$id` 建索引，`verify-protocol-conformance.mjs` 读的是语料。
 *
 * 默认**只报告**；`--strict` 对任何一处失败退 1。`package.json` 跑的就是 strict 那一档。
 * `--root <dir>` 把门指向另一棵树；`check-registry-paths.test.mjs` 用正例与两处证伪来驱动它。
 *
 * 用法：node runner/check-registry-paths.mjs            # 只报告，恒退 0
 *       node runner/check-registry-paths.mjs --strict   # 任何一处失败即退 1
 *       node runner/check-registry-paths.mjs --root <dir>
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const rootFlag = argv.indexOf('--root');
const ROOT = rootFlag >= 0 && argv[rootFlag + 1] ? resolve(argv[rootFlag + 1]) : resolve(__dirname, '..');
const STRICT = argv.includes('--strict');

const V1 = 'wire-schema-registry.json';
const V2 = 'wire-schema-registry-v2.json';

const v1 = JSON.parse(readFileSync(join(ROOT, V1), 'utf8'));
const v2 = JSON.parse(readFileSync(join(ROOT, V2), 'utf8'));

// One read per version directory, top level only: sample fixtures live in `samples/`.
// 每个版本目录只读一次，且只看顶层：样例夹具在 `samples/` 里。
const idIndex = new Map();
function idsFor(version) {
  if (idIndex.has(version)) return idIndex.get(version);
  const dir = resolve(ROOT, v1.schemasDir, version);
  const byId = new Map();
  if (existsSync(dir)) {
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.schema.json')) continue;
      const id = JSON.parse(readFileSync(join(dir, name), 'utf8')).$id;
      if (typeof id !== 'string') continue;
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(name);
    }
  }
  idIndex.set(version, byId);
  return byId;
}

const v1Failures = [];
const v1Landed = new Map();
for (const obj of v1.objects) {
  const hits = idsFor(String(obj.version)).get(obj.schema) ?? [];
  if (hits.length !== 1) {
    v1Failures.push({ id: obj.id, version: obj.version, schema: obj.schema, hits });
    continue;
  }
  v1Landed.set(obj.id, `schemas/${obj.version}/${hits[0]}`);
}

const v2Failures = [];
const v2Landed = new Map();
for (const obj of v2.objects) {
  const path = join(ROOT, v2.schemasDir, String(obj.version), obj.schema);
  if (!existsSync(path)) {
    v2Failures.push({ id: obj.id, schema: obj.schema, tried: path });
    continue;
  }
  v2Landed.set(obj.id, `schemas/${obj.version}/${obj.schema}`);
}

const v2ById = new Map(v2.objects.map((o) => [o.id, o]));
const crossFailures = [];
for (const obj of v1.objects) {
  if (!v2ById.has(obj.id)) {
    crossFailures.push({ id: obj.id, reason: 'v2 has no entry with this id' });
    continue;
  }
  const a = v1Landed.get(obj.id);
  const b = v2Landed.get(obj.id);
  // An entry its own section could not resolve is already reported there; do not double-count it.
  // 各自那一段已经解析不出的条目，那边已经报过；这里不重复计。
  if (a && b && a !== b) crossFailures.push({ id: obj.id, v1: a, v2: b });
}

console.log(`═══ registry 路径解析（${STRICT ? 'strict' : 'report-only'}）═══`);
console.log(`  v1: ${V1} · ${v1.objects.length} objects · schema 装 $id`);
console.log(`  v2: ${V2} · ${v2.objects.length} objects · schema 装路径`);

for (const f of v1Failures) {
  console.log(`  ✗ v1 ${f.id}: schema "${f.schema}" 在 schemas/${f.version}/ 下命中 ${f.hits.length} 个 $id`);
}
for (const f of v2Failures) {
  console.log(`  ✗ v2 ${f.id} -> ${f.schema}`);
  console.log(`       tried: ${f.tried.replace(ROOT, '.').replace(/\\/g, '/')}`);
}
for (const f of crossFailures) {
  console.log(f.reason ? `  ✗ v1↔v2 ${f.id}: ${f.reason}` : `  ✗ v1↔v2 ${f.id}: v1 落 ${f.v1}，v2 落 ${f.v2}`);
}

const okV1 = v1.objects.length - v1Failures.length;
const okV2 = v2.objects.length - v2Failures.length;
const okCross = v1.objects.length - crossFailures.length;
const mark = (n, total) => (n === total ? '✓' : '✗');

console.log(`${mark(okV1, v1.objects.length)} v1 ${okV1}/${v1.objects.length} 条 schema 恰好命中一个文件的 $id`);
console.log(`${mark(okV2, v2.objects.length)} v2 ${okV2}/${v2.objects.length} 条按路径命中实存文件`);
console.log(`${mark(okCross, v1.objects.length)} v1↔v2 交叉断言 ${okCross}/${v1.objects.length} 条落在同一文件`);

const total_ = v1Failures.length + v2Failures.length + crossFailures.length;
if (STRICT && total_ > 0) process.exit(1);
