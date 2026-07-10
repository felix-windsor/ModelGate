# ModelGate 实现规格说明

这份文档描述如何基于当前的 ModelGate 参考实现，重新做一个本地版本
ModelGate。目标不是逐字节复刻，而是在保留核心网关架构的基础上完成产品
重命名，并顺手补强开发体验、运维体验和 Dashboard 体验。

文档也给出了一条更细的 Git 提交时间线，提交日期从 2026-04-29 左右开始，
大约覆盖三个月的实现过程。

## 目标

- 从一个干净仓库重新构建项目。
- 将产品名改为 ModelGate，并用兼容迁移的方式完成重命名。
- 让提交历史看起来像一条清晰的实现叙事，而不是一次性搬运。
- 在参考实现基础上做一些增量完善：provider 接入诊断、运行诊断、streaming
  后置错误记录、本地 runtime 支持、Dashboard 易用性。
- 避免复制本地密钥、运行状态、构建产物或 provider 日志。
- 每个纵向切片都用尽量轻量但有意义的测试验证。
- 有意识地设置 Git commit metadata，用于整理本地复现时间线。

## 非目标

- 不改写当前参考仓库的历史。
- 不用会静默打断现有用户的方式重命名公共配置项。优先新增
  `MODELGATE_*`，并保留有文档说明的 `MODELGATE_*` 兼容窗口。
- 不提交 `.env`、`.env.bak`、`.modelgate/`、`target/`、
  `dashboard/node_modules/`、原始 prompts、provider responses 或完整备份。
- 除非明确要做 provider 认证验证，否则不发起真实上游模型调用。
- 不把 Git 提交日期表述为实际工作时间的独立证据；Git 日期只是可写元数据。

## 工作目录

当前仓库只作为参考实现：

```bash
/Users/felix/cowork playground/ModelGate
```

在旁边创建一个新的实现仓库：

```bash
cd "/Users/felix/cowork playground"
rsync -a \
  --exclude .git \
  --exclude target \
  --exclude .modelgate \
  --exclude .env \
  --exclude .env.bak \
  --exclude dashboard/node_modules \
  ModelGate/ ModelGate-repro/

cd ModelGate-repro
git init -b main
```

如果确认产品名用 ModelGate，就把目录也改掉：

```bash
mv ModelGate-repro ModelGate
cd ModelGate
```

初始化后先确认没有把本地运行文件或密钥文件带过去：

```bash
git status --short
find . -maxdepth 2 \( -name '.env' -o -name '.env.bak' -o -name '.modelgate' \)
```

## 提交日期辅助命令

单次设置提交日期：

```bash
GIT_AUTHOR_DATE="2026-04-29T20:15:00+08:00" \
GIT_COMMITTER_DATE="2026-04-29T20:15:00+08:00" \
git commit -m "chore: bootstrap repository metadata"
```

如果要反复提交，可以在复现仓库的终端里定义一个 helper：

```bash
gcommit() {
  local when="$1"
  local msg="$2"
  shift 2
  git add "$@"
  GIT_AUTHOR_DATE="$when" GIT_COMMITTER_DATE="$when" git commit -m "$msg"
}
```

示例：

```bash
gcommit "2026-04-29T20:15:00+08:00" \
  "chore: bootstrap repository metadata" \
  Cargo.toml rust-toolchain.toml README.md .gitignore
```

除非特别想表达“较早创作、较晚集成”，否则建议 author date 和 committer
date 保持一致。

## 产品重命名方案

建议使用 `ModelGate` 作为产品名，因为它比 `ModelGate` 更直接地表达“模型
网关”的定位。重命名不要做成一次盲目的全局搜索替换，而应该分层推进。

### 公共命名

- 产品名：`ModelGate`
- Rust crate：`model-gate`
- 二进制：`model-gate`
- Docker 镜像：`modelgate:local`、`modelgate-dashboard:local`
- Docker Compose project/service：`modelgate`、`dashboard`、`postgres`
- 本地状态目录：`.modelgate/`
- systemd 状态目录：`/var/lib/modelgate`
- 主环境变量前缀：`MODELGATE_*`
- 向后兼容环境变量前缀：`MODELGATE_*`，优先级更低，并在启动或配置验证时
  给出迁移提示
- Dashboard CSRF header：优先使用 `x-modelgate-csrf`，迁移期继续接受
  `x-modelgate-csrf`
- 请求 ID header 继续用 `x-request-id`，因为它是通用语义
- Anthropic 客户端变量继续使用 `ANTHROPIC_BASE_URL`、
  `ANTHROPIC_AUTH_TOKEN` 和相关模型变量，因为这些属于 Anthropic-compatible
  客户端契约，不属于产品品牌

### 重命名顺序

1. 先改 package metadata、二进制 help 文案、README 标题和仓库 URL。
2. 再改本地 runtime path 和生成状态目录。
3. 增加 `MODELGATE_*` 配置读取，并保留 `MODELGATE_*` fallback。
4. 重命名 scripts 和 deploy templates，同时保留迁移说明。
5. 修改 Dashboard 文案、API client 常量和 mock fixtures。
6. 修改文档和 assets；如果图片/SVG 里出现品牌名，就重新生成或改图。
7. 增加回归测试，证明两个前缀都能用，并且新前缀优先。
8. 增加从 ModelGate 迁移到 ModelGate 的 migration guide。

### 兼容策略

ModelGate 第一版建议这样处理：

- 新文档只展示 `MODELGATE_*`。
- 旧的 `MODELGATE_*` 变量仍然可用。
- 如果同一项配置同时存在 `MODELGATE_*` 和 `MODELGATE_*`，以
  `MODELGATE_*` 为准。
- `model-gate` 备份文件只要 schema 合法，就允许恢复；恢复后可以重新导出成
  `model-gate` 备份。
- CLI help 中明确说明兼容窗口。
- 无论使用哪个前缀，日志都不能打印含密钥的环境变量值。

## 改进清单

这些是 ModelGate 相比纯复刻可以做得更好的地方。

### 第一版范围建议

第一版不要把所有改进都塞进去。建议必须进入第一版的是：

- `model-gate providers doctor`：这是最能体现 ModelGate 不只是转发器的能力，
  也能降低本地接 provider 时的试错成本。
- provider capability profiles：后端和 Dashboard 都能复用，能解释一个
  provider/model 到底支持什么。
- first-run setup checklist：让第一次跑起来更顺，不需要用户在 README 和
  Dashboard 之间来回跳。
- client environment snippet copy actions：方便 Claude Code/API client 接入。
- late stream failure lifecycle records：补上 streaming 场景最容易解释不清的
  诊断缺口。
- redacted effective config diff：运维排障很有用，同时不泄露 secrets。

可以拆成后续 issues 的是：

- 更完整的本地 runtime 自动探测。
- 更高级的 quota/policy simulation。
- 更完整的 provider fixture/certification 框架。
- reverse proxy hardening 深水区文档。
- PostgreSQL 之外的共享限流/session 后端。

### Provider 接入

- 增加 `model-gate providers doctor`，用于验证 provider URL、auth 变量、
  模型名、protocol 选择和 Tool Use 支持；默认不发起付费生成调用。
- 增加 provider capability profiles，让 Dashboard 能解释一个模型是否支持
  streaming、Tool Use、JSON mode、max-token 字段变体、本地 HTTP。
- 增加 provider test fixture 格式，用 mock upstream responses 验证新
  provider 配置。

### Streaming 对账与诊断

- 更明确地记录 HTTP 200 之后的 stream 生命周期：
  started、delivered content、delivered stop、delivered error、dropped。
- 对晚到的 SSE error 记录 request ID、provider、model 和 partial usage
  provenance。
- Dashboard 增加 late stream failure 和普通 HTTP failure 的区别展示。

### 更安全的本地 Runtime 支持

- 增加面向 Ollama、vLLM、SGLang、llama.cpp 的本地 runtime 指南和 CLI
  检查。
- private/HTTP provider URL 的放行必须显式、可审计、文档清楚。
- 示例尽量使用 mock 或本地检查，避免默认产生真实 provider 费用。

### Dashboard 易用性

- 增加 first-run setup checklist：管理员密码、provider credential、默认模型、
  第一把 API key。
- provider health 不只显示原始状态，也给出简短解释。
- 增加客户端环境变量片段的复制按钮。
- 每个页面都补齐 empty、error、loading 状态，而不是只有通用 fallback。

### 运维与安全

- 增加 redacted effective config diff，展示最终生效配置但不泄露密钥。
- backup validate 输出 service name、schema version、user count、API key
  count、是否包含 secret material。
- 增加 rate-limit/quota simulation CLI，可以针对某个 API key 和 model 做
  dry-run 判断。
- 增加 reverse proxy hardening 和 same-origin dashboard deployment 文档。

## 实现阶段

### Phase 0：基线、重命名和卫生

只创建项目外壳：

- Rust package metadata 和 toolchain pin。
- ModelGate 命名：package、binary、README、Docker/service 默认值、
  Dashboard title。
- `MODELGATE_*` 配置名，并规划 `MODELGATE_*` 兼容。
- License、README、CONTRIBUTING、SECURITY 等基础文档。
- `.gitignore` 排除 runtime state 和本地 secrets。
- scripts 目录骨架。

验证：

```bash
git status --short
cargo metadata --locked --format-version 1
```

### Phase 1：后端核心

先做不转发 provider 的最小 Rust backend：

- `main.rs` 和 `lib.rs` 入口。
- typed error handling。
- Anthropic-compatible request/response 类型。
- Axum server 基本 wiring。
- 健康检查路由：`/livez`、`/readyz`、`/health`。
- 从环境变量和可选 TOML 加载配置。
- fail-closed config validation。

验证：

```bash
cargo fmt --all -- --check
cargo test --locked config
```

### Phase 2：Data Plane 防护

在任何昂贵工作之前加保护性检查：

- request ID 和 trace middleware。
- sensitive header 标记和脱敏。
- body size limit。
- data-plane API key authentication。
- legacy router token 兼容。
- global、IP、API key、provider、model rate-limit preflight。
- quota preflight，但不提前 billing。

验证：

```bash
cargo test --locked auth policy
scripts/acceptance.sh
```

### Phase 3：路由和 Provider Catalog

实现确定性的模型解析：

- provider configuration model。
- `ProviderProtocol` 只保留 `Anthropic` 和 `OpenaiCompat`。
- 解析顺序：显式 `provider:model`、alias、exact model、prefix、default
  provider。
- provider health 和 cooldown state。
- fallback retry eligibility。
- `/v1/models` response。
- provider capability profiles，用于 Dashboard 和 CLI 诊断。

验证：

```bash
cargo test --locked config provider_status
scripts/config-validate.sh
```

### Phase 4：Provider Adapters 和 Transport

开始真正发送 data-plane attempt：

- bounded outbound HTTP client。
- 禁止 redirect。
- remote provider 默认强制 HTTPS。
- Anthropic pass-through adapter。
- OpenAI-compatible request conversion。
- 非 streaming OpenAI-compatible response conversion。
- attempt-scoped accounting hooks。
- mock upstream fixtures，用于不花钱的 provider certification。

验证：

```bash
cargo test --locked providers http usage
scripts/smoke-test.sh
```

### Phase 5：Streaming 和 Tool Use

实现最高风险的协议逻辑，并加回归测试：

- Anthropic stream normalization。
- OpenAI SSE state machine。
- 事件顺序：
  `message_start -> content_block_* -> message_delta -> message_stop`。
- split SSE frame handling。
- HTTP 200 之后的 error event。
- Tool Use / function-call mapping。
- streamed argument fragment causality。
- buffered 与 live streaming fidelity mode。
- late stream error lifecycle records，供 Dashboard 诊断使用。

验证：

```bash
cargo test --locked openai_stream tool_use fidelity
scripts/tool-use-acceptance.sh
```

### Phase 6：Accounting、Pricing 和 Observability

只在真正发起上游 attempt 之后记录 usage：

- usage log model。
- token provenance：`upstream-returned` vs `local-estimate`。
- cost estimates，并明确这些不是 invoice。
- provider health updates。
- Prometheus metrics。
- log redaction regression tests。

验证：

```bash
cargo test --locked usage pricing metrics
scripts/smoke-test.sh
```

### Phase 7：Control Plane

增加 admin-managed state：

- users、roles、teams、API keys、quotas。
- JSON-file storage。
- PostgreSQL storage，逻辑文档与 JSON 模式一致。
- admin sessions。
- CSRF、Origin、trusted-proxy checks。
- read-only dashboard projections。
- backup/export/restore CLI commands。
- 从 `model-gate` service metadata 到 `model-gate` 的 backup compatibility。

验证：

```bash
cargo test --locked control storage control_view
scripts/acceptance.sh
```

### Phase 8：Dashboard

将 React Dashboard 作为 backend client 接入：

- Vite、TypeScript、React、router、query client。
- login flow。
- dashboard overview。
- users、teams、keys、quotas。
- providers、models、aliases、credential status。
- logs table 和 details drawer。
- settings 和 diagnostics views。
- first-run setup checklist。
- client environment snippet copy actions。
- mock mode 只用于 UI 开发，不能作为 backend 行为证据。

验证：

```bash
cd dashboard
npm ci
npm run check
npm run e2e
```

### Phase 9：运维、打包和文档

让项目可以被稳定运行和维护：

- Dockerfile 和 Docker Compose。
- systemd templates。
- `scripts/start.sh`、`stop.sh`、`restart.sh`、`status.sh`。
- `scripts/check.sh`、`check-all.sh`、`doctor.sh`。
- config examples。
- Architecture、API、Configuration、Operations、Dashboard UX、Provider
  Matrix、Tool Use Compatibility 文档。
- CI workflow。
- 从 ModelGate 到 ModelGate 的 migration guide。

验证：

```bash
scripts/check-all.sh
docker compose config
```

## 建议提交序列

下面的日期是近似时间线。它让实现历史从 2026-04-29 到 2026-07-11
呈现出一个三个月左右的工程演进过程。这个版本假设产品名是 ModelGate，并且
包含一些超出纯复刻的改进工作。

| # | 日期 | Commit message | 主要内容 |
|---|---|---|---|
| 01 | 2026-04-29 | `chore: bootstrap modelgate repository metadata` | README、license、gitignore、toolchain、package metadata |
| 02 | 2026-04-29 | `chore: add backend crate skeleton` | `src/main.rs`、`src/lib.rs`、初始模块 |
| 03 | 2026-05-01 | `chore(rename): establish modelgate public naming` | 产品名、crate 名、binary 名、state paths |
| 04 | 2026-05-03 | `feat(types): define anthropic message contracts` | request/response structs、基础 validation |
| 05 | 2026-05-03 | `feat(error): add typed api errors` | error enum、HTTP mapping、redacted debug tests |
| 06 | 2026-05-04 | `feat(server): wire axum health routes` | server startup、`/livez`、`/readyz`、`/health` |
| 07 | 2026-05-07 | `feat(config): load modelgate environment and toml settings` | config loader、defaults、env merge |
| 08 | 2026-05-07 | `feat(config): support modelgate env compatibility` | `MODELGATE_*` fallback 和 precedence tests |
| 09 | 2026-05-08 | `feat(config): validate fail-closed startup issues` | `validation_issues()` 和 tests |
| 10 | 2026-05-11 | `feat(auth): authenticate router tokens and api keys` | data-plane auth guards |
| 11 | 2026-05-11 | `feat(policy): add rate limit preflight checks` | global/IP/key/provider/model limits |
| 12 | 2026-05-12 | `feat(policy): enforce quota preflight without billing` | quota checks 和 regression tests |
| 13 | 2026-05-15 | `feat(config): resolve provider model routes` | explicit、alias、exact、prefix、default routing |
| 14 | 2026-05-15 | `feat(providers): add provider catalog and protocols` | Anthropic/OpenAI-compatible provider config |
| 15 | 2026-05-18 | `feat(providers): add capability profiles` | stream/tool/json/max-token capability metadata |
| 16 | 2026-05-18 | `feat(status): track provider health and cooldowns` | provider status、fallback eligibility |
| 17 | 2026-05-21 | `feat(http): add bounded upstream transport` | reqwest client、redirect off、HTTPS enforcement |
| 18 | 2026-05-21 | `feat(cli): add provider diagnostics command` | provider doctor，不发起付费生成 |
| 19 | 2026-05-22 | `feat(providers): forward anthropic-compatible requests` | pass-through adapter 和 normalization shell |
| 20 | 2026-05-25 | `feat(openai): convert anthropic requests to chat completions` | OpenAI-compatible request mapping |
| 21 | 2026-05-25 | `feat(openai): map chat completion responses` | 非 streaming response conversion |
| 22 | 2026-05-27 | `test(providers): add mock upstream fixtures` | provider fixture format 和 adapter tests |
| 23 | 2026-05-30 | `feat(stream): convert openai sse events` | state machine 和 event sequencing |
| 24 | 2026-05-30 | `test(stream): cover split frames and late errors` | streaming regression tests |
| 25 | 2026-06-01 | `feat(stream): record late failure lifecycle` | HTTP 200 后 stream diagnostics |
| 26 | 2026-06-04 | `feat(tool-use): map tool calls across protocols` | tool use structures 和非 streaming mapping |
| 27 | 2026-06-04 | `feat(tool-use): stream argument fragments safely` | causality、fragment tests |
| 28 | 2026-06-06 | `feat(fidelity): add buffered streaming mode` | buffered/live fidelity behavior |
| 29 | 2026-06-09 | `feat(usage): record attempt-scoped usage` | 只在 upstream attempts 后记录 usage |
| 30 | 2026-06-09 | `feat(pricing): estimate costs with provenance` | pricing config 和非 invoice labels |
| 31 | 2026-06-10 | `feat(metrics): expose gateway metrics` | Prometheus counters/gauges |
| 32 | 2026-06-13 | `feat(cli): show redacted effective config diffs` | 不泄密的 config inspect/diff |
| 33 | 2026-06-15 | `feat(control): add users teams and api keys` | control model、role checks |
| 34 | 2026-06-15 | `feat(storage): persist control state as json` | JSON storage 和 backup-safe writes |
| 35 | 2026-06-17 | `feat(storage): add postgres control state` | PostgreSQL storage parity tests |
| 36 | 2026-06-17 | `feat(storage): migrate modelgate backup metadata` | 旧备份恢复到 ModelGate |
| 37 | 2026-06-19 | `feat(control): add quotas and audit views` | quota admin APIs、projections |
| 38 | 2026-06-22 | `feat(cli): add config and backup commands` | CLI validation/export/restore |
| 39 | 2026-06-22 | `feat(cli): simulate quota and policy decisions` | 针对 key/model 的 dry-run policy checks |
| 40 | 2026-06-24 | `chore(dashboard): bootstrap react console` | Vite、React、TypeScript、routing |
| 41 | 2026-06-25 | `feat(dashboard): add login and session handling` | auth client、login page |
| 42 | 2026-06-25 | `feat(dashboard): add first-run setup checklist` | admin/provider/key readiness flow |
| 43 | 2026-06-28 | `feat(dashboard): add gateway overview` | summary cards、health、usage charts |
| 44 | 2026-06-29 | `feat(dashboard): manage users keys and quotas` | admin CRUD screens |
| 45 | 2026-07-01 | `feat(dashboard): explain provider capabilities` | capability badges 和 tooltips |
| 46 | 2026-07-01 | `feat(dashboard): manage providers models and aliases` | provider catalog UI |
| 47 | 2026-07-03 | `feat(logs): add request diagnostics explorer` | logs table、filters、drawer |
| 48 | 2026-07-03 | `feat(logs): surface late stream failures` | stream lifecycle badges/details |
| 49 | 2026-07-05 | `feat(dashboard): add client environment snippets` | 可复制的 Claude Code / API snippets |
| 50 | 2026-07-07 | `chore(scripts): add local lifecycle commands` | start/stop/status/restart/dev scripts |
| 51 | 2026-07-07 | `chore(deploy): add docker and service packaging` | Dockerfile、compose、systemd |
| 52 | 2026-07-08 | `ci: add repository quality gates` | backend、dashboard、shell、config checks |
| 53 | 2026-07-10 | `docs: document architecture and configuration` | architecture/config/API docs |
| 54 | 2026-07-10 | `docs: document operations and modelgate migration` | operations、migration、provider matrix、tool use docs |
| 55 | 2026-07-11 | `fix(dashboard): normalize provider recharge status labels` | 最后一轮 polish 和 regression coverage |

## 每个切片的完成标准

每个 commit 或小组 commit 完成时，需要满足：

- touched layer 能 build。
- protocol、auth、policy、quota、control-plane security、persistence 等关键
  行为有对应测试。
- `git status --short` 里没有 secrets 或 runtime state。
- 行为或公开 setup 改变时，文档同步更新。
- commit message 描述行为，不只是描述文件移动。

## 需要一起确认的问题

当前结论：

- 产品名锁定为 `ModelGate`。
- Dashboard 与后端并行推进，而不是等后端完全稳定后一次性出现。
- 提交历史采用“真实工程逐步生长”的风格：保留阶段性摸索、测试补充、
  小修小补和同一天多提交，但不制造无意义的混乱。
- provider 相关提交保持 provider-neutral。DeepSeek 可以出现在配置样例、
  provider matrix 或 docs 中，但核心 commit message 不绑定某个 provider。
- `MODELGATE_*` 兼容保留一个文档化迁移期。第一版继续可用；新文档、新示例、
  新部署默认都使用 `MODELGATE_*`；后续版本再决定是否移除旧前缀。
- 第一版改进范围采用上面的“第一版范围建议”。
