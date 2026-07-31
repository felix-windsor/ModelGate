# ModelGate Dashboard 重设计规格

状态：Proposed  
目标版本：ModelGate Dashboard v1  
最后更新：2026-07-29

## 1. 背景

当前 Dashboard 已具备登录、运行概览、请求日志、Provider/模型、客户端 API
密钥、用户、配额和系统设置等完整控制面功能，但视觉呈现仍偏通用后台模板，产品
名称和部分前端内部标识仍使用 `ModelPort`。

本次改版不是简单换肤，而是把 Dashboard 重新组织为适合 ModelGate 的“模型流量
入口与路由治理控制台”。界面应让单机或小型可信网络中的运维者快速回答：

1. 现在是否能把请求安全地路由到可用模型？
2. 一次失败发生在访问控制、策略、路由、Provider 还是协议转换环节？
3. 哪些密钥、用户、团队、配额或估算费用正在接近风险？

本文是重设计实施规格。现有数据真实性、角色权限、响应式和无障碍约束继续以
[Dashboard Experience Contract](DASHBOARD_UX.md) 为准；若本文与后端真实能力
冲突，必须降级界面表达，不能伪造能力或运行结果。

## 2. 产品定位

### 2.1 一句话定位

**ModelGate 是 Anthropic-compatible 模型流量的统一入口、路由器与治理控制台。**

推荐中文副标题：`模型网关控制台`。  
推荐英文副标题：`Model Gateway Control Plane`。

### 2.2 设计原则

- **流量优先**：围绕“请求如何经过网关”组织信息，而不是围绕数据库实体堆菜单。
- **结论可追溯**：健康、费用、Token、成功率和能力都必须显示数据来源或未知状态。
- **异常可行动**：错误状态必须给出下一步入口，例如查看请求、检查凭证或修改路由。
- **高密度但不拥挤**：桌面端服务运维排障；移动端用于查看状态和完成低风险操作。
- **专业而克制**：避免大面积霓虹、无意义动效和“AI 魔法”装饰，突出网关、路径和状态。
- **控制面边界清晰**：Dashboard 修改控制参数，但不表现为浏览器在逐请求决定路由。

### 2.3 非目标

- 不把 Dashboard 改造成聊天界面或模型 Playground。
- 不改变 `/v1/messages`、`/v1/models` 或 `/admin/*` 的既有业务语义。
- 不在首页制造实时拓扑、100% 成功率或 Provider 可用性等后端未返回的结论。
- 不在纯前端改版中删除旧配置兼容、改写持久化数据或迁移后端状态目录。
- 不因品牌改名暴露 API key、Provider credential、请求正文或响应正文。

## 3. 品牌与命名

### 3.1 品牌系统

| 项目 | 规格 |
| --- | --- |
| 产品名 | `ModelGate`，大小写固定，不写成 Modelgate 或 Model Gate |
| 中文描述 | 模型网关控制台 |
| 核心隐喻 | Gate：所有客户端流量经过守卫、路由后进入 Provider |
| Logo 方向 | 两个相向的折线/门柱围成通道，中间保留向前流动的负空间 |
| 主色 | Gate Blue，建议 `oklch(0.62 0.18 250)` |
| 辅色 | Route Cyan，建议 `oklch(0.72 0.13 205)` |
| 中性色 | Graphite/Slate；深色背景避免纯黑，浅色背景避免纯白大面积刺眼 |
| 状态色 | 成功绿、警告琥珀、错误红、未知灰；状态不能只靠颜色表达 |

Logo 图标应能在 16、20、32、48 px 下辨认。闪电可以作为迁移期占位符，但正式
版本应换成“门/通道”图形，避免与电力、加速器或其他 AI 产品混淆。

### 3.2 改名边界

“前端全部改为 ModelGate”按以下三层实施，禁止盲目全局替换：

| 层级 | v1 要求 | 兼容策略 |
| --- | --- | --- |
| 用户可见品牌 | 页面标题、侧栏、登录页、空状态、下载文件名、README 全部显示 ModelGate | 不再出现用户可见的 ModelPort |
| 前端内部标识 | local/session storage、DOM event、mock flag、测试 helper 改用 `modelgate` | 首次加载读取旧 key 并迁移；一个发布周期后再移除 fallback |
| 后端公共契约 | 环境变量、CSRF header、状态目录、API 路径 | 只有后端先支持双读/双 header 后才能切换；前端不能单方面破坏契约 |

前端内部标识迁移表：

| 旧标识 | 新标识 | 行为 |
| --- | --- | --- |
| `modelport_theme` | `modelgate_theme` | 新 key 不存在时读取旧 key，写入新 key 后删除旧 key |
| `modelport_last_username` | `modelgate_last_username` | 同上，不迁移密码或 token |
| `modelport_auth_notice` | `modelgate_auth_notice` | 读取旧值后立即消费并清除 |
| `modelport_return_to` | `modelgate_return_to` | 保留现有安全路径校验后迁移 |
| `modelport_mock_session` | `modelgate_mock_session` | 仅开发模式迁移 |
| `modelport:open-command-palette` | `modelgate:open-command-palette` | 同一版本内派发新事件；可临时监听两者 |
| `VITE_MODELPORT_MOCK` | `VITE_MODELGATE_MOCK` | 新变量优先，旧变量作为开发期 fallback |
| `MODELPORT_VITE_PROXY_TARGET` | `MODELGATE_VITE_PROXY_TARGET` | 新变量优先，旧变量作为开发期 fallback |
| `modelport-diagnostic-snapshot-*` | `modelgate-diagnostic-snapshot-*` | 新下载统一使用新名称 |

以下字符串属于当前后端契约，不能仅通过前端改名：

- `MODELPORT_*` 运行环境变量；
- `X-ModelPort-CSRF`；
- `.modelport/` 状态路径；
- Rust crate、binary、service 和备份 metadata。

如目标仓库要完成全产品改名，应先按
[ModelGate 实现规格](REPRODUCTION_SPEC.zh-CN.md) 增加 `MODELGATE_*` 与
`X-ModelGate-CSRF` 双兼容，再让 Dashboard 使用新契约。设置页在兼容期可标注
“旧版兼容变量”，但必须显示后端实际生效的名称。

## 4. 信息架构

路由路径暂不改变，降低改版风险；导航名称和页面内部结构围绕操作者任务重组。

| 分组 | 导航 | 路由 | 核心问题 |
| --- | --- | --- | --- |
| 运行 | 概览 | `/dashboard` | 网关现在能否处理请求？ |
| 运行 | 请求 | `/logs` | 请求在哪里失败、路由到哪里、花费多少？ |
| 路由 | 上游与模型 | `/models` | 哪些 Provider、凭证、模型和别名组成有效路由？ |
| 访问 | 客户端密钥 | `/api-keys` | 哪些客户端可以调用网关？ |
| 治理 | 用户与团队 | `/users` | 谁拥有访问权限和密钥？ |
| 治理 | 配额策略 | `/quotas` | 谁会被哪些请求、Token 或费用上限阻断？ |
| 系统 | 设置与诊断 | `/settings` | 当前部署事实、审计和诊断状态是什么？ |

角色仍由后端和现有路由守卫决定：

- 管理员看到全部入口和管理动作；
- 普通用户只看到本人或所属范围内的概览、请求和密钥；
- Viewer 看到只读入口，不展示不可执行的主操作；
- 直接访问无权限路由时显示明确的 403 页面，不重定向到概览。

## 5. 全局框架

### 5.1 桌面布局

- 左侧栏展开宽度 240 px，收起宽度 64 px；桌面默认展开。
- 顶栏高度 56 px，包含面包屑、全局搜索/快捷跳转、主题、连接状态和账户菜单。
- 主内容最大宽度 1560 px；列表页优先使用可用宽度，表单页正文控制在 960 px 内。
- 页面标题区统一包含标题、任务型说明、数据新鲜度和最多两个主操作。
- 侧栏底部显示实例连接状态；点击后进入设置与诊断页，而不是只显示 tooltip。

推荐结构：

```text
┌──────────────┬────────────────────────────────────────────────────┐
│ ModelGate    │ 面包屑        搜索         实例状态  主题  账户   │
├──────────────┼────────────────────────────────────────────────────┤
│ 运行         │ 页面标题 / 数据来源 / 主操作                       │
│  概览        ├────────────────────────────────────────────────────┤
│  请求        │                                                    │
│ 路由         │  事实卡片 → 运行状态 → 趋势/列表 → 下一步         │
│  上游与模型  │                                                    │
│ 访问/治理    │                                                    │
│ 系统         │                                                    │
├──────────────┤                                                    │
│ ● 实例在线   │                                                    │
└──────────────┴────────────────────────────────────────────────────┘
```

### 5.2 响应式

- `≥1280 px`：完整侧栏，多列卡片和诊断表格。
- `768–1279 px`：可收起侧栏，卡片降为两列，次要操作进入 overflow menu。
- `<768 px`：侧栏变为 modal drawer；页面单列；表格切换为语义卡片。
- 390 CSS px 下不得产生页面级横向滚动；代码、模型名和 request ID 在组件内部换行
  或横向滚动。
- 移动端保留查看与排障能力；Provider 删除、配额阻断等高风险操作仍可执行，但
  确认信息必须完整呈现。

### 5.3 主题

- 支持浅色、深色、跟随系统；深色是产品展示主视觉，但不强制覆盖用户选择。
- 深色使用石墨背景和分层边框，不使用大面积纯黑。
- 图表色在两种主题下保持相同语义顺序，并满足文本/关键图形对比度要求。
- 主题切换不能导致图表、弹窗或第三方组件短暂出现错误主题。

## 6. 登录与首次进入

### 6.1 桌面登录页

保留参考截图的左右分栏形式，但左侧不再是装饰性 Provider 清单，而是产品真实链路：

```text
Client / SDK → Auth & Policy → ModelGate Router → Provider
                         ├→ Tool Use / Protocol Adapter
                         └→ Usage / Health / Logs
```

左侧规格：

- 顶部为 ModelGate Logo、`Model Gateway Control Plane` 和实例类型标签；
- 中央路径动画只表现数据流方向，不宣称 Provider 实时健康；
- 底部能力使用四项：Anthropic API、Deterministic Routing、Tool Use、Usage & Policy；
- 不固定写 OpenAI、Anthropic、Gemini 均已接入；可写成协议类别或使用配置返回的真实
  Provider 数量；
- `local gateway` 改为中文 `本地实例`，仅当部署信息能确认时显示。

右侧规格：

- 产品名改为 ModelGate，副标题为“模型网关控制台”；
- 登录卡片最大宽度 420 px；错误显示在对应表单区域并使用 `role=status/alert`；
- 会话过期提示与凭证错误分开表达；
- 登录成功返回原受保护路径；
- 密码不可写入 localStorage、日志、URL 或快照；
- 页脚写“连接当前 ModelGate 实例 · Session Cookie 鉴权”。

### 6.2 平板与移动端

- 小于 900 px 隐藏完整拓扑，保留紧凑 Logo、产品定位和安全说明；
- 表单位于首屏，不要求滚动后才能登录；
- 软键盘弹出时登录按钮保持可见或可自然滚动到达；
- 不为保留视觉图强制横屏。

### 6.3 首次接入

管理员首次登录时，概览页显示四步 checklist：

1. 配置并验证 Provider readiness；
2. 确认模型目录、默认路由或稳定别名；
3. 创建用户/团队并签发客户端 API key；
4. 发送首个请求并在请求日志中核对路由。

配置 readiness 不等于真实上游请求成功；没有做连接测试时必须明确标注。

## 7. 页面规格

### 7.1 概览 `/dashboard`

首屏信息顺序：

1. **Gateway Pulse**：实例可达、默认路由、可用 Provider、最近异常；
2. **范围指标**：请求、成功率、估算费用、进程平均延迟；
3. **风险条**：配额接近上限、Provider cooldown、凭证缺失、未配置默认路由；
4. **流量趋势**：请求/错误、Token、按 Provider/模型分布；
5. **最近请求与快捷动作**。

规则：

- 零请求时成功率显示 `—`，并引导发送首个请求；
- 费用始终写“估算费用”，不得写“账单”；
- 范围指标与进程累计指标必须分区，不能视觉上混成同一时间范围；
- 卡片点击必须进入已带筛选条件的请求或 Provider 页面；
- 首次接入完成后 checklist 默认折叠，可再次展开。

### 7.2 请求 `/logs`

把页面设计成诊断工作台：

- 顶部提供时间范围、状态、Provider、模型、客户端 key 和 request ID 筛选；
- 桌面表格固定显示时间、状态、模型、Provider、延迟、Token、估算费用、request ID；
- 行点击打开右侧详情 drawer，不离开筛选上下文；
- 详情按“已记录事实 → 重建摘要 → 协议参考”分区；
- HTTP 失败、上游失败、fallback、streaming headers 后错误应使用不同生命周期标记；
- URL 保存筛选、分页和时间绝对值，便于复制排障链接；
- 自动刷新只在页面可见且未固定结束时间时运行。

### 7.3 上游与模型 `/models`

当前六个并列 Tab 改为两级结构，减少认知负担：

- 一级视图：`路由目录`、`Provider`、`策略与能力`；
- `路由目录`：模型与渠道、别名、默认路由；
- `Provider`：Provider 列表、凭证池、连接 readiness、模型发现；
- `策略与能力`：Anthropic/OpenAI-compatible、streaming、Tool Use、模板与重启要求。

页面顶部始终显示当前默认路由和 readiness 摘要。Provider 状态拆成：

- 配置完整度；
- 凭证可用性；
- 运行健康；
- cooldown/fallback 资格；
- 是否为默认路由。

不得把“已配置凭证引用”显示为“连接成功”。删除 Provider、模型或别名前先展示
默认路由、别名和 fallback 依赖。

### 7.4 客户端密钥 `/api-keys`

- 标题统一为“客户端密钥”，页面内解释它与 Provider credential 的区别；
- 首屏提供有效、即将过期、已禁用和有配额风险的密钥摘要；
- 创建流程按“归属 → 权限/范围 → 有效期 → 配额 → 确认”组织；
- 完整 secret 只显示一次，关闭前要求用户确认已保存；
- reveal 页面提供 Anthropic SDK / Claude Code 所需 endpoint、key 和模型选择说明；
- 列表只展示 prefix/preview，并明确标注“标识符，不可用于认证”。

### 7.5 用户与团队 `/users`

- 默认视图为用户，团队作为同页一级切换；
- 列表聚合角色、状态、团队、密钥数量、最近活动（仅在后端有记录时）；
- 编辑 drawer 只提供后端真实支持的字段；
- 管理员自锁和删除最后一名有效管理员在 UI 与后端双重阻止；
- 普通用户与 Viewer 的能力说明使用实际权限文案，不使用模糊的“成员”。

### 7.6 配额策略 `/quotas`

- 请求、Token、费用三种维度分列，禁止相加为一个总进度；
- 每条规则显示作用对象、窗口、上限、已用值来源、重置时间和状态；
- `0` 表示明确阻断，保存前二次确认；空值表示未设置，不能与 0 混淆；
- 日历窗口明确标注 UTC；滚动窗口显示剩余时长；
- 后端未返回 usage 时不计算百分比。

### 7.7 设置与诊断 `/settings`

分为四区：

1. `运行事实`：bind、版本、存储、并发、body/response 限制，只读；
2. `安全与代理`：Origin、trusted proxy、session/CSRF 状态；
3. `运维动作`：配置 reload、Provider test、诊断导出，明确作用域和副作用；
4. `审计`：管理员操作记录，加载失败不能表现为空历史。

环境变量名使用等宽字体，并显示后端真实生效的名称。诊断快照下载名称使用
`modelgate-diagnostic-snapshot-{timestamp}.json`，但其内容 metadata 的改名必须与
后端兼容策略一致。

## 8. 组件与视觉规范

### 8.1 基础组件

- 页面标题：24 px/32 px，说明 14 px/22 px；同页只允许一个 `h1`。
- 正文：14 px；密集表格可用 13 px；辅助信息不低于 12 px。
- 卡片圆角 10 px，输入和按钮 8 px；边框比阴影更优先。
- 主按钮每个页面标题区最多一个；危险动作不使用主色。
- 状态 Badge 由图标/点、文本和颜色共同表达。
- 长模型名、request ID、环境变量使用等宽字体，并提供复制动作。

### 8.2 共享运行状态

所有数据页必须实现：首次加载、正常数据、后台刷新、保留旧数据的刷新失败、首次
失败、真实空状态、无权限七种状态。Skeleton 必须接近最终布局，不能先显示假零值。

### 8.3 动效

- 页面进入 160–220 ms 淡入即可；列表刷新不整页闪烁；
- 拓扑流动仅用于登录页品牌表达，周期至少 2 秒，不持续抢夺注意力；
- `prefers-reduced-motion` 下关闭所有非必要位移、脉冲和数字滚动；
- 状态变化不能只通过瞬时动画传达。

### 8.4 文案

- 中文为主，保留 Provider、Token、Tool Use、streaming、request ID 等行业术语；
- “Provider credential”统一写“Provider 凭证”；
- “client API key”统一写“客户端密钥”；
- “cost”统一写“估算费用”，除非展示的是 Provider 返回的正式账单数据；
- “healthy”根据来源写“运行健康”“配置就绪”或“实例可达”，不能笼统写“正常”。

## 9. 数据与交互边界

- Dashboard 只消费 `/admin/*`、健康端点和既有控制面能力，不在浏览器内实现路由决策；
- 不把 mock 数据作为后端实现证据；生产构建不得包含可开启 mock 的入口；
- 写操作继续携带 CSRF、Origin 和 session cookie 保护；
- 切换登录用户后清空 TanStack Query cache，避免跨用户数据显示；
- 错误提示可展示 request ID 和安全摘要，不展示凭证、header、prompt 或 Provider 原文；
- 所有复制内容在生成时经过明确模板，不从大块 DOM 或日志正文中拼接 secret。

## 10. 实施切片

### Phase 0：视觉基线

- 截取当前七个主页面的桌面、平板和 390 px 移动基线；
- 固定关键 empty/error/loading/permission fixtures；
- 记录现有路由、角色和 API contract，避免视觉改版引入行为回归。

### Phase 1：品牌和兼容迁移

- 新 Logo、favicon、HTML title、Login、Sidebar、README 改为 ModelGate；
- 增加前端 storage key 和 custom event 的一次性迁移；
- Vite mock/proxy 变量新名优先、旧名 fallback；
- 增加测试，证明旧会话提示、return-to 和主题仍能迁移。

### Phase 2：Design tokens 与 App Shell

- 重建 light/dark token、排版、间距、状态色和图表色；
- 更新 Sidebar、Header、Breadcrumb、Command Palette、PageHeader；
- 验证键盘导航、收起侧栏、移动 drawer 和主题切换。

### Phase 3：登录和概览

- 重做登录拓扑、表单和响应式；
- 按 Gateway Pulse、范围指标、风险和趋势重排概览；
- 保持现有数据来源标签和零请求语义。

### Phase 4：核心工作台

- 请求日志改为诊断工作台；
- 上游与模型改为两级任务结构；
- 客户端密钥、用户团队、配额改成统一列表 + drawer/form 模式。

### Phase 5：设置、打磨和文档

- 设置页按运行事实、安全、运维、审计重组；
- 更新 `DASHBOARD_UX.md`、Dashboard README 和对应 E2E；
- 清理用户可见的 ModelPort 文案并完成品牌扫描。

## 11. 代码影响范围

| 范围 | 主要文件 |
| --- | --- |
| 品牌/登录 | `dashboard/index.html`、`public/favicon.svg`、`src/pages/LoginPage.tsx` |
| App Shell | `src/components/layout/*`、`src/components/shared/BreadcrumbNav.tsx`、`CommandPalette.tsx` |
| 设计系统 | `src/index.css`、`src/components/ui/*`、共享状态/卡片/表格组件 |
| 信息架构 | `src/lib/constants.ts`、`src/App.tsx`、各 `*Page.tsx` |
| 前端迁移 | `src/stores/*`、`src/lib/mock-mode.ts`、`src/lib/api-client.ts` |
| 测试 | `src/**/*.test.ts(x)`、`dashboard/e2e/*.spec.ts`、E2E helper |
| 文档 | `dashboard/README.md`、`docs/DASHBOARD_UX.md`、本文 |

服务层、类型和 hooks 只有在页面组合需要时调整，不应趁视觉改版改写 API schema。

## 12. 验收标准

### 12.1 品牌

- 用户可见 UI、HTML title、favicon 文案、下载文件名中不存在 `ModelPort`；
- storage/event/mock/proxy 新标识使用 `modelgate`，旧标识迁移测试通过；
- 后端仍只支持旧契约时，登录、CSRF 写操作和设置事实不被改名破坏。

### 12.2 功能

- 七个主路由在 admin/user/viewer 三种角色下符合权限矩阵；
- 登录 return-to、登出、session 过期、query cache 清理正常；
- Provider、模型、别名、密钥、用户、团队和配额关键 CRUD 不回归；
- 请求筛选可复制，详情 drawer 保持焦点管理；
- 不产生真实上游调用，除非测试步骤明确标记并单独授权。

### 12.3 视觉与可用性

- 1440×900、1024×768、390×844 三个视口完成登录和七个主页面检查；
- 无页面级横向滚动、遮挡、不可达按钮或截断后无法读取的关键标识；
- light、dark、system 三种主题无不可读状态；
- 键盘可以完成导航、搜索、筛选、打开/关闭 dialog 和 drawer；
- 所有 icon-only 按钮有 accessible name，焦点清晰，对比度满足 WCAG AA；
- reduced-motion 下无非必要动画。

### 12.4 数据真实性

- 零请求不显示 100% 成功率；
- 未记录值显示 `—` 或“未记录”；
- 费用、Token provenance、配置就绪和运行健康的来源标签完整；
- Provider 凭证与客户端密钥术语无混用；
- empty/error/loading/stale/access-denied 状态均有专项验证。

### 12.5 工程门禁

```bash
cd dashboard
npm run check
npm run e2e
```

另需执行品牌残留扫描；结果允许出现兼容层和迁移测试中的旧字符串，但不允许出现在
用户可见文案：

```bash
rg -n -i "modelport|model-port|model_port" dashboard \
  --glob '!node_modules/**' \
  --glob '!dist/**'
```

## 13. 已确认决策

以下决定已于 2026-07-30 确认，可直接作为实施输入：

1. 正式 Logo 采用“门/通道”图形，不继续使用闪电作为正式品牌图标；
2. 产品默认主题采用跟随系统，同时保留用户手动选择浅色或深色；
3. 前端品牌与内部标识改为 ModelGate，并安排后端增加
   `MODELGATE_*`/`X-ModelGate-CSRF` 双兼容切片。

### 13.1 后端双兼容切片的含义

双兼容是一次范围受控的改名过渡，不是维护两套后端。新版名称成为首选，旧名称在
兼容窗口内继续生效：

- 对同一配置同时读取 `MODELGATE_*` 与 `MODELPORT_*`；新名称存在时优先使用
  `MODELGATE_*`，否则回退到 `MODELPORT_*`；
- Dashboard 的新写请求发送 `X-ModelGate-CSRF`；后端同时接受
  `X-ModelGate-CSRF` 和旧的 `X-ModelPort-CSRF`；
- 新文档、新 `.env` 示例和部署模板只展示 `MODELGATE_*`；迁移指南说明旧变量仍可用；
- 配置校验、启动信息和诊断输出使用 ModelGate 名称，但不得输出任何 secret 值；
- 增加配置优先级、旧变量 fallback、两个 CSRF header 和 secret redaction 的回归测试。

这个小切片不包含修改 `/v1/messages`、`/v1/models`、`/admin/*` 路径，也不改变
认证、配额、路由、Provider、用量或费用语义。`.modelport/` 状态目录、binary、crate、
service 和备份 metadata 的迁移属于更大的全产品改名范围，应单独设计数据兼容与回滚，
不与本轮界面改版绑在一起。
