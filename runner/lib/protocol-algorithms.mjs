#!/usr/bin/env node

// SPDX-License-Identifier: Apache-2.0
/**
 * AI Governance Protocol — 确定性算法单源（语言无关可复现）。
 *
 * 只 import Node 内置（crypto），不依赖 KeelBase 源码。三大协议（docs/protocols/ai-governance-protocol.md）：
 *   1. 审计哈希链（§2）：canonicalJSON（顶层键排序 + undefined 剔除）、
 *      hash = HMAC-SHA256(key, `${prevHash ?? 'genesis'}|${canonical}`)、
 *      legacy key 派生、沿 id 升序的链校验。
 *   2. 委托 token（§3）：JWT HS256 签发 + 独立验签（aud 限定 / iss / exp / sub 前缀）。
 *   3. 工具风险分级（§4）：resolveRiskLevel 派生 + RISK_STRATEGY + requiresConfirmation。
 *
 * 消费者：verify-protocol-conformance.mjs（认证套件）、generate-protocol-vectors.mjs（语料金样本生成）、
 * 第三方实现自认证。金样本由现实现生成（实证优先），specs/protocol/*-vector.json 为机器可校验语料。
 */
import { createHash, createHmac } from 'node:crypto';

/**
 * canonicalJSON：顶层键剔除 undefined 后按 UTF-16 code unit 升序；该键集在每个对象层作键白名单。
 * **语言中性规格见 `docs/protocols/ai-governance-protocol.md §2.3`**——任何语言据此实现即可对齐；
 * 本函数即该规格的 JS 参考实现，行为已冻结（改动会断审计链）。
 */
export function canonicalJSON(payload) {
  const keys = Object.keys(payload).filter((k) => payload[k] !== undefined).sort();
  return JSON.stringify(payload, keys);
}

/** legacy key 派生：HMAC-SHA256(key='keelbase:audit-chain:v1', secret)。 */
export function legacyChainKey(secret) {
  return createHmac('sha256', 'keelbase:audit-chain:v1').update(secret).digest('hex');
}

/** 当前记录 hash：HMAC(key, `${prevHash ?? 'genesis'}|${canonical}`)。 */
export function chainHash(key, prevHash, payload) {
  return createHmac('sha256', key).update(`${prevHash ?? 'genesis'}|${canonicalJSON(payload)}`).digest('hex');
}

/**
 * Evidence-package signed bytes (/1 /2 /5 /8 /9 /10): plain JSON.stringify over a fixed key order,
 * not canonicalJSON. The order is frozen; sorting it would change every stored signature. `/9`
 * appends `rowRoles` after `releaseReadings`; `/10` appends `coverage` after `rowRoles`; earlier
 * formats carry neither key.
 * 证据包入签字节（/1 /2 /5 /8 /9 /10）：固定键序的普通 JSON.stringify，不是 canonicalJSON。顺序已冻结；
 * 排序会改变所有已存签名。`/9` 在 `releaseReadings` 之后追加 `rowRoles`；`/10` 再在其后追加
 * `coverage`；更早的格式两者都没有。
 */
export function evidencePackageSignedBytes(pkg) {
  const report = pkg.report ?? {};
  const obj = {
    summary: report.summary,
    hashChain: report.hashChain,
    effectDiffs: report.effectDiffs,
  };
  if (pkg.format !== 'keelbase-audit-evidence/1') obj.compliance = pkg.compliance;
  obj.chain = pkg.chain;
  if (
    pkg.format === 'keelbase-audit-evidence/5' ||
    pkg.format === 'keelbase-audit-evidence/8' ||
    pkg.format === 'keelbase-audit-evidence/9' ||
    pkg.format === 'keelbase-audit-evidence/10'
  ) {
    obj.releaseReadings = pkg.releaseReadings;
  }
  if (pkg.format === 'keelbase-audit-evidence/9' || pkg.format === 'keelbase-audit-evidence/10') {
    obj.rowRoles = pkg.rowRoles;
  }
  if (pkg.format === 'keelbase-audit-evidence/10') obj.coverage = pkg.coverage;
  obj.exportedAt = pkg.exportedAt;
  return JSON.stringify(obj);
}

/**
 * Evidence-root signed bytes (/3 /4 /6 /7): fixed key order, not canonicalJSON. `summary` and
 * `replay` are appended after `exportedAt`, only when truthy.
 * 证据根入签字节（/3 /4 /6 /7）：固定键序，不是 canonicalJSON。`summary` 与 `replay` 仅在真值时
 * 追加在 `exportedAt` 之后。
 */
export function evidenceRootSignedBytes(ev) {
  const fmt = ev.format ?? '';
  const isV4 = ['keelbase-audit-evidence/4', 'keelbase-audit-evidence/6', 'keelbase-audit-evidence/7'].includes(fmt);
  const isV6 = ['keelbase-audit-evidence/6', 'keelbase-audit-evidence/7'].includes(fmt);
  const isV7 = fmt === 'keelbase-audit-evidence/7';
  const obj = {
    action: ev.action,
    authorization: ev.authorization ?? null,
    decision: ev.decision,
    effect: ev.effect,
    chains: ev.chains,
    root: ev.root,
  };
  if (isV4) obj.coverage = ev.coverage;
  if (isV6) obj.targetStatusReadings = ev.targetStatusReadings;
  if (isV7) obj.revokeState = ev.revokeState;
  obj.exportedAt = ev.exportedAt;
  if (ev.summary) obj.summary = ev.summary;
  if (ev.replay) obj.replay = ev.replay;
  return JSON.stringify(obj);
}

/** root.digest = sha256(JSON.stringify(anchors)) — not canonicalJSON. / root.digest，不是 canonicalJSON。 */
export function evidenceRootDigest(anchors) {
  return createHash('sha256').update(JSON.stringify(anchors)).digest('hex');
}

/** side-effect anchor = sha256(JSON.stringify(effect)) — not canonicalJSON. / 副作用锚，不是 canonicalJSON。 */
export function sideEffectAnchor(effect) {
  return createHash('sha256').update(JSON.stringify(effect)).digest('hex');
}

/** 链校验：沿 id 升序，prevHash 连续 + hash 匹配任一候选 key。返回 {valid, checked, brokenIndex}。 */
export function verifyChain(rows, keys, payloadFor) {
  let prevHash = null;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const canonical = canonicalJSON(payloadFor(row));
    if (row.prevHash !== prevHash || !keys.some((k) => chainHash(k, prevHash, payloadFor(row)) === row.hash)) {
      return { valid: false, checked: i, brokenIndex: i + 1 };
    }
    prevHash = row.hash ?? null;
  }
  return { valid: true, checked: rows.length };
}

const b64url = (obj) => Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj)).toString('base64url');

/** JWT HS256 签发（协议 §3）：b64url(header).b64url(payload).HMAC-SHA256(secret)。 */
export function signJwt(payload, secret) {
  const h = b64url({ alg: 'HS256', typ: 'JWT' });
  const p = b64url(payload);
  const sig = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${sig}`;
}

/** JWT 验签：aud 限定 / iss / exp；篡改、密钥不符、过期均拒绝。返回 {ok, reason?, payload?}。 */
export function verifyJwt(token, secret, { audience, now } = {}) {
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'JWT 非 header.payload.signature 三段' };
  const [h, p, sig] = parts;
  const expected = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
  if (sig !== expected) return { ok: false, reason: '签名不匹配（payload 被篡改或密钥不符）' };
  let payload;
  try { payload = JSON.parse(Buffer.from(p, 'base64url').toString()); } catch { return { ok: false, reason: 'payload 无法解析' }; }
  if (payload.iss !== 'keelbase') return { ok: false, reason: `iss 非 keelbase：${payload.iss}` };
  if (audience !== undefined && payload.aud !== audience) return { ok: false, reason: `aud 不匹配：期望 ${audience}，实得 ${payload.aud}` };
  if (now !== undefined && payload.exp && payload.exp < now) return { ok: false, reason: 'token 已过期' };
  return { ok: true, payload };
}

/** RISK_STRATEGY 表（协议 §4）。 */
export const RISK_STRATEGY = { R0: 'auto', R1: 'auto', R2: 'policy', R3: 'confirmation', R4: 'human_approval', R5: 'block' };

/** 风险级派生（协议 §4）：显式声明优先；未声明写工具 → R3 confirmation，读工具 → R1 auto。 */
export function resolveRiskLevel({ riskLevel, requiresConfirmation }) {
  if (riskLevel) return riskLevel;
  return requiresConfirmation ? 'R3' : 'R1';
}

export function needsConfirmation(level) { return ['R3', 'R4'].includes(level); }

/**
 * 工具→策略→放行决策 绑定（CE-3 薄片 governance binding，协议 §4.3/§4.4）。
 * 策略（RISK_STRATEGY 的值域）→ 门控结果语义（跨 Runtime 必须一致）：
 *   auto          → 直接放行执行；
 *   policy        → 放行执行，但受治理策略（工具开关/角色白名单）否决权约束；
 *   confirmation  → 不执行，返回 requiresConfirmation（人工确认后执行）；
 *   human_approval→ 不执行，返回 requiresApproval（R4 双人审批后执行）；
 *   block         → denied（不进入确认/执行，R5 不可逆/外部动作）。
 */
export const GATE_OUTCOME_BY_STRATEGY = {
  auto: { outcome: 'allow', executes: true, requiresConfirmation: false, requiresApproval: false, blocked: false },
  policy: { outcome: 'allow_unless_policy_denies', executes: true, requiresConfirmation: false, requiresApproval: false, blocked: false },
  confirmation: { outcome: 'requiresConfirmation', executes: false, requiresConfirmation: true, requiresApproval: false, blocked: false },
  human_approval: { outcome: 'requiresApproval', executes: false, requiresConfirmation: false, requiresApproval: true, blocked: false },
  block: { outcome: 'denied', executes: false, requiresConfirmation: false, requiresApproval: false, blocked: true },
};

/**
 * 授权拒绝依据词表（AuthorizationCheck.name，可解释授权；协议 §4.3）。
 * 跨 Runtime 必须一致的封闭词汇——拒绝时带出的 checks[].name 取值集合。
 * 来源：src/ai/ai.service.ts _assertToolAllowed / _executeAgentReadTool。
 */
export const DENY_CHECKS = [
  'risk_policy',
  'tool_enabled',
  'role_allowed',
  'feature_flag',
  'admin_only',
  'agent_read_only',
];

/**
 * Normalize a contract version before any machine comparison: trim surrounding whitespace, then
 * drop exactly one leading `v` or `V`. The tag name and a bare field such as
 * `keelbaseProtocolVersion` name the same contract, so neither side may be compared raw.
 *
 * 机器比较前归一契约版本：去掉两侧空白，再去掉恰好一个前导 `v` 或 `V`。tag 名与裸字段
 * （如 `keelbaseProtocolVersion`）说的是同一版契约，两侧都不能拿原文直接比。
 */
export function normalizeContractVersion(value) {
  return String(value ?? '')
    .trim()
    .replace(/^[vV]/, '');
}

/**
 * A normalized value is a legal contract version only when it is exactly `X.Y.Z` digits. Anything
 * else (`vv1.29.0` → `v1.29.0`, `1.29`, `1.29.0-rc1`, empty) must fail closed rather than compare.
 *
 * 归一后的值只有恰为 `X.Y.Z` 数字时才是合法契约版本。其它（`vv1.29.0` → `v1.29.0`、`1.29`、
 * `1.29.0-rc1`、空）必须 fail-closed，而不是拿去比较。
 */
export function isContractVersion(value) {
  return /^[0-9]+\.[0-9]+\.[0-9]+$/.test(value);
}
