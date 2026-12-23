#!/usr/bin/env node

// SPDX-License-Identifier: Apache-2.0
/**
 * AI Governance Protocol Conformance: the protocol's own conformance suite.
 *
 * Deterministic and language-neutral. What it reads is the contract and nothing else — the frozen
 * machine-checkable vectors at this repository's root (the prose specification lives with the product
 * documentation, `docs/protocols/ai-governance-protocol.md` in the main repository):
 *   1. audit hash chain (§2): canonicalJSON / hash / legacy derivation / chain verification (tamper detection).
 *   2. delegation token (§3): JWT HS256 signing + independent verification (aud / iss / exp / sub prefix).
 *   3. tool risk tiering (§4): resolveRiskLevel derivation + RISK_STRATEGY + requiresConfirmation.
 *   4. governance binding (§4.3/§4.4): strategy → gate-outcome semantics + the authorization deny vocabulary.
 *   5. evidence signed bytes: package/root fixed-key-order serialization, root digest, side-effect anchor.
 *
 * The algorithms are this repository's single source (`runner/lib/protocol-algorithms.mjs`) — the same
 * source the vector generator over in the runtime repository imports. A vector edited by hand is caught
 * by that generator's `--check` gate; a case whose expected value stops following the algorithms is
 * caught here.
 *
 * History: the assertions were moved onto the vectors on 2026-09-09 (CE-1); before that they were written
 * against one implementation by hand.
 *
 * Usage: node runner/verify-protocol-conformance.mjs
 * Output: reports/protocol-conformance-<ts>.json + .md (machine-readable, gitignored)
 *
 * 协议合规认证套件：确定性、语言无关。它读的只有契约本身 —— 本仓根目录下冻结的机器可校验语料
 * （散文规格随产品文档走，在主仓 `docs/protocols/ai-governance-protocol.md`）：
 *   1. 审计哈希链（§2）：canonicalJSON / hash / legacy 派生 / 链校验（篡改检测）。
 *   2. 委托 token（§3）：JWT HS256 签发 + 独立验签（aud 限定 / iss / exp / sub 前缀）。
 *   3. 工具风险分级（§4）：resolveRiskLevel 派生 + RISK_STRATEGY + requiresConfirmation。
 *   4. 治理绑定（§4.3/§4.4）：策略→放行决策语义 + 授权拒绝依据词表。
 *   5. 证据入签字节：证据包/证据根固定键序序列化、root 摘要、副作用锚。
 *
 * 算法来自本仓的单源（`runner/lib/protocol-algorithms.mjs`）—— 与 runtime 仓那个语料生成器
 * import 的是同一份。手改语料由那边的生成器 `--check` 门禁拦；用例的期望值不再跟随算法，由这里拦。
 *
 * 沿革：断言在 2026-09-09（CE-1）改为跑在语料上；此前是对着某一实现手写的。
 *
 * 用法：node runner/verify-protocol-conformance.mjs
 * 输出：reports/protocol-conformance-<ts>.json + .md（机器可读，已 gitignore）
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canonicalJSON,
  legacyChainKey,
  chainHash,
  verifyChain,
  signJwt,
  verifyJwt,
  RISK_STRATEGY,
  resolveRiskLevel,
  needsConfirmation,
  normalizeContractVersion,
  isContractVersion,
  evidencePackageSignedBytes,
  evidenceRootSignedBytes,
  evidenceRootDigest,
  sideEffectAnchor,
} from './lib/protocol-algorithms.mjs';
import { mdCell } from './lib/md-table.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
// The repository root is the contract itself; in the runtime repository this pointed at specs/protocol.
// 本仓根就是契约本身；在主仓时这里指向 specs/protocol。
const SPECS = (name) => JSON.parse(readFileSync(resolve(__dirname, `../${name}`), 'utf8'));

const startMs = Date.now();
const results = [];
const ok = (name, detail = '') => { results.push({ name, pass: true, detail }); console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`); };
const bad = (name, detail = '') => { results.push({ name, pass: false, detail }); console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`); };

console.log('═══ AI Governance Protocol Conformance（A1 · CE-1 语料驱动）═══\n');

/* ═══════════ 审计哈希链（协议 §2）——canonical 金样本 + hash 向量 ═══════════ */

console.log('─ 审计哈希链（协议 §2）─');

const canonicalVectors = SPECS('canonical-json-v1-vector.json');
for (const c of canonicalVectors.cases) {
  const got = canonicalJSON(c.input);
  got === c.canonicalBytes ? ok(c.name, got) : bad(c.name, `期望 ${c.canonicalBytes}，实得 ${got}`);
}

const hashVectors = SPECS('audit-hash-v1-vector.json');
for (const c of hashVectors.cases) {
  switch (c.kind) {
    case 'hex': {
      const got = chainHash(c.key, c.prevHash, c.payload);
      /^[0-9a-f]{64}$/.test(got) && got === c.expectHex
        ? ok(c.name, got.slice(0, 16) + '…')
        : bad(c.name, `期望 ${c.expectHex}，实得 ${got}`);
      break;
    }
    case 'determinism': {
      const h1 = chainHash(c.key, c.prevHash, c.payload);
      const h2 = chainHash(c.key, c.prevHash, c.payload);
      h1 === h2 && h1 === c.expectHex ? ok(c.name, '') : bad(c.name, `两次不一致或 ≠ 金样本（${h1}/${h2}）`);
      break;
    }
    case 'tamper': {
      const hA = chainHash(c.key, c.prevHash, c.payloadA);
      const hB = chainHash(c.key, c.prevHash, c.payloadB);
      hA !== hB ? ok(c.name, '') : bad(c.name, '篡改前后 hash 相同（异常）');
      break;
    }
    case 'genesis': {
      const genesisHash = chainHash(c.key, null, c.payload);
      const emptyStrHash = chainHash(c.key, '', c.payload);
      genesisHash !== emptyStrHash
        ? ok(c.name, '')
        : bad(c.name, 'genesis 与空串应产生不同 hash');
      break;
    }
    case 'legacy': {
      const got = legacyChainKey(c.secret);
      got === c.expectHex && /^[0-9a-f]{64}$/.test(got)
        ? ok(c.name, got.slice(0, 16) + '…')
        : bad(c.name, `期望 ${c.expectHex}，实得 ${got}`);
      break;
    }
    case 'chain': {
      const rows = c.rows;
      const keys = c.keys;
      const payloadFor = (row) => (c.payloadOverrides ?? []).find((o) => o.id === row.id)?.payload ?? row.payload;
      const got = verifyChain(rows, keys, payloadFor);
      const pass = c.expect.valid
        ? got.valid && got.checked === c.expect.checked
        : !got.valid && got.brokenIndex === c.expect.brokenIndex;
      pass
        ? ok(c.name, c.expect.valid ? `checked=${got.checked}` : `brokenIndex=${got.brokenIndex}`)
        : bad(c.name, JSON.stringify({ expect: c.expect, got }));
      break;
    }
    default:
      bad(c.name, `未知 kind：${c.kind}`);
  }
}

/* ═══════════ 证据包 / 证据根入签字节——固定键序，不是 canonicalJSON ═══════════ */

console.log('\n─ 证据包 / 证据根入签字节 ─');

const sigVectors = SPECS('evidence-signature-v1-vector.json');
const { packageKey, rootKey } = sigVectors.keyMaterial;
// keyOrders is the order a non-order-preserving JSON reader must reconstruct; keep it honest.
// keyOrders 是非保序 JSON 读取器要重建的键序；这里核它与输入实际顺序一致。
const keysAt = (root, path) => {
  let cur = root;
  for (const seg of path.split('.')) {
    const m = seg.match(/^([A-Za-z0-9_]+)((?:\[\d+\])*)$/);
    if (!m || cur == null) return null;
    cur = cur[m[1]];
    for (const idx of m[2].matchAll(/\[(\d+)\]/g)) cur = cur?.[Number(idx[1])];
  }
  return cur && typeof cur === 'object' && !Array.isArray(cur) ? Object.keys(cur) : null;
};
for (const c of sigVectors.cases) {
  if (c.kind === 'package' || c.kind === 'root') {
    const bytes = c.kind === 'package' ? evidencePackageSignedBytes(c.input) : evidenceRootSignedBytes(c.input);
    const key = c.kind === 'package' ? packageKey : rootKey;
    const gotHmac = createHmac('sha256', key).update(bytes).digest('hex');
    bytes === c.canonicalBytes
      ? ok(`${c.id} 入签字节`, `${bytes.length} bytes`)
      : bad(`${c.id} 入签字节`, `期望 ${c.canonicalBytes}，实得 ${bytes}`);
    gotHmac === c.hmac
      ? ok(`${c.id} HMAC`, gotHmac.slice(0, 16) + '…')
      : bad(`${c.id} HMAC`, `期望 ${c.hmac}，实得 ${gotHmac}`);
  } else if (c.kind === 'digest') {
    const got = evidenceRootDigest(c.anchors);
    got === c.sha256 ? ok(`${c.id} 摘要`, got.slice(0, 16) + '…') : bad(`${c.id} 摘要`, `期望 ${c.sha256}，实得 ${got}`);
  } else if (c.kind === 'side-anchor') {
    const got = sideEffectAnchor(c.effect);
    got === c.sha256 ? ok(`${c.id} 摘要`, got.slice(0, 16) + '…') : bad(`${c.id} 摘要`, `期望 ${c.sha256}，实得 ${got}`);
  } else {
    bad(c.id, `未知 kind：${c.kind}`);
  }
  if (c.keyOrders) {
    const mismatches = Object.entries(c.keyOrders).filter(
      ([p, want]) => JSON.stringify(keysAt(c.input ?? c, p)) !== JSON.stringify(want)
    );
    mismatches.length === 0
      ? ok(`${c.id} keyOrders 与输入一致`, `${Object.keys(c.keyOrders).length} 处`)
      : bad(`${c.id} keyOrders 与输入一致`, mismatches.map(([p]) => p).join(', '));
  }
}

// The digest is over the sorted anchors, not the order they arrived in. Reverse the vector's
// anchors, sort them by kind:rowId, and check the result equals the vector's sha256. This pins the
// comparator the exporter uses (audit-evidence.service.ts) without rewriting the published vector.
// 摘要覆盖排序后的 anchors，不是输入顺序。把 vector 的 anchors 逆序后按 kind:rowId 排序，结果应等于
// vector 的 sha256。这样钉住导出器用的比较器（audit-evidence.service.ts），不改写已发布向量。
const digestCase = sigVectors.cases.find((c) => c.id === 'root-digest-stringify');
if (digestCase) {
  const unsorted = [...digestCase.anchors].reverse();
  const sorted = [...unsorted].sort((a, b) => `${a.kind}:${a.rowId}`.localeCompare(`${b.kind}:${b.rowId}`));
  const got = evidenceRootDigest(sorted);
  got === digestCase.sha256
    ? ok('root-digest-stringify 乱序输入按 kind:rowId 排序后一致', 'reverse → sort')
    : bad('root-digest-stringify 乱序输入按 kind:rowId 排序后一致', `期望 ${digestCase.sha256}，实得 ${got}`);
} else {
  bad('root-digest-stringify 乱序输入按 kind:rowId 排序后一致', 'vector 缺少 digest 用例');
}

/* ═══════════ 委托 token（协议 §3）——claims 模板 + verifier 设置 ═══════════ */

console.log('\n─ 委托 token（协议 §3）─');

const tokenVectors = SPECS('delegation-token-v1-vector.json');
const baseNow = Math.floor(Date.now() / 1000);
for (const c of tokenVectors.cases) {
  const { iatBeforeSec = 60, expAfterSec = 240 } = c.lifetime ?? {};
  const claims = { ...c.claims, iat: baseNow - iatBeforeSec, exp: baseNow + expAfterSec };
  let token = signJwt(claims, c.secret);
  if (c.mutate === 'payload') {
    // 篡改 payload 段（保留原签名）→ 验签必须失败
    const [h, , sig] = token.split('.');
    token = `${h}.${Buffer.from('{"x":1}').toString('base64url')}.${sig}`;
  }
  const res = verifyJwt(token, c.secret, { audience: c.verifier?.audience, now: baseNow });
  let pass = res.ok === c.expect.ok;
  if (pass && c.expect.ok && c.expect.sub) pass = res.payload.sub === c.expect.sub;
  if (pass && c.expect.ok && c.expect.subPrefix) pass = res.payload.sub.startsWith(c.expect.subPrefix);
  if (pass && !c.expect.ok && res.reason) {
    ok(c.name, res.reason);
  } else if (pass) {
    ok(c.name, c.expect.ok ? `sub=${res.payload.sub}` : '');
  } else {
    bad(c.name, `期望 ${JSON.stringify(c.expect)}，实得 ${JSON.stringify(res)}`);
  }
}

/* ═══════════ 工具风险分级（协议 §4） ═══════════ */

console.log('\n─ 工具风险分级（协议 §4）─');

const riskVectors = SPECS('risk-level-v1-vector.json');
const strategiesMatch = JSON.stringify(RISK_STRATEGY) === JSON.stringify(riskVectors.strategies);
strategiesMatch ? ok('RISK_STRATEGY 表与语料一致', '') : bad('RISK_STRATEGY 表与语料一致', '实现与语料 strategies 漂移');
for (const c of riskVectors.cases) {
  const level = resolveRiskLevel(c.in);
  const pass = level === c.expect.level && RISK_STRATEGY[level] === c.expect.strategy && needsConfirmation(level) === c.expect.needsConfirmation;
  pass
    ? ok(c.name, `${level}/${RISK_STRATEGY[level]}`)
    : bad(c.name, `期望 ${JSON.stringify(c.expect)}，实得 ${level}/${RISK_STRATEGY[level]}`);
}

/* ═══════════ 治理绑定（协议 §4.3/§4.4，CE-3 薄片） ═══════════ */

console.log('\n─ 治理绑定（协议 §4.3/§4.4）─');

const bindingVectors = SPECS('governance-binding-v1-vector.json');
{
  const strategies = [...new Set(Object.values(RISK_STRATEGY))].sort();
  const bound = Object.keys(bindingVectors.gateOutcomeByStrategy).sort();
  JSON.stringify(bound) === JSON.stringify(strategies)
    ? ok('gateOutcomeByStrategy 覆盖 RISK_STRATEGY 全部策略值', bound.join(','))
    : bad('gateOutcomeByStrategy 覆盖 RISK_STRATEGY 全部策略值', `期望 ${strategies}，实得 ${bound}`);

  let allOk = true;
  for (const d of bindingVectors.derivation) {
    const o = bindingVectors.gateOutcomeByStrategy[d.strategy];
    const consistent =
      !!o &&
      o.requiresConfirmation === d.requiresConfirmation &&
      (o.requiresConfirmation || o.requiresApproval) === needsConfirmation(d.riskLevel) &&
      o.blocked === (d.strategy === 'block') &&
      o.executes === !(o.requiresConfirmation || o.requiresApproval || o.blocked);
    if (!consistent) {
      allOk = false;
      bad(`绑定一致 ${d.riskLevel}`, JSON.stringify({ derivation: d, outcome: o }));
    }
  }
  allOk &&
    ok(
      'R0..R5 → 策略 → 放行决策 逐级一致（executes/确认/审批/阻断 与 needsConfirmation 互洽）',
      `${bindingVectors.derivation.length} 级`,
    );

  const denies = bindingVectors.denyChecks;
  denies.length > 0 && new Set(denies).size === denies.length
    ? ok('授权拒绝依据词表唯一且非空（可解释授权封闭词汇）', denies.join(','))
    : bad('授权拒绝依据词表唯一且非空', JSON.stringify(denies));
}

/* ═══════════ 审计行的结果码词表（ai-audit-log-row，C-3） ═══════════ */

console.log('\n─ 审计行结果码词表（ai-audit-log-row，C-3）─');

/**
 * Every outcome vector the contract has published, oldest first.
 *
 * A vector is a **published file**, and the additive rule forbids rewriting one — so a vocabulary
 * change ships as a new file beside the old, and every published vector is checked here rather than
 * only the newest. v1 pins the v5 shape; v2 pins the same vocabulary plus `not_executed` (a
 * `tool_call` whose confirmation window closed with no decision — nothing ran, which `failed` never
 * said); v3 adds `failed` on `effect_revoke`; v4 adds the terminal `unknown` — a remote or ambiguous
 * write that failed after it was dispatched, so neither a landed nor a non-landed write can be ruled
 * out.
 *
 * 契约发布过的每一份结果码向量，从旧到新。
 *
 * 向量是**已发布文件**，加性规则不许重写它 —— 故词表变更以新文件并列发布；这里检的是**每一份**
 * 已发布向量，而不只是最新的那份。v1 钉 v5 形态；v2 在同一份词表上加 `not_executed`（确认窗口到期、
 * 无人裁决的 `tool_call` —— 一次都没跑，而 `failed` 从来不是这个意思）；v3 在 `effect_revoke` 上加
 * `failed` —— 一次撤销**尝试失败**要能在链上点名；`revoked` 仍只表示真的撤销了。v4 加终局 `unknown`
 * —— 远端/歧义写在**调用之后**失败，写没落地无法证明，既不当成功、也不当可安全重试的失败。
 */
const OUTCOME_VECTOR_FILES = [
  'ai-audit-log-outcome-v1-vector.json',
  'ai-audit-log-outcome-v2-vector.json',
  'ai-audit-log-outcome-v3-vector.json',
  'ai-audit-log-outcome-v4-vector.json',
];

for (const outcomeVectorFile of OUTCOME_VECTOR_FILES) {
  const outcomeVectors = SPECS(outcomeVectorFile);
  const tag = `[${outcomeVectors.vectorVersion}] `;
  const declared = Object.keys(outcomeVectors.outcomes).sort();
  const grouped = [...new Set(
    Object.entries(outcomeVectors.legalByAction)
      .filter(([action]) => action !== 'any-other-action')
      .flatMap(([, values]) => values),
  )].sort();
  JSON.stringify(grouped) === JSON.stringify(declared)
    ? ok(`${tag}legalByAction 恰好覆盖 outcomes 的每一个值（且不多不少）`, `${declared.length} 值`)
    : bad(`${tag}legalByAction 恰好覆盖 outcomes 的每一个值`, `outcomes=${declared} · grouped=${grouped}`);

  const nullOnlyOutside = Object.entries(outcomeVectors.legalByAction)
    .filter(([, values]) => values.includes(null))
    .map(([action]) => action);
  JSON.stringify(nullOnlyOutside) === JSON.stringify(['any-other-action'])
    ? ok(`${tag}null 只对「非工具行」合法`, 'any-other-action')
    : bad(`${tag}null 只对「非工具行」合法`, JSON.stringify(nullOnlyOutside));

  let casesOk = true;
  for (const c of outcomeVectors.cases) {
    const group = outcomeVectors.legalByAction[c.in.action] ?? outcomeVectors.legalByAction['any-other-action'];
    const isToolAction = c.in.action in outcomeVectors.legalByAction && !group.includes(null);
    const legal = 'outcome' in c.in ? group.includes(c.in.outcome) : c.in.tool !== undefined && isToolAction;
    if (legal !== c.expect.legal) {
      casesOk = false;
      bad(`${tag}${c.name}`, `语料自称 ${c.expect.legal}，按 legalByAction 判为 ${legal}`);
    }
  }
  casesOk && ok(`${tag}每一条 case 与 legalByAction 自洽（合法的被接受、不合法的被拒）`, `${outcomeVectors.cases.length} 条`);
}

/** The newest published vocabulary — what a fresh consumer should read. */
const outcomeVectors = SPECS(OUTCOME_VECTOR_FILES[OUTCOME_VECTOR_FILES.length - 1]);

/**
 * The newest vector is the vocabulary a fresh consumer should read, and the current schema's
 * `outcome` enum must admit exactly that set. One question is answered by two published files, so
 * they are checked against each other rather than each on its own.
 *
 * 最新向量是新消费方该读的词表；当前 schema 的 `outcome` enum 必须恰好容纳同一组值。同一个问题由
 * 两份已发布文件回答，故这里让它们互核，而不是各检各的。
 */
{
  const registry = SPECS('wire-schema-registry.json');
  const rowEntry = registry.objects.find((o) => o.id === 'ai-audit-log-row');
  const rowSchema = SPECS(`schemas/${rowEntry.version}/${rowEntry.schema.split('/').pop()}`);
  const schemaValues = (rowSchema.properties?.outcome?.enum ?? []).filter((v) => v !== null).sort();
  const vectorValues = Object.keys(outcomeVectors.outcomes).sort();
  JSON.stringify(schemaValues) === JSON.stringify(vectorValues)
    ? ok(
        `[${outcomeVectors.vectorVersion}] 词表与 ${rowEntry.version} schema 的 outcome enum 一致`,
        `${schemaValues.length} 值`,
      )
    : bad(
        `[${outcomeVectors.vectorVersion}] 词表与 ${rowEntry.version} schema 的 outcome enum 一致`,
        `schema=${schemaValues} · vector=${vectorValues}`,
      );
}

/* ═══════════ `releaseLookups` 的线上形状（ai-audit-log-row v8，F-85b） ═══════════ */

/**
 * A release row may carry the query evidence behind the decision. The contract fixes only the shape of
 * that column — a JSON **string** (or null/absent) — never its contents: what goes inside is the
 * producer's data. These cases pin the shape, and the closed key set that survived the new property.
 *
 * 释放行可以带上决定背后的查询证据。契约只钉这一列在行上的**形状**——一段 JSON **文本**（或 null/省略），
 * 不规定里面装什么：那是产出方的数据。下面几条钉形状，以及加了这一列之后仍然封闭的键集。
 */
const releaseEvidenceVectors = SPECS('ai-audit-log-release-evidence-v1-vector.json');
{
  const tag = `[${releaseEvidenceVectors.vectorVersion}] `;
  const schema = SPECS(releaseEvidenceVectors.schema);
  const props = Object.keys(schema.properties ?? {});
  const required = schema.required ?? [];
  let allOk = true;
  for (const c of releaseEvidenceVectors.cases) {
    const row = c.in;
    const undeclared = Object.keys(row).filter((k) => !props.includes(k));
    const missing = required.filter((k) => !(k in row));
    const badType = 'releaseLookups' in row
      && row.releaseLookups !== null
      && typeof row.releaseLookups !== 'string';
    const legal = undeclared.length === 0 && missing.length === 0 && !badType;
    if (legal !== c.expect.legal) {
      allOk = false;
      bad(`${tag}${c.name}`, `语料自称 ${c.expect.legal}；按 v8 形状判为 ${legal}`
        + (undeclared.length ? ` · 未声明键 ${undeclared.join(',')}` : '')
        + (missing.length ? ` · 缺必填 ${missing.join(',')}` : '')
        + (badType ? ' · releaseLookups 不是字符串' : ''));
    }
  }
  allOk && ok(`${tag}每一条 case 与 v8 形状自洽（合法的通过、不合法的被拒）`, `${releaseEvidenceVectors.cases.length} 条`);
  props.includes('releaseLookups')
    ? ok(`${tag}v8 的 schema 确实声明了 releaseLookups`)
    : bad(`${tag}v8 的 schema 没有声明 releaseLookups`);
}

/* ═══════════ audit-payload 的动作闭集（v4 → v5，claim_settle） ═══════════ */

console.log('\n─ audit-payload 的动作闭集（v4 → v5，claim_settle）─');

/**
 * A settle decision and its refusal must be a row on their own act, not under `claim_release` — an
 * export that read one as the other would misname every settle. The vocabulary lives in a closed
 * enum, so opening one value is a versioned act: v5 adds `claim_settle`, v4 stays exactly as it was,
 * and a consumer that follows v4 rejects the new payload rather than silently accepting it.
 *
 * 落定决定及其拒绝必须记在自己的动作下，而不是 `claim_release` —— 把一条落定读成一次释放的导出会
 * 给每一次落定起错名字。词表在封闭枚举里，故开一个值是一次带版本的动作：v5 加 `claim_settle`，
 * v4 原样不动，跟 v4 的消费方会拒掉新载荷而不是悄悄接受。
 */
const auditPayloadActionVectors = SPECS('audit-payload-actions-v1-vector.json');
{
  const tag = `[${auditPayloadActionVectors.vectorVersion}] `;
  let allOk = true;
  for (const c of auditPayloadActionVectors.cases) {
    const schema = SPECS(c.schema);
    const props = Object.keys(schema.properties ?? {});
    const required = schema.required ?? [];
    const actions = schema.properties?.action?.enum ?? [];
    const undeclared = Object.keys(c.in).filter((k) => !props.includes(k));
    const missing = required.filter((k) => !(k in c.in));
    const legal = undeclared.length === 0 && missing.length === 0 && actions.includes(c.in.action);
    if (legal !== c.expect.legal) {
      allOk = false;
      bad(`${tag}${c.name}`, `语料自称 ${c.expect.legal}；按 ${c.schema} 判为 ${legal}`
        + (undeclared.length ? ` · 未声明键 ${undeclared.join(',')}` : '')
        + (missing.length ? ` · 缺必填 ${missing.join(',')}` : ''));
    }
  }
  allOk && ok(`${tag}每一条 case 与动作闭集自洽（合法的被接受、不合法的被拒）`, `${auditPayloadActionVectors.cases.length} 条`);

  const v5Actions = SPECS('schemas/v5/audit-payload.schema.json').properties?.action?.enum ?? [];
  const v4Actions = SPECS('schemas/v4/audit-payload.schema.json').properties?.action?.enum ?? [];
  v5Actions.includes('claim_settle') && !v4Actions.includes('claim_settle')
    ? ok(`${tag}claim_settle 只存在于 v5（v4 仍是封闭的旧枚举）`, 'v5 ✓ · v4 ✗')
    : bad(`${tag}claim_settle 只存在于 v5`, `v5=${v5Actions.includes('claim_settle')} · v4=${v4Actions.includes('claim_settle')}`);
}

/* ═══════════ 契约版本串归一（展示串 vs 机器比较值） ═══════════ */

console.log('\n─ 契约版本串归一（展示串 vs 机器比较值）─');

const versionVectors = SPECS('version-normalize-v1-vector.json');
for (const c of versionVectors.cases) {
  const normalized = normalizeContractVersion(c.in);
  const valid = isContractVersion(normalized);
  normalized === c.expect.normalized && valid === c.expect.valid
    ? ok(c.name, `${JSON.stringify(normalized)} · ${valid ? 'legal' : 'malformed'}`)
    : bad(c.name, `期望 ${JSON.stringify(c.expect)}，实得 ${JSON.stringify({ normalized, valid })}`);
}

/* ═══════════ 报告 ═══════════ */

const passCount = results.filter((r) => r.pass).length;
const elapsed = Date.now() - startMs;
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const report = {
  gate: 'AI Governance Protocol Conformance（协议合规认证套件，A1 · CE-1 语料驱动）',
  protocol: 'ai-governance-protocol（审计链 / 委托 token / 工具风险分级 / 证据入签字节）',
  vectors: {
    canonical: canonicalVectors.vectorVersion,
    auditHash: hashVectors.vectorVersion,
    delegationToken: tokenVectors.vectorVersion,
    riskLevel: riskVectors.vectorVersion,
    governanceBinding: bindingVectors.vectorVersion,
    auditLogOutcome: outcomeVectors.vectorVersion,
    auditPayloadActions: auditPayloadActionVectors.vectorVersion,
    evidenceSignature: sigVectors.vectorVersion,
    versionNormalize: versionVectors.vectorVersion,
  },
  date: ts,
  pass: passCount,
  total: results.length,
  elapsedSec: Math.round(elapsed / 1000),
  implementations: [
    {
      // What is being measured is the reference algorithms this repository ships, not a runtime.
      // 被量的是本仓随契约发布的参考算法，不是某个 runtime。
      name: 'contract reference algorithms（runner/lib/protocol-algorithms.mjs）',
      audited: true,
      auditedAt: ts,
    },
  ],
  cases: results,
};
// Reports are build output, not contract content: they land in reports/, which is gitignored.
// 报告是构建产物、不是契约内容：落在 reports/，已 gitignore。
mkdirSync(resolve(__dirname, '../reports'), { recursive: true });
const base = resolve(__dirname, `../reports/protocol-conformance-${ts}`);
writeFileSync(`${base}.json`, JSON.stringify(report, null, 2));
const md = [
  `# AI Governance Protocol Conformance（${ts}）`, '',
  `- ${passCount}/${results.length} 通过 ｜ 总耗时 ${Math.round(elapsed / 1000)}s ｜ 协议：审计链 / 委托 token / 工具风险分级 / 证据入签字节（语料驱动，本仓根目录）`, '',
  '| # | 断言 | 结果 | 详情 |', '|---|------|------|------|',
  ...results.map((r, i) => `| ${i + 1} | ${mdCell(r.name)} | ${r.pass ? '✅' : '❌'} | ${mdCell(r.detail)} |`), '',
].join('\n');
writeFileSync(`${base}.md`, md);

console.log(`\n═══ Conformance 结果：${passCount}/${results.length} 通过（${Math.round(elapsed / 1000)}s）═══`);
console.log(`报告：reports/protocol-conformance-${ts}.md`);
process.exit(passCount === results.length ? 0 : 1);
