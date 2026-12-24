# Changelog

契约与一致性向量共用**一条版本线**——两者从不独立演进，故不拆成两条。
版本规则（MAJOR / MINOR / PATCH 各指什么）见 [README §版本与演进](./README.md#版本与演进--versioning)。

---

## v1.31.0 — 2026-12-24

**MINOR — the period evidence package signs its own statement of what it cannot show.**

**What changed**

`evidence-package` moves to **v10**. The new `keelbase-audit-evidence/10` branch is the `/9` shape
plus a **required, signed** top-level `coverage` statement: the same object the `/4` evidence root
already carries — `registryRevision`, `scope`, `sources`, `verdict`, `gaps` — declaring what the
package was read from and what that reading cannot show. It is written from the off-chain fact set
by the runtime and placed after `rowRoles`, before `exportedAt`, so a package whose declaration is
later rewritten no longer verifies. The reference signed-bytes function gains `/10`, a conformance
case (`package-10-coverage-appended`) pins the exact bytes and MAC, and the registry lists the v10
schema and sample beside the frozen versions. `/1`–`/9` remain valid and byte-for-byte unchanged.

The schema loader now orders version directories **numerically**. Sorting paths as text put `v10`
before `v9`, so the highest version lost to the previous one while the samples were validated; this
was latent while every version was a single digit.

**Why**

The evidence root has carried a signed coverage statement since `/4`: if the declaration is outside
the signed bytes, it can be rewritten after export into a prettier one and still verify — decoration,
not evidence. The period package — the artifact most likely to be read as a total ledger — lacked
it, so its silence was the one most likely to be taken for completeness. `/10` closes that gap on
the same terms.

**Impact on consumers.** A consumer validating as `/9` rejects a `/10` package (the `format`
constant differs), so consumers follow the version. Replaying the conformance corpus gains one case;
nothing published is rewritten. A consumer tracking the version line advances its pin by one MINOR.

**MINOR —— 周期证据包把「自己看不了什么」声明签进包里。**

**改了什么**

`evidence-package` 升到 **v10**。新的 `keelbase-audit-evidence/10` 分支是 `/9` 形状再加一个
**必填、入签**的顶层 `coverage` 声明：与 `/4` 证据根已经携带的是同一个对象 —— `registryRevision`、
`scope`、`sources`、`verdict`、`gaps` —— 说明这份包从什么读来、这么读看不了什么。它由运行时从
链外事实集写出，放在 `rowRoles` 之后、`exportedAt` 之前，故事后改写这份声明的包不再能验过。
参考入签字节函数接纳 `/10`，一条一致性用例（`package-10-coverage-appended`）钉住精确字节与 MAC，
registry 在冻结版本旁登记 v10 的 schema 与样例。`/1`–`/9` 仍合法且逐字节未变。

schema 加载器改为按**数值**排序版本目录。按文本排路径会把 `v10` 排在 `v9` 之前，于是校验样例时
最高版本反而被上一版压掉；在所有版本都是一位数时，这是潜藏的。

**为什么**

证据根自 `/4` 起就带着入签的覆盖声明：声明若在签名之外，导出之后可以被改写成更漂亮的版本而仍然
验过 —— 那只是装饰，不是证据。周期包 —— 最容易被读成一本完整总账的那件产物 —— 此前没有这份声明，
它的沉默也就最容易被当成完整。`/10` 以同一套条件补上这个缺口。

**对消费方的影响。** 按 `/9` 校验的消费者会拒掉 `/10` 包（`format` 常量不同），故消费方须跟上版本。
重放一致性语料多一条用例；已发布的内容一个字节都不重写。跟踪版本线的消费方把 pin 前进一个 MINOR。

---

## v1.30.0 — 2026-12-23

**MINOR — one normalization rule for the contract version string, pinned by a vector.**

**What changed**

`version-normalize-v1-vector.json` joins the corpus with nine cases: `v`-prefixed, bare,
upper-case `V`, surrounding whitespace, double prefix, two-part, empty, a prerelease token and a
suffix. Each case pins the normalized value **and** whether that value is legal, so a malformed
input has an explicit expectation instead of an ambiguous one. The rule is: trim surrounding
whitespace, drop exactly one leading `v`/`V`, then require exactly `X.Y.Z` digits; anything else
fails closed — never compared as equal, never as merely different.

`normalizeContractVersion` and `isContractVersion` in `runner/lib/protocol-algorithms.mjs` are the
single source; `verify-protocol-conformance.mjs` runs the vector against them, and `npm run check`
gates it. The README states which positions are display strings (tag names, changelog headings,
README tables, vendored documentation) and which are machine values that must be normalized on both
sides before comparison.

`scripts/check-protocol-identity.mjs` joins `npm run check`: the top CHANGELOG entry,
`package.json`'s `keelbaseProtocolVersion` and the latest release tag must agree after normalization.

**Why**

`v1.29.0` and `1.29.0` name the same version, but a literal comparison treats them as different, and
so does each repository's hand-rolled variant. The first machine field stored bare (the protocol
version) meeting the first machine value stored `v`-prefixed (a jar manifest) would turn a naming
convention into a red gate. Pinning the rule in one vector gives every current and future comparator
one source to test against, in any language, without rewriting a published byte.

**Impact on consumers.** No schema, sample, wire registry or existing vector changes; nothing
already published is rewritten. Consumers that replay the conformance corpus see no difference. A
consumer tracking the version line advances its pin by one MINOR.

**MINOR —— 契约版本串有一条归一规则，并用一份向量钉住。**

**改了什么**

`version-normalize-v1-vector.json` 进入语料，九条用例：带 `v`、裸值、大写 `V`、两侧空白、
双前缀、两段式、空串、预发布词与后缀。每条同时钉住归一后的值**和**该值是否合法，畸形的输入因此
有明确期望、不留歧义。规则是：去两侧空白、去掉恰好一个前导 `v`/`V`、再要求恰为 `X.Y.Z` 数字；
其它一律 fail-closed —— 绝不当相等，也绝不当「只是不同」。

`runner/lib/protocol-algorithms.mjs` 的 `normalizeContractVersion` 与 `isContractVersion` 是单源；
`verify-protocol-conformance.mjs` 拿这份向量对它校验，`npm run check` 会跑。README 写明哪些位置是
展示串（tag 名、CHANGELOG 标题、README 矩阵、vendored 文档），哪些是机器比较值、必须在两侧都归一
之后再比。

`scripts/check-protocol-identity.mjs` 并入 `npm run check`：CHANGELOG 顶条、`package.json` 的
`keelbaseProtocolVersion` 与最新发布 tag，必须在归一之后一致。

**为什么**

`v1.29.0` 与 `1.29.0` 是同一个版本，字面比较却当成两个，各仓各自手写的变体也一样。第一个存成裸值
的机器字段（协议版本）一旦遇上第一个存成 `v` 型的机器值（jar 清单），一条命名约定就会变成一道红闸。
把规则钉在一份向量里，现有与将来的每个比较器都有了同一份可测的单源，与语言无关，且不改写任何已发布
字节。

**对消费方的影响。** 没有 schema、样例、wire registry 或既有向量改动，已发布的内容一个字节都不重写。
只重放一致性语料的消费方看不出差别；跟踪版本线的消费方把 pin 前进一个 MINOR。

---

## v1.29.0 — 2026-12-17

**MINOR — the evidence package learns to attest the four roles of a row.**

**What changed**

`evidence-package` moves to **v9**. The new `keelbase-audit-evidence/9` branch is the `/8` shape
plus a **required, signed** top-level `rowRoles` section: one entry per row in `chain`, carrying
that row's own recorded role columns — `triggerUserId`, `approverUserId`, `executorKind`
(`person` / `agent` / `service` / `scheduler`) — exactly as stored. A role the deployment did not
record is `null`; rows written before the columns existed stay `null` and are never backfilled. It
is a copy of the off-chain columns, not a re-derivation, so flipping a role breaks the signature.
`/1`–`/8` and every sample published before this version are untouched and remain valid.

The reference function `evidencePackageSignedBytes` gains `/9` (and `rowRoles` at its frozen
position, after `releaseReadings`). The registry lists the v9 sample and the v9 schema beside its
frozen predecessors.

**Why**

An auditor holding the package should not have to re-derive who triggered, who approved and what
executed from prose: today the approver of an execution row exists only inside an `errorMessage`
note and the executor kind only as a computation over `source` and `agentId`. Stating them as signed
facts — while saying `null` where the deployment recorded nothing — is the same divide the release
readings make between «no reading» and «not carried». The columns stay off-chain and out of
`buildPayload`, so no chain hash changes.

**Impact on consumers.** A consumer validating against v8 rejects a `/9` package
(`oneOf` with a const format), so consumers must follow the version. Producers that never emit
`rowRoles` keep producing `/8` packages that verify byte for byte.

**MINOR —— 证据包学会为一行的四个角色背书。**

**改了什么**

`evidence-package` 升到 **v9**。新的 `keelbase-audit-evidence/9` 分支是 `/8` 形状再加一个**必填、
入签**的顶层 `rowRoles` 段：`chain` 中每行一条，原样携带该行自己记录的三个角色列 ——
`triggerUserId`、`approverUserId`、`executorKind`（`person` / `agent` / `service` / `scheduler`）。
部署没有记录的角色为 `null`；列存在之前写下的行保持 `null`，绝不回填。它是链外列的拷贝、不是重新
推导，故角色被翻转即破签。`/1`–`/8` 与本版之前发布的每一份样例一字未动、仍合法。

参考函数 `evidencePackageSignedBytes` 接纳 `/9`（`rowRoles` 落在冻结的位置，即 `releaseReadings`
之后）。registry 在冻结的前几版旁登记 v9 的 schema 与样例。

**为什么**

拿着包的人不该再从散文里反推「谁触发、谁批准、谁执行」：今天一条执行行的批准人只活在一句
`errorMessage` 注记里，执行方也只是对 `source` 与 `agentId` 的一次计算。把它们陈述为入签事实 ——
同时在部署什么都没记的地方说 `null` —— 正是读数段在「没有读数」与「格式没带」之间划的那条界线。
三列仍是链外的、仍不进 `buildPayload`，故没有任何链 hash 改变。

**对消费方的影响。** 按 v8 校验的消费者会拒掉 `/9` 包（`oneOf` 里 format 是 const），故消费方须跟上
版本；从不产出 `rowRoles` 的生产者继续产出逐字节可验的 `/8` 包。

---

## v1.28.0 — 2026-12-11

**MINOR — the outcome vocabulary learns "the result is unknown".**

**What changed**

`ai-audit-log-row` moves to **v9**, side by side with its frozen predecessors. Its `outcome` enum
gains one value, `unknown`, for a `tool_call` whose remote or ambiguous write failed after the request
was dispatched: the row can prove neither that the write landed nor that it did not. `schemas/v1/`
through `schemas/v8/`, and everything `v1.27.0` published, stay exactly where they are.

A new vector, `ai-audit-log-outcome-v4-vector.json`, pins the extended vocabulary: `unknown` joins
`outcomes` and `legalByAction.tool_call`, with its own definition, one positive case and three
negative cases (`tool_confirmation`, `effect_revoke`, a non-tool row). **v1–v3 are untouched** — a
published vector is not rewritten, so all four live side by side and `runner/` now checks every one
of them, plus that the newest vector's vocabulary equals the current schema's `outcome` enum. The
registry entry for `ai-audit-log-row` moves to v9 and lists a v9 sample of that shape.

**Why**

A remote write that fails after dispatch is genuinely ambiguous. Writing `executed` claims a success
the producer cannot prove; writing `failed` invites a retry that may write a second time. The Java
runtime's level-3 outbox work already records this case as `unknown`, and a consumer validating
against outcome v3 rejects that row as outside the vocabulary. The contract had no word for the
honest answer, so it gets one.

**Impact on consumers.** Rows stay valid under v8 apart from the one new value, so a consumer that
never meets an ambiguous remote write needs no change. KeelBase4J raises its pin to v1.28.0, re-vendors
the vectors and accepts `unknown`; KeelBase advances its submodule pin. Publishing this version
requires its annotated tag, which is not created here.

**MINOR —— 结局词表学会「结果未知」。**

**改了什么**

`ai-audit-log-row` 升到 **v9**，与冻结的前几版并列。`outcome` 的 enum 加一个值 `unknown`，用于远端 /
歧义写在**请求发出之后**失败的 `tool_call`：这一行既不能证明写落了地、也不能证明没落地。
`schemas/v1/` 到 `schemas/v8/`、以及 `v1.27.0` 发布的一切，仍在原处、一字不改。

新增向量 `ai-audit-log-outcome-v4-vector.json` 钉住扩展后的词表：`unknown` 进入 `outcomes` 与
`legalByAction.tool_call`，带自己的定义、一条正例与三条反例（`tool_confirmation`、`effect_revoke`、
非工具行）。**v1–v3 逐字未动** —— 已发布的向量不重写，故四份并列、`runner/` 现在每一份都检，并另核
「最新向量词表 = 当前 schema 的 `outcome` enum」。registry 里 `ai-audit-log-row` 的条目随升 v9，并登记
一份该形态的 v9 样例。

**为什么**

请求发出之后才失败的远端写，本身就是歧义的。写 `executed` 等于替一次无法证明的成功背书；写 `failed`
则会招来一次可能重复写入的重试。Java 运行时第 3 档的 outbox 工作已经把这种情况记成 `unknown`，而按
outcome v3 校验的消费方会把该行判为词表之外。契约此前没有词能如实回答，故补上一个。

**对消费方的影响。** 除这一个新值外，行在 v8 下仍合法，故从不会遇到「结果未知」的消费方无需改动。
KeelBase4J 把 pin 升到 v1.28.0、重新 vendor 向量并接受 `unknown`；KeelBase 前进它的 submodule pin。
发布这一版需要它的 annotated tag —— 这里不建。

---

## v1.27.0 — 2026-12-11

**MINOR — a conformance vector for the evidence signed bytes.**

**What changed**

`evidence-signature-v1-vector.json` pins four frozen byte constructions that the prose had
described as `canonicalJSON` but that the exporter has always produced with a fixed-key-order
`JSON.stringify`: the package signed bytes (`/1` `/2` `/5` `/8`), the evidence-root signed bytes
(`/3` `/4` `/6` `/7`, including the conditional `coverage` / `targetStatusReadings` /
`revokeState` sections and `summary` / `replay` appended after `exportedAt`), `root.digest =
sha256(JSON.stringify(anchors))`, and the side-effect anchor
`sha256(JSON.stringify(effect))`. The vector has six cases; each carries the exact
`canonicalBytes` plus `hmac`, or the expected `sha256`, and a `keyOrders` map for readers whose
JSON parser does not preserve object order. `runner/lib/protocol-algorithms.mjs` gains the
reference functions and `verify-protocol-conformance.mjs` checks the vector; the runner is
repository furniture, not version-line content. No published vector or schema is rewritten.

**Why**

A third-party implementation following the prose computed a different HMAC for every package
signature (an independent recheck measured `d838af31…` from the prose-shaped canonical against the exported
`0ba55190…`). The bytes are frozen — changing them would invalidate every stored signature — so
the vector records them instead of changing them.

**变更内容**

`evidence-signature-v1-vector.json` 钉住四条冻结的字节构造；散文曾把它们称作 `canonicalJSON`，而
导出器一直用固定键序的 `JSON.stringify` 产出：证据包入签字节（`/1` `/2` `/5` `/8`）、证据根入签
字节（`/3` `/4` `/6` `/7`，含条件插入的 `coverage` / `targetStatusReadings` / `revokeState`，以及
追加在 `exportedAt` 之后的 `summary` / `replay`）、`root.digest = sha256(JSON.stringify(anchors))`、
副作用锚 `sha256(JSON.stringify(effect))`。语料共六例；每例给出精确的 `canonicalBytes` 与 `hmac`，
或期望的 `sha256`，并附 `keyOrders` 供不保留对象顺序的 JSON 读取器重建。`runner/lib/protocol-algorithms.mjs`
新增参考函数，`verify-protocol-conformance.mjs` 检查该语料；runner 属仓库家具，不占版本线。没有
重写任何已发布向量或 schema。

**为什么**

只按散文实现的第三方，会为每个整包签名算出不同的 HMAC（独立复核实测：散文式 canonical 得
`d838af31…`，导出字节为 `0ba55190…`）。字节已冻结 —— 改字节会让所有已存签名失效 —— 故语料只记录
正在使用的字节，不改它们。

---

## v1.26.0 — 2026-12-08

**MINOR — `audit-action-report` moves to v3 with release decisions counted by reading kind.**

**What changed**

`schemas/v3/audit-action-report.schema.json` adds one required top-level section: `readingKinds`, an object with exactly three number counts — `receipt`, `current_state` and `not_recorded`. Release decisions are counted by the kind of the newest copied reading under the six-answer export's rule; `not_recorded` covers a copy that declares no kind and R-6b's «the target answered, but this ask left no row». A refusal row carries no column and is not a release; a release with no usable newest reading (no copy, or a column that cannot be read) enters no bucket, because no kind can be claimed for it. The bucket is a closed object (`additionalProperties:false`), never a free-form field. The v2 and v1 action-report samples become negative samples under v3; no other object changes. A new conformance vector, `audit-payload-actions-v1-vector.json`, pins the settle action closure: `claim_settle` is accepted by audit-payload v5 and rejected by v4, and the once-proposed `claim_reconcile` stays undeclared.

**Why**

The Action Report is a period aggregate, and before this change a reader holding only that report could not answer how many releases were backed by a receipt, how many by a current-state observation, and how many recorded no kind at all. The six-answer export already makes that distinction per row; the aggregate now makes the same distinction over the same rows, using the same rule and without parsing prose. The vector keeps a settle decision from being read as a release by an implementation that has not followed the version.

**变更内容**

`schemas/v3/audit-action-report.schema.json` 新增一个必填的顶层段：`readingKinds`，一个恰好三个数字计数的对象 —— `receipt`、`current_state` 与 `not_recorded`。释放决定按最新拷贝读数的种类计数，规则与六问导出一致；`not_recorded` 覆盖拷贝未声明种类的情形，以及 R-6b 的「目标答了、但这一次询问没留下读数行」。拒绝行没有该列、也不是一次释放；没有可用的最新读数（没有拷贝，或该列读不出）的释放不进任何桶，因为无法为它声称种类。该桶是封闭对象（`additionalProperties:false`），绝不是自由字段。v2 与 v1 的 Action Report 样例在 v3 下成为负样例；没有其它对象改动。新增一致性向量 `audit-payload-actions-v1-vector.json` 钉住落定动作闭集：`claim_settle` 被 audit-payload v5 接受、被 v4 拒绝，而曾备选的 `claim_reconcile` 仍不开放。

**为什么**

Action Report 是期间聚合；在这次改动之前，只拿这份报表的读者答不出：多少释放有收据支撑、多少有当前状态观测支撑、多少根本没有记录种类。六问导出已经逐行做出这个区分；聚合现在按同一规则、对同一批行做出同样的区分，且不解析散文。向量则防止尚未跟上版本的实现把一次落定读成一次释放。

---

## v1.25.0 — 2026-12-05

**What changed**

Three additive capabilities, carried by two new schema versions. `schemas/v8/evidence-package.schema.json` adds `keelbase-audit-evidence/7` (the `/6` evidence root plus a required, signed `revokeState` — `revokeStatus`, `targetSoftDeleted`, `observedAt`) and `keelbase-audit-evidence/8` (the `/5` package whose `releaseReadings` entries additionally carry the frozen `warrant`, `applicability` and `resolvedAt` of the deciding reading, with `dedupState` inside each `warrant.uses[*]` verdict). `schemas/v5/audit-payload.schema.json` adds `claim_settle` to the `action` enum, so a settle decision and its refusal are recorded under their own act instead of `claim_release`. `/1`–`/6` and every v4 audit row are unchanged and remain valid; `/5` keeps `releaseReadingEntry` and `/8` uses the new `releaseReadingEntryV8`, so no published definition is rewritten.

**Why**

A `reversed` event is currently offline-unprovable: the `/1`–`/6` side-effect section has no revoke state, so the honest answer is `unknown`. And the frozen warrant behind a release is enforced but not signed, so an offline reader cannot verify what the deciding reading supported. On the settle side, a refusal today has no row at all because the only related action, `claim_release`, would export it as a release.

**变更内容**

三项加性能力，落在两个新的 schema 版本里。`schemas/v8/evidence-package.schema.json` 新增 `keelbase-audit-evidence/7`（`/6` 证据根加必填、入签的 `revokeState` —— `revokeStatus`、`targetSoftDeleted`、`observedAt`）与 `keelbase-audit-evidence/8`（`/5` 包，其 `releaseReadings` 条目另带决定读数的冻结 `warrant`、`applicability`、`resolvedAt`，`dedupState` 随各 `warrant.uses[*]` 判决走）。`schemas/v5/audit-payload.schema.json` 的 `action` 枚举新增 `claim_settle`，使落定决定及其拒绝记在自己的动作下，而不是 `claim_release`。`/1`–`/6` 与全部 v4 审计行未变、仍合法；`/5` 仍用 `releaseReadingEntry`，`/8` 用新的 `releaseReadingEntryV8`，故没有任何已发布定义被重写。

**为什么**

`reversed` 今天离线不可证：`/1`–`/6` 的副作用段没有撤销态，只能诚实地答 `unknown`。释放背后的冻结保证也只是被执行、没有入签，离线读者无法核对决定读数支持什么。落定一侧，拒绝今天根本没有行，因为唯一相关的动作 `claim_release` 会把它导出成一次释放。

---

## v1.24.0 — 2026-11-27

**MINOR — `evidence-package` moves to v7: the reading-kind sections are signed.**

**What changed**

`schemas/v7/` adds two format versions to the evidence package. `keelbase-audit-evidence/5` is the `/2` shape plus a required `releaseReadings` array — one entry per `claim_release` row in the chain, carrying the copied `releaseLookups` readings behind that decision. `keelbase-audit-evidence/6` is the `/4` shape plus a required `targetStatusReadings` array — the recorded target-status asks for the action's write key. Both new sections are inside the package canonical, so a flipped reading kind breaks the signature. The format namespace is shared with the evidence root, where `/3` and `/4` were already taken; that is why the package is `/5` and the evidence root `/6` rather than `/3` and `/5`. The `/1`–`/4` branches are unchanged and remain valid.

**Why**

The reading kind (`current_state` versus `receipt`) decides whether a weak reading may release a write hold. Carrying it in the exported package as an unsigned copy made it visible but not attested: an attacker could flip the kind without breaking the signature. Moving the copy into the canonical makes the distinction evidence-grade while leaving its source — the off-chain `releaseLookups` column / `ai_target_status_lookups` table — exactly where it was.

改了什么

`schemas/v7/` 给证据包新增两个格式版本。`keelbase-audit-evidence/5` 是 `/2` 形状加一个必填的 `releaseReadings` 数组 —— 链上每条 `claim_release` 行一条，携带该决定背后的 `releaseLookups` 读数拷贝。`keelbase-audit-evidence/6` 是 `/4` 形状加一个必填的 `targetStatusReadings` 数组 —— 该动作写键上已记录的目标状态询问。两个新段都在证据包 canonical 里，故改一个读数种类会破签。格式号与证据根共用，而 `/3` `/4` 已被占用；故包是 `/5`、证据根是 `/6`，而不是 `/3` 与 `/5`。`/1`–`/4` 分支不变，仍然合法。

为什么

读数种类（`current_state` 对 `receipt`）决定弱读数能否释放写占位。把它作为未入签的拷贝带进导出包，只是「看得见」而不是「被背书」：攻击者可以改掉种类而不破签。把这份拷贝移进 canonical，这个区分才成为可举证的事实，而它的来源 —— 链外 `releaseLookups` 列 / `ai_target_status_lookups` 表 —— 原样不动。

---

## v1.23.0 — 2026-11-24

**MINOR — `ai-audit-log-row` moves to v8 with an optional `releaseLookups`.**

**What changed**

`schemas/v8/` adds one optional property to the audit row: `releaseLookups`, a JSON string carrying the query evidence behind a `claim_release` row (`{count, items:[{at, conclusion, reason, lookedUpBy}]}`). It is chain-external like `ip`, `guestId`, `deviceId`, `outcome`, `tool` and `executionId`, and absent on rows that are not releases. `additionalProperties` stays `false`, so the key set is still closed; the property is not in `required`, so every earlier shape remains valid.

**Why**

A release decision could say how many times the target was asked but not what it answered, and readers had to parse the free-text `detail` to answer "did both probes say not there". Splitting the prose down to a count and moving the readings into a column makes that question answerable by machine without touching the hash payload.

改了什么

`schemas/v8/` 给审计行新增一个可选属性：`releaseLookups` —— `claim_release` 行背后的查询证据（JSON 字符串 `{count, items:[{at, conclusion, reason, lookedUpBy}]}`）。它与 `ip`、`guestId`、`deviceId`、`outcome`、`tool`、`executionId` 一样是链外列，非释放行为空。`additionalProperties` 仍为 `false`（键集仍封闭），该属性不进 `required`（此前的形态全部继续合法）。

为什么

一次释放决定此前只能说明目标被问了几次，说不清每次答了什么；要回答「两次是不是都说没执行」，读者得解析自由文本 `detail`。把散文压成一句次数、把读数移进一列之后，这个问题机器就能答，而且不碰哈希载荷。

---

## Unreleased — 2026-11-08

**Parked — membership v3 leaves the release line.**

**What changed**

`7a250e5` added `schemas/v3/audit-chain-verification` and `schemas/v3/audit-action-report` (membership fingerprints and `unaccounted`). Its files and registry entries are removed from `main`.

**Why**

No tag contains `7a250e5`; neither the TypeScript nor the Java implementation produces the v3 shape, and no conformance vector exercises it. The versioning rule requires a MINOR to land with its implementations in the same batch, so the change is parked rather than released. It remains reachable at `7a250e5` for the day a named consumer and both implementations land together.

**挂起 —— 成员性 v3 退出发布线。**

**改了什么**

`7a250e5` 新增了 `schemas/v3/audit-chain-verification` 与 `schemas/v3/audit-action-report`（成员性指纹与 `unaccounted`）。其文件与 registry 条目已从 `main` 移除。

**为什么**

没有任何 tag 包含 `7a250e5`；TypeScript 与 Java 实现都不产生 v3 形状，也没有一致性向量覆盖它。版本规则要求 MINOR 与实现同批落地，故此改动挂起而非发布。改动仍可在 `7a250e5` 取回，等具名消费方与两个实现同批落地。

## v1.22.0 — 2026-11-08

**MINOR — the audit chains' tails get an anchor of their own.**

**What changed**

One wire object is new and no published file is rewritten: `audit-chain-anchor` v1 records, at
`observedAt`, how many chained rows each of the two audit chains had (`rows`, counted as
`hash IS NOT NULL`), the id and hash of the last chained row, and a `rootDigest` over
`{period, date, observedAt, chains}` so a third party can recompute what the SM2 signature covers.
Both chain keys are required; `null` says "that chain had no chained row at that moment", never
"unknown". The registry gains the new entry (49 objects) and `wire-schema-registry-v2.json` is
regenerated from it. No existing schema, sample or vector moves.

**Why**

The package anchor commits to a day's set of evidence-package digests. A chain row that belongs to no
exported package leaves no digest in that set, so deleting it changes nothing the package anchor can
see — and a tail deletion is exactly that case. Adding the fields to `evidence-anchor` would rewrite a
published schema, and an optional field can be omitted by the producer, which is the failure mode
`/4` already rejects. A separate object keeps the two promises apart: the package anchor says the set
was not swapped; this one says the chain reached here and its last row was this.

**Impact on consumers.** Additive: a new object, nothing existing changes. Consumers that do not read
it are unaffected; those that do can distinguish "tail missing" (`current.rows < anchored.rows`),
"tail replaced" (same length, different `lastHash`), "anchored last row changed or deleted", and
"grown since the anchor" (not a deletion).

**What this release deliberately excludes.** Only `aiAudit` and `operationAudit` are covered; the
side-effect chain is a third chain and is out of scope. `rows` counts chained rows only, so a
deleted legacy row with `hash IS NULL` is invisible here. Nothing after `observedAt` is covered.
Publishing the record outside the trust domain remains the deployer's obligation; a self-held anchor
is an empty promise.

**MINOR —— 审计链尾有了自己的锚。**

**改了什么**

新增一个 wire 对象，没有已发布文件被重写：`audit-chain-anchor` v1 记录在 `observedAt` 这一刻，两条审计链
各有多少已入链的行（`rows`，按 `hash IS NOT NULL` 计）、末行的 id 与 hash，以及对
`{period, date, observedAt, chains}` 计算的 `rootDigest` —— 第三方可据此复现 SM2 签名覆盖了什么。两个链
键都必需；`null` 表示「该时刻该链没有已入链的行」，绝不是「未知」。registry 增加新条目（49 个对象），
`wire-schema-registry-v2.json` 由它重建。既有 schema、样例与向量一字未动。

**为什么**

包锚承诺的是某一日证据包 digest 的集合。不属于任何已导出证据包的链行不会在该集合里留下 digest，删掉它
不会改变包锚看得见的任何东西 —— 而尾部删除正是这种情形。把字段加进 `evidence-anchor` 等于重写已发布
schema，而可选字段可以被生产者省略，那正是 `/4` 已经拒绝的失效模式。独立对象把两个承诺分开：包锚说
「集合没被换」，本对象说「链到这里、末行是它」。

**对消费方的影响。** 加性：新增对象，既有内容不变。不读它的消费方不受影响；读它的消费方可以区分「尾部
缺失」（`current.rows < anchored.rows`）、「尾部被替换」（长度相同、`lastHash` 不同）、「锚定末行被改或
被删」，以及「锚后新增」（不是删除）。

**本版刻意不含的内容。** 只覆盖 `aiAudit` 与 `operationAudit`；副作用链是第三条链，不在范围内。`rows`
只数已入链的行，故删除一条 `hash IS NULL` 的遗留行在此不可见。`observedAt` 之后的写入不在覆盖内。把记录
发布到信任域之外仍是部署方的义务；自持锚是空心承诺。

---

## v1.21.0 — 2026-11-07

**MINOR — releasing a stuck write hold is a row on the audit chain.**

**What changed**

One schema is new and no published file is rewritten: `audit-payload` moves to **v4**, adding
`claim_release` to the closed `action` enum. When an operator releases a stale write hold whose
outcome has stayed unknown past the threshold, the hold's conclusion deliberately stays unknown, and
the release itself becomes a row of the same chain carrying the note and evidence reference. Every
other field is byte-for-byte v3. `schemas/v2/` and `schemas/v3/` stay exactly as published, their
rows remain legal, and both older samples still validate under v4 — the additive proof rides in the
registry beside the new sample. The registry moves to v4; `wire-schema-registry-v2.json` is
regenerated from it.

**Why**

A released hold is not a success and not a failure: the write may or may not have reached its target,
and claiming either would be a guess. What used to happen is that the disposition moved and nothing
in the chain said so. Making the act a row of the same chain means it can be neither back-filled nor
silently dropped, and a reader can tell a deliberate release from a hold that was simply abandoned
(AW-16).

**Impact on consumers.** Additive: a consumer validating against v2 or v3 still accepts every row
those versions allowed; a consumer that reads v4 accepts the new value. It is not a tool verdict —
`outcome` is absent, which the outcome vector already covers under `any-other-action`. No other
schema moves.

**What this release deliberately excludes.** The membership change on `main` (`7a250e5`, v3 of
`audit-chain-verification` and `audit-action-report`) is **not** in this release: Java cannot yet
answer `tableIds` / `verifiedIds` / `unverifiedIds`, and the 2026-10-31 decision parks it until it
can. v1.21.0 is cut from the `v1.20.0` tag rather than from `main`'s tip, the same way v1.20.0 was
cut from v1.19.0. The Java runtime vendors this same file (KeelBase4J), and its pin moves with this
release.

**MINOR —— 释放滞留的写占位是审计链上的一行。**

**改了什么**

新增一份 schema，没有已发布文件被重写：`audit-payload` 升到 **v4**，在闭合的 `action` 枚举里加
`claim_release`。当运维释放一份已越过陈旧阈值、结局始终未知的写占位时，占位的结论**有意保持未知**，而
释放这个动作本身成为同一条链上的一行，带着说明与证据引用。其余字段与 v3 逐字相同。`schemas/v2/` 与
`schemas/v3/` 逐字保持已发布的样子，它们的行仍然合法，两份旧样例在 v4 下仍然通过 —— 加性证明与新样例
一起挂在 registry 里。registry 升到 v4，`wire-schema-registry-v2.json` 由它重建。

**为什么**

被释放的占位既不是成功也不是失败：那次写可能到了目标、也可能没到，断言任何一边都是猜。过去发生的是
处置被移动了，而链上对此一字未说。让这个动作成为同一条链上的一行，它便既不能被事后补写、也不能被
悄悄丢弃，读者也能把一次蓄意释放和一份被搁下不管的占位区分开（AW-16）。

**对消费方的影响。** 加性：按 v2 或 v3 校验的消费方仍接受那些版本允许的每一行；读 v4 的消费方接受新
取值。它不是工具结局 —— `outcome` 不写，结局向量已用 `any-other-action` 覆盖。其它 schema 未动。

**本版刻意不含的内容。** `main` 上的成员性改动（`7a250e5`，`audit-chain-verification` 与
`audit-action-report` 的 v3）**不在**本版里：Java 目前还答不出 `tableIds` / `verifiedIds` /
`unverifiedIds`，2026-10-31 的裁决把它压到 Java 能回答为止。v1.21.0 从 `v1.20.0` tag 切出、不是从
`main` 的末端，与 v1.20.0 从 v1.19.0 切出的做法相同。Java 运行时 vendor 同一份文件（KeelBase4J），其
pin 随本版前进。

---

## v1.20.0 — 2026-11-06

**MINOR — a human review receipt is a row on the audit chain.**

**What changed**

One schema is new and no published file is rewritten: `audit-payload` moves to **v3**, adding
`audit_review` to the closed `action` enum. A review receipt is a row of the same chain, and the range it
covers lives inside the signed `detail`, so «reviewed» cannot be back-filled without breaking a signature.
Every other field is byte-for-byte v2. `schemas/v2/` stays exactly as published, its rows remain legal,
and the v2 sample still validates under v3 — the additive proof rides in the registry beside the new
sample. The registry moves to v3; `wire-schema-registry-v2.json` is regenerated from it.

**Why**

A record can sit in the log for a year before anyone reads it, and nothing in the chain can show that no
one was assigned to read it or that the reading happened (F-44 / F-47, AW-12). Making the receipt a row of
the same chain is what makes the claim falsifiable: delete it and the next row's `prevHash` no longer
resolves; forge one and the row hash fails. A separate table would have let a receipt be appended after
the fact with no protection.

**Impact on consumers.** Additive: a consumer validating against v2 still accepts every v2 row; a consumer
that reads v3 accepts the new value. It is not an AI action — `outcome` is always `null`, which the
outcome vector already covers under `any-other-action`. No other schema moves.

**Also in this release.** The Java runtime vendors this same file pair (KeelBase4J `b0234fe`), and this
release is cut from the `v1.19.0` tag — no unpublished commit is included.

**MINOR —— 人类复核回执是审计链上的一行。**

**改了什么**

新增一份 schema，没有已发布文件被重写：`audit-payload` 升到 **v3**，在闭合的 `action` 枚举里加
`audit_review`。复核回执是同一条链上的一行，它覆盖的区间写在被签住的 `detail` 里，于是「已复核」不能被
事后补写而不破签。其余字段与 v2 逐字相同。`schemas/v2/` 逐字保持已发布的样子，它的行仍然合法，v2 样例
在 v3 下仍然通过 —— 加性证明与新样例一起挂在 registry 里。registry 升到 v3，`wire-schema-registry-v2.json`
由它重建。

**为什么**

一条记录可以在日志里躺一年才有人读，而链上没有任何东西能说明「没人被指派去读它」或「这次读发生过」
（F-44 / F-47，AW-12）。让回执成为同一条链上的一行，这个说法才可证伪：删掉它，下一行的 `prevHash` 就
指不到；伪造它，行哈希校验不过。旁表里的回执可以事后追加，没有任何保护。

**对消费方的影响。** 加性：按 v2 校验的消费方仍接受每一行 v2；读 v3 的消费方接受新取值。它不是 AI
动作 —— `outcome` 恒为 `null`，结局向量已用 `any-other-action` 覆盖。其它 schema 未动。

**本次发布还包含。** Java 运行时 vendor 了同一对文件（KeelBase4J `b0234fe`）；本版从 `v1.19.0` 的 tag
出，不含任何未发布提交。

---

## v1.19.0 — 2026-11-05

**MINOR — a failed revocation can name itself on the audit chain.**

**What changed**

One file is new and no published file is rewritten: `ai-audit-log-outcome` moves to **v3**, adding
`failed` to `legalByAction.effect_revoke`. The action was already the contract's word for a revocation,
and `revoked` remains the only word for one that landed; `failed` is how an attempt that was made and
did not land says so. `outcomes.failed` gains the `effect_revoke` reading. The v2 file stays exactly
as published, and its rows remain legal.

**Why**

The Java runtime recorded a failed local compensation nowhere: the compensation threw, the transaction
rolled back, and the audit chain gained no row — so "tried to revoke and failed" and "never tried" read
the same. `revoked` cannot say it without claiming the revoke happened. The vocabulary needs the third
ending.

**Impact on consumers.** Additive: a consumer validating against v2 still accepts every v2 row; a
consumer that reads v3 can tell the two endings apart by `outcome` (and `isError`) without parsing
`detail`. No schema shape changes — `failed` was already in the shared enum.

**Also in this release.** The runner's published-vector list now includes v3. No other vector or
schema moves.

**MINOR —— 失败的撤销能在审计链上报出自己。**

**改了什么**

新增一份文件，没有已发布文件被重写：`ai-audit-log-outcome` 升到 **v3**，把 `failed` 加进
`legalByAction.effect_revoke`。`effect_revoke` 早已是契约对「撤销」这个动作的词，`revoked` 仍是「真的撤了」
的唯一说法；`failed` 说的是「试过、没落地」。`outcomes.failed` 补上 `effect_revoke` 这层读法。v2 逐字保持
已发布的样子，它的行仍然合法。

**为什么**

Java 运行时过去不记录失败的本地补偿：补偿器抛错、事务回滚、链上不多一行 —— 于是「试过撤销但失败」与
「从未尝试」读起来一样。`revoked` 说不出这件事，除非声称撤销真的发生了。词表需要第三种结局。

**对消费方的影响。** 加性：按 v2 校验的消费方仍接受每一行 v2；读 v3 的消费方靠 `outcome`（与 `isError`）
就能分开两种结局，不必解析 `detail`。schema 形状不变 —— `failed` 本来就在共用的枚举里。

**本次发布还包含。** runner 的已发布向量清单加上 v3。其它向量与 schema 未动。

---

## v1.18.0 — 2026-11-04

**MINOR — a response says which order it applied.**

**What changed**

Two files are new and no published file is rewritten: `api-response` moves to **v2**, adding an
optional `ordering` block — the field that decided the order, the direction, who controls that field,
the tie-break or `null`, and whether the position is covered by the chain. The registry moves to
match; `schemas/v1/` stays exactly as published, and the v1 sample still validates under v2.

**Why**

A page tells a reader nothing about the order that produced it: two surfaces of the same system can
sort by different fields, and a client holding rows cannot tell a timeline from an arbitrary page.
Ordering authority belongs to each query, so the declaration travels with the response that applies
it — one written in a document elsewhere never reaches the reader holding one page.

**Impact on consumers.** Additive: `ordering` is optional and not in `required`, so every v1 payload
remains valid. A consumer that validates against v1 rather than v2 will reject a payload carrying the
block, which is why the version travels with the data.

**What this release deliberately excludes.** The membership change on `main` (`7a250e5`, v3 of
`audit-chain-verification` and `audit-action-report`) is **not** in this release: Java cannot yet
answer `tableIds` / `verifiedIds` / `unverifiedIds`, and the 2026-10-31 decision parks it until it
can. v1.18.0 is cut from the `v1.17.0` tag rather than from `main`'s tip, the same way v1.17.0 was
cut from v1.16.0.

**MINOR —— 响应说得出来它应用的是哪种顺序。**

**改了什么**

两个文件是新增的，没有已发布文件被重写：`api-response` 升到 **v2**，新增可选 `ordering` 块 —— 决定顺序
的字段、方向、谁控制该字段、并列次序键或 `null`、以及位置是否被链覆盖。registry 随之更新；`schemas/v1/`
保持发布时的样子，v1 的样例在 v2 下仍然通过。

**为什么**

一页结果不告诉读者它是按什么顺序产生的：同一个系统的两个面可以按不同字段排序，而拿着行的客户端分不出这是
时间线还是一页任意结果。排序权属于每一条查询，故声明随**应用了它的那个响应**一起走 —— 写在别处文档里的
声明到不了拿着某一页的读者手里。

**对消费方的影响。** 加性：`ordering` 是可选的、不进 `required`，故每一份 v1 载荷仍然合法。按 v1 而不是
v2 校验的消费方会拒掉携带该块的载荷 —— 这正是版本要随数据一起走的原因。

**本版刻意不含的内容。** `main` 上的成员性改动（`7a250e5`，`audit-chain-verification` 与
`audit-action-report` 的 v3）**不在**本版里：Java 目前还答不出 `tableIds` / `verifiedIds` /
`unverifiedIds`，2026-10-31 的裁决把它压到 Java 能回答为止。v1.18.0 从 `v1.17.0` tag 切出、不是从
`main` 的末端，与 v1.17.0 从 v1.16.0 切出的做法相同。

## v1.17.0 — 2026-11-01

**MINOR — an effect's result id may be text, because not every business object is numbered.**

**What changed**

`side-effect-revoke` moves to **v7** and `trace-step` moves to **v4**, each beside its frozen
predecessor. In both, `resultId` — `item` / `traceItem` in the first, `traceEffect` in the second —
now accepts a string as well as a number. No field is added, removed or renamed, and nothing moves out
of `required`. Three samples carrying a Flowable instance id are added: one per `side-effect-revoke`
shape and one `trace-step`. `schemas/v6/` and `schemas/v3/` are unchanged.

**Why**

The effect ledger names the row a write produced. A consumer that records it honestly hit a business
object whose key is a UUID — a Flowable process instance — and the frozen schemas typed that field as
a number, so the only payloads that could conform were the ones that could not name the row. The
other objects in the family already had this right: `audit-action-report`, `evidence-package`,
`confirmation-decision` and `external-effects-*` have accepted `["number", "string"]` for some time.
This closes the gap on the two that carry the effect list and the trace.

This version is cut from the `v1.16.0` tag, not from `main`'s tip: the membership change that follows
it (`7a250e5`) is unreleased and is not part of it.

**Impact on consumers.** Every payload accepted by v6 / v3 is still accepted, unchanged: a numeric id
is valid, and both objects remain `additionalProperties:false`, so a v6 consumer rejects only a
payload that actually carries a text id. A consumer that never records a UUID-keyed object needs no
change; one that does pins v7 / v4.

**MINOR —— 副作用的结果 id 可以是文本，因为不是每个业务对象都有编号。**

**改了什么**

`side-effect-revoke` 升到 **v7**、`trace-step` 升到 **v4**，各自与冻结的前代并列。两者里 `resultId` ——
前者是 `item` / `traceItem`、后者是 `traceEffect` —— 现在在数字之外接受字符串。没有字段被新增、删除或
改名，也没有任何字段移出 `required`。新增三份带 Flowable 实例 id 的样例：`side-effect-revoke` 的两个形状
各一份，`trace-step` 一份。`schemas/v6/` 与 `schemas/v3/` 一字未动。

**为什么**

副作用账本要点出一次写**产出了哪一行**。一个诚实记账的消费方碰上了键为 UUID 的业务对象（Flowable 流程
实例），而冻结 schema 把这个字段定成数字，于是能合规的载荷只剩**说不出那一行**的那些。同一族里其它对象早已
是对的：`audit-action-report`、`evidence-package`、`confirmation-decision` 与 `external-effects-*` 接受
`["number", "string"]` 已有一段时间。本次补上的是承载副作用清单与轨迹的那两个。

本版从 `v1.16.0` tag 切出、不是从 `main` 的末端：它之后的成员性改动（`7a250e5`）尚未发布，不属于本版。

**对消费方的影响。** v6 / v3 接受的每一份载荷现在仍被接受、形状不变：数字 id 合法，且两个对象仍是
`additionalProperties:false`，故 v6 消费者只在载荷**真的携带**文本 id 时才拒它。从不记录 UUID 型对象的
消费方无需改动；记录的那一种钉 v7 / v4。

## v1.15.0 — 2026-10-28

**MINOR — the outcome vocabulary learns "nothing ran".**

**What changed**

`ai-audit-log-row` moves to **v7**, side by side with its frozen predecessors. Its `outcome` enum gains
one value, `not_executed`, for a `tool_call` whose confirmation window closed with no decision: the call
never ran, and `failed` — "it was tried and it broke" — was the only word the vocabulary offered it.
`schemas/v1/` through `schemas/v6/`, and everything `v1.14.0` published, stay exactly where they are.

A new vector, `ai-audit-log-outcome-v2-vector.json`, pins the extended vocabulary: `not_executed` joins
`legalByAction.tool_call`, with its own definition and a conformance case. **`…outcome-v1-vector.json` is
untouched** — a published vector is not rewritten, so the two live side by side and `runner/` now checks
both. The registry entry for `ai-audit-log-row` moves to v7 and lists a v7 sample of that shape.

**Why**

A row that ends without running is not a row that ran and failed, and the TypeScript reference runtime
had to write `failed` for it. The P0-19 ② readings measured the cost: that row answers "what came of
this" with a word that says an attempt happened, and a reader of the row alone cannot tell the two
apart. `pending` cannot carry it either — the window is over — and `timeout` is legal only on
`tool_confirmation`, where the fact recorded is the decision's endpoint, not the call's.

**Impact on consumers.** Rows stay valid under v6 apart from the one new value, so a consumer that
never meets a timed-out call needs no change; one that wants to tell "never ran" from "ran and failed"
pins v7 and accepts `not_executed`.

**MINOR —— 结局词表学会了「一次都没跑」。**

**改了什么**

`ai-audit-log-row` 升到 **v7**，与冻结的前几版并列。`outcome` 的 enum 加一个值 `not_executed`，用于
确认窗口到期、无人裁决的 `tool_call`：那次调用一次都没跑，而 `failed`（「试过、坏了」）是词表此前唯一
能给它用的词。`schemas/v1/` 到 `schemas/v6/`、以及 `v1.14.0` 发布的一切，仍在原处、一字不改。

新增向量 `ai-audit-log-outcome-v2-vector.json` 钉住扩展后的词表：`not_executed` 进入
`legalByAction.tool_call`，带自己的定义与一条 conformance case。**`…outcome-v1-vector.json` 逐字未动**
—— 已发布的向量不重写，故两份并列、`runner/` 现在两份都检。registry 里 `ai-audit-log-row` 的条目随升
v7，并登记一份该形态的 v7 样例。

**为什么**

一次以「没有执行」收场的记录，不是一次跑过又失败的记录，而 TypeScript 参照实现此前只能给它写
`failed`。P0-19 ② 的读数把代价量了出来：那一格「这次怎么了」用一个「试过」的词作答，只读这一行的
读者分辨不出两者。`pending` 也接不住它 —— 窗口已经过去；`timeout` 只对 `tool_confirmation` 合法，
而那一行记的是**裁决**的终点，不是调用的。

**对消费方的影响。** 除这一个新值外，行在 v6 下仍合法，故从不会遇到超时调用的消费方无需改动；想区分
「没发生」与「跑过并失败」的一方须把 pin 升到 v7 并接受 `not_executed`。

## v1.14.0 — 2026-10-20

**MINOR — the execution id both audit and effect rows already carry is now declared.**

**What changed**

`ai-audit-log-row` and `side-effect-revoke` each move to **v6**, side by side with their frozen
predecessors. Both gain an optional `executionId` on the row that belongs to one governed execution:
the audit row itself, and the `item` / `traceItem` definitions of the side-effect object. The two
objects remain `additionalProperties:false`, so the field is declared exactly where it is emitted and
nowhere else; `revokeResult` and `revokeBatch` are untouched. The field is **not** in `required` in
either object — a v5-shaped payload without it stays valid, which the new no-`executionId` samples
assert on every check. `schemas/v1/` through `schemas/v5/` and everything `v1.13.0` published stay
exactly where they are.

The registry entries for both objects move to v6, name the new schemas, and list samples that cover
the field in both objects, including a shared UUID (`6f3c2a9e-…`) that pairs one audit row with one
effect item and its trace item. A bilingual v6 note records the change in the registry's own note.

**Why**

The Java runtime mints one UUID per governed execution (`GovernedExecutionEngine.run`: `executionId =
UUID.randomUUID().toString()`) and writes that same value into both the audit row (`AuditLog.executionId`)
and the side-effect row (`SideEffect.executionId`); both tables are queried by it
(`findByExecutionIdOrderByIdAsc`). Neither frozen wire declared it. The consequence was concrete: an
effect and its audit row could only be paired by tool + user + time, which is a guess, not a join —
two attempts of the same call in the same minute are indistinguishable.

The field is optional because the concept is not universal: the TypeScript reference implementation
has no execution id at all (no `executionId` / `actionId` anywhere under `Server-NestJS/src`), so a
runtime without it sends `null` or omits the key. It is a chain-external column: it never enters the
hash payload, exactly like `ip`, `guestId`, `deviceId`, `outcome` and `tool`.

**Consumer impact.** Old payloads remain valid under v6, so a consumer that does not read the field
needs no change. A consumer that wants to join effects to audit rows must raise its pin to v6; one
still validating against v5 will reject a v6 payload that carries `executionId`, because both objects
are `additionalProperties:false`.

**MINOR —— 审计行与副作用行早已同值的执行 id，现在写进契约。**

**改了什么**

`ai-audit-log-row` 与 `side-effect-revoke` 各升到 **v6**，与各自冻结的前一版并列。两者都加上**可选**
`executionId`，落在属于同一次受治理执行的那一行上：审计行本身，以及副作用对象的 `item` / `traceItem`
两个定义。两个对象仍是 `additionalProperties:false`，故字段只声明在实际下发的位置；`revokeResult` 与
`revokeBatch` 一字未动。该字段**不进**任一对象的 `required` —— 不带它的 v5 形态载荷仍然合法，新增的
「不带 `executionId`」样例每次检查都会断言这一点。`schemas/v1/` 到 `schemas/v5/`、以及 `v1.13.0`
发布的一切，仍在原处、一字不改。

registry 里两个条目随升 v6，指向新 schema，并登记覆盖该字段的样例（两个对象都有），其中三条共用同一个
UUID（`6f3c2a9e-…`），把一条审计行与一个副作用 item、以及它的 trace item 配在一起。registry 自己的
`note` 追加了一条中英双语的 v6 说明。

**为什么**

Java 运行时为每一次受治理执行生成一个 UUID（`GovernedExecutionEngine.run`：`executionId =
UUID.randomUUID().toString()`），并把**同一个值**写进审计行（`AuditLog.executionId`）与副作用行
（`SideEffect.executionId`）；两张表都按它查询（`findByExecutionIdOrderByIdAsc`）。两份冻结 wire 却都
没有声明它。后果是具体的：一条副作用与它的审计行此前只能靠 tool + user + 时间配对 —— 那是猜测、不是
连接；同一分钟内同一调用的两次尝试根本无法区分。

字段做成可选，是因为这个概念并不普适：TypeScript 参照实现整体没有 execution id（`Server-NestJS/src`
下没有任何 `executionId` / `actionId`），故没有该概念的运行时发 `null` 或省略该键。它是链外列：永不进入
hash payload，与 `ip`、`guestId`、`deviceId`、`outcome`、`tool` 同一性质。

**对消费方的影响。** 旧载荷在 v6 下仍然合法，故不读该字段的消费方无需改动。想用这个键把副作用与审计行
连起来的消费方，须把 pin 升到 v6；仍按 v5 校验的一方会拒掉带 `executionId` 的 v6 载荷，因为两个对象都是
`additionalProperties:false`。

## v1.13.0 — 2026-10-20

**MINOR — the trace's effect now declares the lifecycle status it always carried.**

**What changed**

`trace-step` moves to **v3**. The `traceEffect` definition gains a required `status`, a frozen enum of
`executed` / `revoked` / `revoking_external` / `revoke_failed` — the same four values `side-effect-revoke`
already declares. Nothing else moves: `effectId`, `resultType`, `resultId`, `targetTitle`, `revocable`,
`before` and `after` keep their v2 shapes and semantics, the `type` and `outcome` enums are untouched,
and the existing v2 sample still validates under v3. A new sample,
`schemas/v3/samples/trace-step-effect.json`, exercises an `effect` step so the new field is covered by
the offline check rather than only described. `schemas/v1/` and `schemas/v2/` stay exactly where they
are.

**Why**

The trace endpoint has emitted `status` since the effect projection was normalized: `normalizeStatus`
produces the reading once, `decision-trace.service.ts` passes it through untouched, and the relation is
documented in both places. The schema never named it, and `additionalProperties: true` made that
invisible — every sample and every runtime payload validated whether or not the declaration was
correct. That silence is the problem: a consumer reading the schema would not know the field exists,
and a future rename would break nobody's check. Declaring it costs one additive version and makes the
contract match what the trace actually sends.

**MINOR —— 轨迹里的副作用补上它一直携带的生命周期状态。**

**改了什么**

`trace-step` 升到 **v3**。`traceEffect` 定义新增必填 `status`，取值为冻结枚举
`executed` / `revoked` / `revoking_external` / `revoke_failed` —— 与 `side-effect-revoke` 早已声明的
**同样是这四个值**。其余一字未动：`effectId`、`resultType`、`resultId`、`targetTitle`、`revocable`、
`before`、`after` 保持 v2 的形状与语义，`type` 与 `outcome` 两个枚举不动，既有的 v2 样例在 v3 下
**仍然通过**。新增样例 `schemas/v3/samples/trace-step-effect.json` 覆盖一个 `effect` 步，使新字段被离线
检查真正执行到，而不只是被描述一句。`schemas/v1/` 与 `schemas/v2/` 仍在原处、一字不改。

**为什么**

自副作用投影归一以来，轨迹端点就一直在下发 `status`：`normalizeStatus` 只产生一次读数，
`decision-trace.service.ts` 原样透传，两处都有文档说明。schema 却从未命名它，而
`additionalProperties: true` 让这件事**不可见** —— 无论声明对不对，每份样例、每份运行时载荷都照样通过。
这种沉默才是问题：读 schema 的消费方无从知道该字段存在，将来改名也不会有任何检查失败。补声明只花一个
加性版本，换来契约与轨迹实际下发的形状一致。

## v1.12.0 — 2026-10-17

**MINOR — the confirmation summary is declared as the object that was always being sent.**

**What changed**

`confirmation-request` moves to **v4**. Both `summary` declarations — the top-level one and
`run.items[].summary`, the per-action one in a batch — change from `string` to the
**`{ key, fallback, params? }`** object the server has emitted since the presentation text moved
server-side. `key` and `fallback` are required, `params` is an optional map of names to string values,
and the object is `additionalProperties:false`. Nothing else in the payload changes: v2's `impact` and
v3's `revokeClass` are carried forward. Schemas and samples for v1/v2/v3 stay exactly where they are;
the v3 samples still validate under the v3 schema.

`sse-event` moves to **v3** for two reasons. Its `confirmation_request` branch must reference the
current payload version. An envelope that pins v3 would keep declaring the string shape after the
payload moved on — the same envelope-versus-payload drift v2 repaired in September. The event-name
enum and the decision reference are unchanged. The `tool_start` / `tool_end` branches carried the
same string-versus-object drift: both declared `summary` as a string while the runtime has always
sent the presentation-text object, and `tool_start` may send `null` for a read tool with no label.
v3 declares the object at both — nullable on `tool_start` — and adds a sample for each branch.
Leaving them as they were would have published a version that rejects the payload it was written
for.

The registry gains `negativeSamples`, and the offline half of the runner now requires each listed
sample to be **rejected**. The two negative samples are the frozen v3 samples themselves — the exact
payload shape this version retires — so the rejection is asserted against the real old form rather
than a hand-kept copy; under v4 they fail with `summary must be object`. Each entry also names the
schema it must be valid under (`validUnder`), and the runner checks that first: a fixture that drifts
into an unrelated violation is reported as an invalid sample, not counted as a rejection. An
unresolved schema counts as a failure rather than an unverified "rejection", and the summary line is
always emitted, so a registry that lost its negative samples cannot leave the report green with no
trace. Without this pass a schema that grew permissive enough to accept both shapes would still show
green.

**Why**

`CONF-4`: the server has always sent `{key, fallback, params?}` — the summary is a deterministic
function of tool name and arguments, written by `ToolPresentationService.writeSummary` — while every
confirmation-request schema from v1 through v3 declared `string`. No gate caught it because the
runtime's binding test only compared **key sets** with the schema, and the contract's offline check
only fed it **positive** samples: a string-declaring schema accepts no object sample, but the
reverse — an object-declaring schema that still accepts a string — was never asked. The fix is the
declaration plus the missing half of the gate.

**MINOR —— 确认摘要按其一直实际下发的对象来声明。**

**改了什么**

`confirmation-request` 升到 **v4**。**两处** `summary` —— 顶层的，以及批量 run 里逐条的
`run.items[].summary` —— 由 `string` 改为服务端自呈现文案迁到服务端以来**一直实际下发**的
**`{ key, fallback, params? }`** 对象。`key` 与 `fallback` 必填，`params` 是可选的「名字到字符串值」映射，
对象本身 `additionalProperties:false`。载荷其余部分不变：v2 的 `impact` 与 v3 的 `revokeClass` 原样保留。
v1/v2/v3 的 schema 与样例一字不动、仍在原处；v3 的样例仍按 v3 schema 校验。

`sse-event` 升到 **v3**，有两个理由。它的 `confirmation_request` 分支必须引用**当前**载荷版本。信封若钉住
v3，就会在载荷已经前进之后继续声明字符串形状 —— 这正是九月 v2 修过的「信封与内层载荷版本脱节」。事件名枚举
与决策引用均未动。`tool_start` / `tool_end` 两处带着**同一类**字符串对对象的漂移：它们都把 `summary` 声明为
字符串，而运行时一直发的是呈现文案对象，且 `tool_start` 在只读工具没有标签时可能发 `null`。v3 把两处都改为
该对象（`tool_start` 可为 null），并各补一份样例。留着不改，等于发布一版**会拒掉它本来要承载的载荷**的契约。

registry 新增 `negativeSamples`，runner 的离线半现在要求其中每一条**被拒**。两条负样例就是**冻结的 v3
样例本身** —— 正是本版要退掉的那种载荷形状 —— 故拒绝是拿**真实的旧形态**去证的，而不是一份手工维护的副本；
在 v4 下它们以 `summary must be object` 失败。每条还注明它必须在哪份 schema 下合法（`validUnder`），runner
**先核这一条**：一份漂移出无关违规的样例会被报成「样例本身不合法」，而不是被算作一次拒绝。schema 未解析现在
判为**失败**、而不是一次未经比较的「被拒」，且汇总行**总是**输出，故一个丢了负样例的 registry 不可能在报告上
不留痕迹地变绿。没有这一遍，一个松到新旧形状都收的 schema 照样会显示绿灯。

**为什么**

`CONF-4`：服务端一直发 `{key, fallback, params?}` —— 摘要是（工具名，参数）的确定性函数，由
`ToolPresentationService.writeSummary` 写出 —— 而 v1 到 v3 的每一份 confirmation-request schema 都声明
`string`。没有闸门拦住它，因为运行时的绑定测试只与 schema 比对**键集**，而契约的离线检查只喂**正**样例：
声明字符串的 schema 不接受对象样例，但反过来 —— 声明对象的 schema 是否仍然接受字符串 —— 从没有人问过。
修的就是这处声明，加上闸门缺掉的那一半。

## v1.11.0 — 2026-10-17

**MINOR — a side-effect row can finally say who caused it.**

**What changed**

`side-effect-revoke` moves to **v5**, adding an optional `userId` to **both** `item` and `traceItem` —
the caller whose call produced the write. `required` is unchanged and both objects keep
`additionalProperties:false`, so a v4-shaped payload still validates and a frozen v4 sample still reads
under the v5 schema. The v4 schema and samples stay in `schemas/v4/` untouched; the new samples live in
`schemas/v5/samples/`, including one without `userId` that holds the additive claim to the check.

Both branches, not only `item`: the Java runtime answers the console's list with the `traceItem` shape
(its rows carry `argsHash` and the two snapshots), and a branch that declares nothing new would reject
the field it is now sent. The reference runtime's console list uses `item`; one field name serves both
readers because it is the same fact, and a version that declared it in one place only would force the
two consumers apart for no gain.

**Why**

`JV-65`: the entity and the `side_effects.user_id` column have existed since 2026-09-29, and the frozen
side-effect object never carried the value — so a console reading that object could show what the AI
wrote and when, but not **who** it wrote for. The field was already stored; this is the declaration that lets a reader see it. Optional rather
than required, because v4's payloads are real and must keep validating: additive means alongside, and
the no-user-id sample is the assertion of that.

**MINOR —— 副作用行终于说得出「是谁引起的」。**

**改了什么**

`side-effect-revoke` 升到 **v5**，给 **`item` 与 `traceItem` 两处**各加一个可选 `userId` —— 发起那次写的
调用方。`required` 不变、两个对象仍是 `additionalProperties:false`，故 v4 形态的载荷照样合法、冻结的 v4
样例也照样能按 v5 schema 读。v4 的 schema 与样例在 `schemas/v4/` 里一字不动；新样例住在
`schemas/v5/samples/`，其中一条**不带** `userId`，把「加性」这句话交给检查去证。

两处都加，不只是 `item`：Java 运行时答控制台那张列表用的是 `traceItem` 形状（它的行带 `argsHash` 与两个
快照），一个什么都没新声明的分支会**拒掉**现在发给它的这个字段。参照实现的控制台列表走 `item`；一个字段名
同时服务两个读者，因为它说的是**同一件事**，而只在一处声明的版本会平白把两个消费方推开。

**为什么**

`JV-65`：实体与 `side_effects.user_id` 列自 2026-09-29 就在，而**冻结的副作用对象**从没带过这个值 —— 于是
按那个对象读的控制台能显示 AI 写了什么、什么时候写的，却说不出**为谁**写的。值本来就在存，这次补的是**让读者看得见它的声明**。做成
可选而非必需，因为 v4 的载荷是真实存在的、必须继续合法：加性就是「并在旁边」，而那条不带 `userId` 的
样例正是这句话的断言。

## v1.10.0 — 2026-10-16

**MINOR — the evidence package gains a fourth format, and the one thing it was never able to say.**

**What changed**

`evidence-package` moves to **v6**, adding `format` **`keelbase-audit-evidence/4`**. The `/4` branch is
the `/3` branch **verbatim** apart from two deltas, and the generator that produced it asserts exactly
that: `format.const` changes, and `coverage` joins `required`. A new `definitions.coverage` carries it.

`coverage` says what the package was read from and what reading it cannot show: `registryRevision`
(which revision of the gap registry judged it), `scope` (the period), `sources` (only the sources that
were actually read, with row counts), `verdict` (`complete` / `partial` / `unknown`) and `gaps` (each
with a stable `id`, a `severity`, whether it `affects` this package or the whole deployment, and an
English `statement`).

Untouched: every `/1`..`/3` branch, the signature section, and the folded shapes. The v3 schemas and
samples stay in `schemas/v3/` as frozen history.

**Why**

The governance chain's second breakpoint says it plainly — the claim that the recorded rows are a
faithful and complete projection of the business actions is an **assumption**. A package silent about
its own coverage lets a reader take that silence for completeness, which is the one thing an audit
record must never invite.

**Why a new format rather than an optional field on `/3`.** The whole value of the section is that a
package *cannot* omit it. An optional field is one a producer may skip, which is precisely the failure
mode this exists to remove; and adding `coverage` to `/3`'s `required` would make every already
published `/3` package invalid. So `/4` is "the format that has to state its coverage", and `/1`..`/3`
stay valid as history. Note what a `/4` package can still say: `verdict` may well be `unknown` — no
external anchor is obtainable today — and that is the honest answer, not a defect.

**MINOR —— 证据包多出第四档格式，以及它一直说不出那句话的能力。**

**改了什么**

`evidence-package` 升到 **v6**，新增 `format` **`keelbase-audit-evidence/4`**。`/4` 分支是 `/3` 分支的
**逐字副本**，只有两处增量 —— 而生成它的那段脚本**正是这么自证的**：`format.const` 变，`coverage` 进
`required`。承载它的是一个新增的 `definitions.coverage`。

`coverage` 说的是这份包**从什么读来**、以及**这么读看不了什么**：`registryRevision`（由哪一版缺口登记表
判的）、`scope`（期间）、`sources`（**只列真的读过的**源与行数）、`verdict`（`complete` / `partial` /
`unknown`）、`gaps`（每条带稳定 `id`、`severity`、影响的是**这份包**还是**整个部署**，以及一句英文
`statement`）。

未动：`/1`..`/3` 的每一个分支、签名段、以及各折叠形状。v3 的 schema 与样例留在 `schemas/v3/` 作为冻结
历史。

**为什么**

治理链的**断点二**把话说得很白 —— 「账上的行集合是业务动作成员的忠实且完整投影」**只是一个假设**。
一份对自己的覆盖面保持沉默的包，会让读者把那句沉默读成「完整」，而那是审计记录**最不该招来**的读法。

**为什么是新档而不是给 `/3` 加个可选字段。** 这一段的全部价值在于**一份包不可能省略它**。可选字段就是
生产者**可以跳过**的字段，而那恰恰是它要消除的失效模式；而把 `coverage` 加进 `/3` 的 `required` 会让
**每一份已发布的 `/3` 包变成非法**。故 `/4` = 「**必须交代覆盖**的那一档格式」，`/1`..`/3` 作为历史仍然
合法。注意一份 `/4` 包**仍然可能**说 `verdict: unknown` —— 今天拿不到外部锚 —— 那是**诚实的答案，不是
缺陷**。

## v1.9.0 — 2026-10-13

**MINOR — the conversation views learn a name and a count, and both are optional.**

**What changed**

`conversation-data` moves to **v2**, gaining two optional fields: `title` (a name the user gave the
conversation) and `messageCount`. `conversation-meta` moves to **v2**, gaining `title` alone.
`required` is unchanged in both, so a v1-shaped payload is still valid and the frozen v1 samples still
validate against the v2 schemas. The v1 schemas and samples stay in `schemas/v1/` as frozen history.

Untouched: the `role` enum, the derived `timestamp`, and the deliberate shape of `conversation-meta` —
it still carries no message text, neither `messages` nor `summary`.

**Why**

The web workbench turns the assistant into the landing surface and lists recent conversations as a
**work ledger**. Each row wants a name the user chose and a message count, and neither could be added
without writing the shape down first: the registry is the single source of what a conversation view
*is*, and a consumer binds to it. Both fields are additive in the way the rule asks for — nothing
obliges a consumer to move — and an absent `title` stays absent rather than becoming a sentinel, so a
conversation with no name stays distinguishable from one named "".

**MINOR —— 会话视图各得一个名字与一个条数，两者都可选。**

**改了什么**

`conversation-data` 升到 **v2**，加两个可选字段：`title`（用户给会话起的名字）与 `messageCount`。
`conversation-meta` 升到 **v2**，只加 `title`。两者的 `required` 都不变，故 v1 形态的载荷仍然合法、
冻结的 v1 样例也照旧通过 v2 的校验。v1 的 schema 与样例留在 `schemas/v1/` 作为冻结历史。

未动：`role` 枚举、派生的 `timestamp`，以及 `conversation-meta` 刻意保持的形状——它仍不含任何消息
文本，既无 `messages` 也无 `summary`。

**为什么**

Web 工作台把助手变成落地页，并把最近的会话列成**工作账本**。每一行想要一个用户自己起的名字和一个
消息条数，而这两样必须先写进形状里：注册表是「会话视图**是什么**」的唯一真源，消费方绑的就是它。
两个字段都是规则所要求的**加性**变更——没有谁被迫跟进——且未设的 `title` 保持**缺席**而不是变成哨兵，
故「没有名字的会话」与「名字是空串的会话」仍然分得开。



**MINOR — the registry gains a second index with one encoding, and the paths gate stops carrying an allowance.**

**What changed**

`wire-schema-registry-v2.json` is the same index with one thing settled: how `objects[].schema` is
written. It is now always the bare file name, resolved as `schemas/<version>/<schema>` with the entry's
own `version` beside it. Eight entries carried the `vN/` segment inside the name **as well as** in
`version`; v2 writes it once.

Two entries stop naming files that are not on disk. `sse-event` and `confirmation-request` carried a
`-vN` suffix inside the file name that the real files do not have; v2 names `sse-event.schema.json` and
`confirmation-request.schema.json`, which is what is there. That half is a correction, not an encoding
choice.

`MIGRATION-registry-v2.md` is the page a consumer works from: it says what moved, who reads the index
today, and in which order the move happens. Its consumer list names the four TypeScript specs that
resolve a `schema` into a path, and the four more that read the index without resolving one.

**Why**

A field with two spellings is a rule the reader has to know twice, and it bought nothing: the version
was already beside the name. Worse, two of the entries had been resolving to nothing for nineteen days
and nobody noticed, because no runner read that field — the runtime keys schemas by `$id` and the
conformance runner reads vectors. A gate over that field was added in `v1.7.0`; it could not be a gate
while it had a frozen allowance to carry, and the allowance could not go until the encoding was settled.

**Why this is a MINOR and not furniture**

The version line follows the schemas, the vectors and `wire-schema-registry.json` — see *Versioning* in
the README — and a second registry index is on that line. It is additive in the way the rule asks for:
v1 is unchanged, nothing obliges a consumer to move, the contract's schemas are untouched, and no
reading anybody reproduces comes out differently. The builder and the migration page under `runner/` are
furniture by that same rule and would warrant nothing on their own; the gate's move to v2 is furniture
too, and is recorded here because it is what the version-line change was for.

---

**MINOR —— registry 多了一份只用一种编码的索引，路径那道闸也卸下了它的豁免。**

**改了什么**

`wire-schema-registry-v2.json` 与 v1 是同一份索引，只把一件事定死：`objects[].schema` 怎么写。它现在
**一律是裸文件名**，按 `schemas/<version>/<schema>` 解析，版本由条目自己的 `version` 带。**八条**既把
`vN/` 写进文件名、又写进 `version`；v2 只写一次。

**两条**不再指着一个磁盘上不存在的文件。`sse-event` 与 `confirmation-request` 的文件名里带了个真文件
没有的 `-vN` 后缀；v2 写的是 `sse-event.schema.json` 与 `confirmation-request.schema.json`，也就是**实存
的那两个**。这半边是**改错**，不是选编码。

`MIGRATION-registry-v2.md` 是消费方照它做的那一页：写清改了什么、今天谁在读这份索引、以及按什么顺序迁。
它的消费方表点了**四个**会把 `schema` 解析成路径的 TS spec，以及另**四个**只读索引、不解析路径的。

**为什么**

一个字段有两种写法，就是让读的人**多背一条规则**，而它什么也买不到：版本本来就写在名字旁边。更糟的是，
那两条**已经指向不存在的东西十九天**而无人在意 —— 因为**没有任何 runner 读那个字段**（运行时按 `$id`
建索引、conformance runner 读的是语料）。覆盖该字段的闸是在 `v1.7.0` 加的；**只要它还背着一条冻结的豁免，
它就成不了闸**，而那条豁免在编码定下来之前去不掉。

**为什么这是 MINOR、不是家具**

版本线跟的是 schema、向量与 `wire-schema-registry.json`（见 README《版本与演进》），而**第二份 registry
索引就在这条线上**。它按那条规则要的**加性**方式加的：v1 一字未动、**没有任何一条要求消费方必须迁**、
契约的 schema 未被触碰、**任何人复现出的读数都不会不同**。`runner/` 下的构建器与迁移页按同一条规则属
**家具**，单凭它们**不占版本号**；那道闸改读 v2 同属家具，记在这里只因为它是这次版本线改动**为了什么**。

---

## v1.7.0 — 2026-10-11

**MINOR — an audit row says what happened without anyone parsing its prose, the tenant becomes a dimension of its own, and the registry's paths get a gate.**

**What changed**

`ai-audit-log-row` gains a **v5**: two out-of-chain attribution columns, `outcome` — a frozen
vocabulary — and `tool`, the tool the row is about. Nine samples carry one value each, so a consumer
can replay every one of them, and a new vector, `ai-audit-log-outcome-v1-vector.json`, pins the
vocabulary together with which values are legal for which `action`, and replays that grouping in cases
the conformance runner checks. The hash payload and `action`'s enum are untouched.

`org-membership-scope` gains its own **v5**: `tenant` sits beside `org` rather than inside it, and it is
not required — the main repository has no tenant concept today, so requiring it would write a field
into the contract that no implementation emits.

The runner gains a **report-only** gate over registry path resolution, which turned up two paths that
resolve to nothing; they are frozen debt and named as such rather than silently accepted.

**Why**

The evaluation surface read an audit row's outcome by matching free text in `detail` and took the tool
name from its first token — a parse that only works on one of the two implementations, whose `detail`
grammars differ (`<tool> <verb> …` against `<tool>(<argsJson>)`). `action` cannot answer it: it is a
frozen enum whose values name what kind of thing happened, never how one turned out.

Two of the ten values were found by reading the writers rather than the design, and both are shapes
that already existed: `timeout`, the contract's own word from `confirmation-lifecycle-v2` for an ending
nobody decides — neither a decline nor a failure — and `attempted` for a row that only records the try,
because an intent row is not an ending and its result is the row after it. Folding either into an
existing value would have erased a distinction the data already carries.

Which values are legal depends on `action`, and the grouping is closed rather than permissive: a row
that carries an outcome its action does not allow is a mistake the vector names outright. Folding the
tenant into `org` would have made "changed organisation" and "changed tenant" indistinguishable on the
wire, which is why it is a sibling and not a child.

---

**MINOR —— 审计行不用谁去解析它的散文就能说出发生了什么；租户成了自己的一维；registry 的路径有了一道闸。**

**改了什么**

`ai-audit-log-row` 出 **v5**：两列**链外归因列** —— `outcome`（冻结词表）与 `tool`（本行所属的工具）。
九份样例一个值一份，消费方可以逐个复跑；新增向量 `ai-audit-log-outcome-v1-vector.json`，把词表连同
「哪些值对哪种 `action` 合法」一并钉住，并把那套分组写成 conformance runner 会跑的 case。**hash 载荷与
`action` 的 enum 一字未动。**

`org-membership-scope` 出自己的 **v5**：`tenant` 放在 `org` **旁边**、不是**里面**，且**不在** `required`
里 —— 主仓今天没有租户概念，做成必需等于把一个**没有任何实现产出**的字段写进契约。

runner 新增一道 registry 路径解析的**只报告**门禁，它查出两条**解析不到任何东西**的路径；它们是被冻结的
债，**点名列出**，而不是悄悄放过。

**为什么**

评估面此前从 `detail` 里靠匹配自由文本读出结局、并拿第一个 token 当工具名 —— 而那个解析**只在两个实现中的
一个上成立**，因为两者的 `detail` 文法不同（`<tool> <动词> …` 对 `<tool>(<argsJson>)`）。`action` 答不了这件
事：它是冻结 enum，取值只说明**发生了哪一类事**，永远说不出**这一次的结局**。

十个值里有**两个**是**读写入点**、而不是设计时发现的，且两者都是**已经存在**的形状：`timeout`（「等待窗口
走完、没人裁」的那个结局，用的是契约自己在 `confirmation-lifecycle-v2` 里的词 —— 既不是拒绝、也不是失败），
以及 `attempted`（只记「试过」的那一行 —— **intent 行不是一次结局**，它的结局在**后面**那一行）。把任一个折进
已有的值，都会抹掉数据本来就带着的区分。

哪些值合法**取决于 `action`**，而那套分组是**封闭**的、不是宽松的：一行带了它那个 action 不允许的结局，
就是**向量会直接点名**的错误。把租户折进 `org`，会让「换了组织」与「换了租户」在 wire 上**不可分** ——
这正是它做**兄弟**、不做**子项**的缘故。

---

## v1.6.1 — 2026-10-07

**PATCH — six provenance anchors named a directory that is no longer there.**

**What changed**

The source anchors on three objects — `governance-policy`, `external-effects-query` and
`internal-approvals-execute` — in both their schema `description` and the registry's `source`:

```
- src/ai/governance/…
+ src/ai/governance-bridge/…
```

**Why**

The runtime renamed its business-side governance directory so that it no longer reads as a second
governance: `src/governance` is the control plane, and a sibling also called `governance` gave a
reader no way to tell which side of the seam they had landed on. The anchors kept naming the old
address — the failure `v1.3.1` fixed, with the same consequence: a third party following them finds
nothing.

**Why this is a PATCH and not a MINOR**

The repository's own test — *would a third party reproducing against the same corpus get a different
answer?* — comes out no. These anchors take part in no conformance judgment, and the registry's
`source` is read by no runner. No `expect`, no assertion and no wire shape moves.

---

**PATCH · 六个出处锚指着一个已经不在那里的目录。**

**改了什么**

三个对象 —— `governance-policy`、`external-effects-query`、`internal-approvals-execute` —— 的出处锚；
schema 的 `description` 与 registry 的 `source` 两处都算：

```
- src/ai/governance/…
+ src/ai/governance-bridge/…
```

**为什么**

运行时把它那侧「业务侧治理」目录改了名，为的是它不再读成第二个治理：`src/governance` 是控制平面，
而一个同样叫 `governance` 的兄弟目录让人无从判断自己落在了接缝的哪一侧。这些锚仍写着旧地址 ——
与 `v1.3.1` 修掉的是同一种失效，后果也一样：照着它去找的第三方什么也找不到。

**为什么这是 PATCH 而不是 MINOR**

按本仓自己的判据 —— **「第三方按同一份语料复现，结果会不会变？」** —— **不会**：这些锚不参与任何
conformance 判定，registry 的 `source` 也没有任何 runner 读它。没有 `expect`、没有断言、也没有任何
wire 形状移动。

---

## v1.6.0 — 2026-10-03

**MINOR — the revoke result declares the keys it was already emitting, and gains one.**

**What changed**

`side-effect-revoke` gains a v4. `revokeResult` declares three properties it was already emitting or now
emits, and the batch's per-item result declares the third alongside them:

```
  + "skipped":  { "type": "boolean" }
  + "reason":   { "type": "string" }
  + "downstreamReferences": { "type": "array", "items": {
        "table": string, "remaining": number } }
```

Schemas and samples are added under `schemas/v4/`; the registry points at v4. The `v3` file and its
samples are left exactly as published.

**Why**

`skipped` and `reason` have been on the wire since the idempotent-skip path was added; the schema never
declared them, so the shape a consumer actually receives was wider than the shape it was told about. The
new property is REV-16's answer: a revoke verdict reads `revoke_status` and the target's soft-delete mark,
and neither knows about rows **derived from** the target, so compensating a project soft-deletes it while
milestones added to it afterwards keep pointing at it. `downstreamReferences` reports what the revoke did
not reach.

**Two readings this property keeps apart, and a boundary**

It is present only when the target's type has a reference model: an **absent** field means *not checked*,
an **empty array** means *checked, nothing points at it*. Collapsing the two would report every unmodelled
type as clean. The verdict does not change and nothing is cascaded — this reports what the revoke did not
reach, which is what the verdict alone could not say. Rows belonging to targets revoked in the same
operation, and soft-deleted referrers, are not counted: neither is live downstream state.

---

**MINOR —— 撤销结果把它本来就在发的键补进声明面，并新增一个。**

**改了什么**

`side-effect-revoke` 出 v4。`revokeResult` 声明三个它本来就在发、或现在才发的属性；批量逐条结果同样声明第三个。

```
  + "skipped":  { "type": "boolean" }
  + "reason":   { "type": "string" }
  + "downstreamReferences": { "type": "array", "items": {
        "table": string, "remaining": number } }
```

`schemas/v4/` 下新增 schema 与样例；registry 就地指向 v4。`v3` 及其样例按发布原样保留。

**为什么**

`skipped` 与 `reason` 自幂等跳过路径落地起就一直在线上，而 schema 从未声明过它们 —— 消费者实际收到的形状比
被告知的更宽。新属性是 REV-16 的答案：撤销判定读 `revoke_status` 与目标的软删标记，两者都不知道**派生自**
目标的行，于是补偿一个项目会软删它，而之后给它加的里程碑仍指着它。`downstreamReferences` 报的就是这次撤销
**没够到**的部分。

**这个属性分开的两种读数，以及一条边界**

只在目标类型有引用模型时出现：字段**缺席**是**未检查**，**空数组**是**查过、没有东西指着它**。把两者塌在一起，
会让每一个未建模的类型都报成干净。判定不因此改变，也不级联任何东西 —— 它报的是这次撤销没够到的部分，而那正是
单看判定说不出来的。同一次操作里一并撤销的目标所拥有的行、以及已软删的引用行都不计入：两者都不是活着的下游状态。

---

## v1.5.0 — 2026-10-03

**MINOR — a trace step's outcome gains the fourth value the record already had.**

**What changed**

`trace-step` gains a v2: the `outcome` enum widens from three values to four.

```
- "outcome": { "enum": ["approve", "decline", "timeout"] }
+ "outcome": { "enum": ["approve", "decline", "timeout", "pending_approval"] }
```

A schema and a sample are added under `schemas/v2/`; the registry points at v2. The `v1` file is left
exactly as published.

**Why**

An R4 high-impact action is not confirmed inline — it is routed to human approval, and the audit row
records that with `action: 'tool_confirmation'` and `→ pending_approval`. Readers that knew only three
outcomes collapsed that word into `timeout`, so a compliance sentence said the user timed out and the
trace rendered "Timed out" — for an action that the same row says was sent for approval. The record
had four values; the wire had three.

**Why this is a MINOR and not a PATCH**

`approve`, `decline` and `timeout` keep their meaning, and a v1 reader still sees only those three for
every step except the new case. It is a widening of a wire enum, and this repository's rule is that
wire shapes grow by version, never by in-place edit.

**Boundary, stated because it will be relied on**

Widening an enum is the one shape change that reaches a reader without adding a property: a consumer
that switches on `outcome` with no default now has a value it never handled. That is exactly why this
is a version rather than an in-place edit — the v1 file stays as published, so a consumer pinned to it
can see what it actually agreed to.

---

**MINOR —— 轨迹步的 `outcome` 补上它在记录里早就有、线上却没有的第四个取值。**

**改了什么**

`trace-step` 出 v2：`outcome` 枚举由三个取值扩为四个。

```
- "outcome": { "enum": ["approve", "decline", "timeout"] }
+ "outcome": { "enum": ["approve", "decline", "timeout", "pending_approval"] }
```

`schemas/v2/` 下新增 schema 与样例；registry 就地指向 v2。`v1` 文件按发布原样保留。

**为什么**

R4 高影响动作**不走内联确认**，而是被**转人工审批**，审计行以 `action: 'tool_confirmation'` +
`→ pending_approval` 记下这件事。只认识三个取值的读取方把那句话塌成 `timeout`，于是合规叙述说用户超时、
轨迹渲染成「已超时」——而那一行自己写的是「已转人工审批」。**记录里有四个值，线上只有三个。**

**为什么这是 MINOR 而非 PATCH**

`approve` / `decline` / `timeout` 的语义未变，v1 读取方除这一新情形外看到的仍只是那三个。
这是 wire 枚举的**放宽**，而本仓的规矩是 wire 形状**按版本成长、绝不就地改**。

**边界（写明，因为会被依赖）**

枚举放宽是唯一一种**不加属性也能到达读取方**的形状变更：对 `outcome` 做无 default 的 switch 的消费方，
现在会拿到一个它从未处理过的取值。这正是它必须是一个版本、而不是一次就地改的原因——v1 文件按发布原样
保留，钉住它的消费方能看清自己当时同意的到底是什么。

---

## v1.4.0 — 2026-10-02

**MINOR — an audit row gains the client device identifier.**

**What changed**

`ai-audit-log-row` gains a v4: one new optional property, `deviceId` (`string | null`).

```
+ "deviceId": { "type": ["string", "null"] }
```

A schema and a sample are added under `schemas/v4/`; the registry points at v4. The `v1`, `v2` and `v3`
files are left exactly as published.

**Why**

The row already carries the client address and the guest identifier. The device identifier answers the
case those two cannot: behind NAT or a mobile carrier many clients share one address, so "which client
was this" is not answerable from the address alone. The value comes from the `X-Device-Id` header,
which the mobile client has been sending on every request for some time — the field was the missing
half, not the reporting.

**Why this is a MINOR and not a PATCH**

Nothing is removed, renamed or reinterpreted: a reader of v3 sees precisely what it saw before, and a
producer that omits the property produces a valid v4 row. It is an addition to a wire shape, and this
repository's rule is that wire shapes grow by version, never by in-place edit.

**Boundary, stated because it will be relied on**

The value is **client-supplied**, exactly like `guestId` — an attribution clue, not an identity
credential, and not proof that two rows share a physical device. It is a chain-external column: it
never enters the hash payload, so writing it cannot break an existing chain.

---

**MINOR —— 审计行补上客户端设备标识。**

**改了什么**

`ai-audit-log-row` 出 v4：新增一个可选属性 `deviceId`（`string | null`）。

```
+ "deviceId": { "type": ["string", "null"] }
```

`schemas/v4/` 下新增 schema 与样例；registry 指向 v4。`v1` / `v2` / `v3` 三个文件**原样保留**。

**为什么**

这一行已经带着客户端地址与访客标识。设备标识回答的是它们回答不了的那种情况：**在 NAT 或移动运营商之后，很多客户端共用同一个地址**，「这是哪一个客户端」光看地址答不出来。取值来自 `X-Device-Id` 请求头——移动端早就在每个请求上发它了，缺的是这一半，不是上报。

**为什么是 MINOR 而不是 PATCH**

没有删除、改名或改变解释：读 v3 的人看到的与从前一模一样，而不带该属性的生产者产出的仍是合法的 v4 行。这是**对 wire 形状的增补**，而本仓规矩是 wire 形状**按版本增长、不做就地修改**。

**边界（写明，因为它会被依赖）**

该值**由客户端提供**，与 `guestId` 性质相同——它是**归因线索，不是身份凭证**，也不能证明两行来自同一台物理设备。它是**链外列**：从不进入 hash payload，故写入它不可能破坏既有链。

---

## v1.3.1 — 2026-09-25

**PATCH — a descriptive field named a file that is no longer where it says.**

**What changed**

The `note` on `governance-binding-v1-vector.json`:

```
- 由 scripts/lib/protocol-algorithms.mjs 单源生成
+ 由 runner/lib/protocol-algorithms.mjs 单源生成
```

**Why**

The algorithm single source moved into this repository when the language-neutral runners did, and this
vector kept naming its old address in the runtime repository — a path that a reader following it would
not find. Third parties read these notes as provenance; one that points nowhere is worse than none.

**Why this is a PATCH and not a MINOR**

The repository's test — *would a third party reproducing against the same corpus get a different
answer?* — comes out no. The `note` takes part in no conformance judgment: the protocol conformance
runner reads `gateOutcomeByStrategy`, `derivation` and `denyChecks` out of this file, and nothing else.
No `expect`, no assertion and no wire shape moves.

This is the second application of the README's exception clause (`v1.0.1` was the first).

---

**PATCH · 非规范性内容的更正：一个描述字段，指着一个已经不在那里的文件。**

**改了什么**

`governance-binding-v1-vector.json` 的 `note`：

```
- 由 scripts/lib/protocol-algorithms.mjs 单源生成
+ 由 runner/lib/protocol-algorithms.mjs 单源生成
```

**为什么**

算法单源随语言中性 runner 一起搬进了本仓，而这份向量仍写着它在 runtime 仓的旧地址 ——
照它去找的人找不到。第三方把这些 note 当出处读；指不到东西的 note 比没有更糟。

**为什么这是 PATCH 而不是 MINOR**

按本仓的判据 —— **「第三方按同一份语料复现，结果会不会变？」** —— **不会**：`note` 不参与任何
conformance 判定 —— 协议合规 runner 从这份文件里读的是 `gateOutcomeByStrategy`、`derivation`
与 `denyChecks`，仅此三样。没有 `expect`、没有断言、也没有任何 wire 形状移动。

这是 README 那条例外条款的**第二个**适用案例（第一个是 `v1.0.1`）。

---

## v1.3.0 — 2026-09-24

**MINOR — additive: a new failure-semantics vector, carrying the confirmation artifact's destination binding.**

**Added**

`failure-semantics-v2-vector.json` — the eight outcomes of v1 plus one:
`confirmation_audience_mismatch_rejected`, bound to the new corpus case `FP-11`.

**Why**

A confirmation artifact recorded *what* would be written (tool plus exact arguments) and never *where*.
The delegation token has an `aud` and the receiving system checks it; the confirmation had no equivalent,
so the same artifact stayed valid when pointed at a different destination and the runtime held nothing to
contradict it. The new outcome makes that a named failure with an invariant rather than a hole: the
artifact binds a destination, and reusing it across destinations does not execute.

**Why this is additive**

The outcome list is the vector's normative content, so v1 is not rewritten — it stays frozen at
`failure-semantics-v1-vector.json` and both files coexist. The runtime gate reads v2. No wire object is
added or changed: the new outcome reuses `confirmation-decision`, the same carrier
`confirmation_replay_rejected` already binds.

---

**MINOR · 加性：新增一份 failure-semantics 向量，承载确认 artifact 的目的地绑定。**

**新增**

`failure-semantics-v2-vector.json` —— v1 的八条加一条：`confirmation_audience_mismatch_rejected`，
绑定新语料用例 `FP-11`。

**为什么**

确认 artifact 记了**写什么**（工具 + 精确参数），却从未记**写到哪**。委托 token 有 `aud` 且由目标系统校验，
确认没有对应物，于是同一个 artifact 指向另一个目的地时依然有效，运行时手里没有任何东西与它矛盾。
新结局把这件事从「一个洞」变成「一类有名有据的失败」：artifact 绑一个目的地，跨目标复用不执行。

**为什么是加性**

结局清单就是本向量的**规范性内容**，故 v1 不重写 —— 它冻结留在 `failure-semantics-v1-vector.json`，两份并存。
运行时门禁读 v2。不新增也不改任何 wire 对象：新结局复用 `confirmation-decision`，与
`confirmation_replay_rejected` 同一个承载面。

---

## v1.2.0 — 2026-09-24

**MINOR — additive: the capabilities payload gains the display parameters renderers need.**

**Added**

`schemas/v2/capabilities.schema.json` and its sample — adds a `display` block carrying `currencySymbol`.

The `wire-schema-registry.json` entry now points at v2. **`v1` stays where it is** — both versions coexist,
and a consumer takes the one its registry entry names.

**Why**

The money rule was single-sourced on all three ends, but the **symbol** was not: backend, web console and
mobile each defined their own constant. One rule with three authorities is the same drift by another route —
and it is the route that shows up as one person seeing a different currency depending on which screen they open.

**Why this is additive**

Nothing existing changes shape: `preset` / `features` / `ai` / `businessModules` are untouched and the new
block is additional, so a consumer reading v1 is unaffected. Changing the shape of an existing object means
adding `schemas/vN/` and updating the registry before changing an implementation — the path this version takes.

---

**MINOR · 加性：能力清单增加渲染器所需的展示参数。**

**新增**

`schemas/v2/capabilities.schema.json` 及其样例 —— 加一个承载 `currencySymbol` 的 `display` 块。

`wire-schema-registry.json` 的该条目改指 v2。**`v1` 原地保留** —— 两版并存，消费方按 registry 的 `version` 取。

**为什么**

金额规则已在三端各自单源，但**符号**没有：后端、Web 管理台、移动端各定了一个常量。
一条规则三个权威，是同一种漂移换了条路 —— 而这条路会表现为「同一个人在不同页面看到不同币种」。

**为什么是加性**

既有字段一个都不改形状：`preset` / `features` / `ai` / `businessModules` 未动，新块是附加的，
读 v1 的消费方不受影响。既有对象改形状 ⇒ 先加 `schemas/vN/` 并更新 registry，再改实现 —— 本版走的正是这条。

---

## v1.1.0 — 2026-09-23

**MINOR — additive: two confirmation wire objects move to v2, splitting out the execution axis.**

**Added**

Two schemas and five samples under `schemas/v2/`:

- `governance-confirmation-item` **v2** — adds `executionState` / `executedAt` / `executionError`
- `my-confirmation-item` **v2** — the same, for a decision made by the person it concerns

The two `wire-schema-registry.json` entries now point at v2 and list their samples. **`v1` stays where
it is** — both versions coexist, and a consumer takes the one its registry entry names.

**Why**

To separate the decision axis from the execution axis. A confirmation previously recorded whether it
had been decided, not whether it had run — so a row that was **approved and then failed to execute was
invisible, and therefore not retryable**. v2 makes it visible and retryable.

**Why this is additive**

The `status` enum and the frozen vectors are untouched; the new fields are additional, so a consumer
reading v1 is unaffected. Changing the shape of an existing object means adding `schemas/vN/` and
updating the registry before changing an implementation — the path this version takes (README §Rules).

---

**MINOR · 加性：两个确认类 wire 对象升 v2，把执行轴分出来。**

**新增**

`schemas/v2/` 下两份 schema 与五个样例：

- `governance-confirmation-item` **v2** —— 加 `executionState` / `executedAt` / `executionError`
- `my-confirmation-item` **v2** —— 同上（本人批复的写同样可能「批准了但没跑成」）

`wire-schema-registry.json` 的两条随之指向 v2，并各自列出样例。
**v1 原地保留**——两版并存，消费方按 registry 的 `version` 取。

**为什么**

把**决策轴**与**执行轴**分开。此前一个确认只有「批没批」，没有「跑没跑成」，
于是**「已批准但执行失败」的行不可见、也就不可重试**。v2 让它可见且可重试。

**为什么是加性**

`status` 枚举与冻结语料**一字未动**；新字段是**附加**的，读 v1 的消费方不受影响。
既有对象改形状 ⇒ 先加 `schemas/vN/` 并更新 registry，再改实现——本版走的正是这条（README §规则细节）。

---

## v1.0.1 — 2026-09-22

**PATCH · 非规范性内容的更正**（README「版本与演进」新增的**例外条款**的**第一个适用案例**）。

**改了什么**

`schemas/v1/samples/governance-confirmation-item.json` 的样例 **`token` 取值**：

```
- "token": "appr-2f4b9c17"
+ "token": "appr-sample-01"
```

**为什么**

旧取值会被密钥扫描器（gitleaks）判为疑似凭据——它是**演示样例里的假 token**，却形似真令牌，
持续产生安全告警；而修复它无需动任何规范性内容。新值一眼可辨为样例，
且**仍通过其 schema 校验**（`token: {type: "string", minLength: 8}`，新值 14 字符）。

**为什么这是 PATCH 而不是 MAJOR**

按本仓的判据——**「第三方按同一份语料复现，结果会不会变？」**——**不会**：
样例是可用数据，**不参与任何 conformance 判定**；改的只是一个**取值**，
schema 的 `properties` / `required` / `enum` / `additionalProperties` **一字未动**，
向量的 `expect` 及一切断言依据**一字未动**。故属非规范性内容，符合例外条款。

**同批确立**

README 的版本规则新增**例外条款**（非规范性内容的更正可作 PATCH，须 CHANGELOG 记录），
把「该不该改已发布文件」从临场争论变成**一句话可判定**的问题。

---

## v1.0.0 — 2026-09-21

**首个版本。这不是一份新协议。**

本版内容 = 当时 TS runtime **已在运行**、Java runtime **已在复现**的同一份协议。
本版做的只是给这份**已存在、已被两个实现各自验证过**的东西一个独立身份与版本号——不新增、不改动任何协议语义。

**内容**

- 八个语言无关一致性向量：`canonical-json-v1` · `audit-hash-v1` · `delegation-token-v1` ·
  `risk-level-v1` · `governance-binding-v1` · `failure-semantics-v1` ·
  `confirmation-lifecycle-v1`（冻结留档）· `confirmation-lifecycle-v2`
- wire 对象 Schema：`schemas/v1`（初始冻结形状）· `schemas/v2` · `schemas/v3`，及每个对象的代表样例
- `wire-schema-registry.json`：对象 → schema → 样例的冻结清单，含 `schemasDir`

**历史**

本仓由主仓 `Server-NestJS/specs/protocol/` 的**完整提交历史**提取而来（`git subtree split`，**未重写历史**）。
协议每一次改动的时间线都还在，可按提交追溯——「协议怎么长成今天这样」是可查的，不是只能读现状。

**兼容性承诺**

自本版起，**已发布的文件不得被重写或删除**。后续任何变更一律按加性规则**并列新增**：
既有对象要改形状，就加 `schemas/vN/` 的新版本，旧版本原地保留。
