# ModelPort 快速启动指南

## ✅ 当前状态
- ✅ Rust 已安装 (v1.96.0)
- ✅ Node.js 已安装 (v24.15.0)  
- ✅ .env 文件已准备
- ✅ 后端配置已验证
- ✅ Dashboard 依赖已安装
- ⏳ 后端 Release 二进制文件编译中...

---

## 🚀 启动项目（两个终端窗口）

### 终端 1: 启动 ModelPort 后端

```bash
cd /Users/felix/cowork\ playground/ModelPort
source $HOME/.cargo/env

# 方式1: 使用脚本启动（推荐）
scripts/start.sh
# 这将在后台启动服务，日志在 .modelport/model-port.log

# 方式2: 直接运行（看到日志）
cargo run --release

# 方式3: 验证服务是否运行
curl http://127.0.0.1:17878/livez
# 应返回: {"status":"ok"}
```

**预期输出**:
```
ModelPort v0.1.0 starting...
Loading configuration from environment
Loaded 1 provider(s): deepseek
Listening on 127.0.0.1:17878
```

**验证 Models 列表**:
```bash
curl -H "x-api-key: dev-router-token-12345" \
  http://127.0.0.1:17878/v1/models | jq .
```

---

### 终端 2: 启动 React Dashboard

```bash
cd /Users/felix/cowork\ playground/ModelPort/dashboard
npm run dev
```

**预期输出**:
```
  VITE v8.0.12  ready in 1234 ms

  ➜  Local:   http://127.0.0.1:5173/
  ➜  press h to show help
```

---

## 🌐 访问 Dashboard

1. **打开浏览器**: http://127.0.0.1:5173
2. **登录**:
   - 用户名: `admin`
   - 密码: `dev-admin-password-12345-change-this`
3. **预期看到**:
   - Dashboard 首页（统计数据）
   - 导航菜单：Users、Models、Settings、Logs 等

---

## 📊 可视化项目架构

```
                        客户端 (Claude Code)
                               │
                               ↓
        ┌─────────────────────────────────────────┐
        │     ModelPort 网关                       │
        │  (Rust + Axum)                          │
        │  Bind: 127.0.0.1:17878                  │
        ├─────────────────────────────────────────┤
        │                                          │
        │  1️⃣  认证层 (auth.rs)                    │
        │     └─ 验证 API Key 和用户角色          │
        │                                          │
        │  2️⃣  路由层 (routes.rs)                  │
        │     └─ /v1/messages 端点处理             │
        │     └─ /v1/models 列表                   │
        │                                          │
        │  3️⃣  Provider 适配 (providers/)         │
        │     ├─ OpenAI → Anthropic 转换          │
        │     └─ Tool Use SSE 处理                │
        │                                          │
        │  4️⃣  配额/限制 (policy.rs)              │
        │     └─ Rate limiting、成本跟踪          │
        │                                          │
        │  5️⃣  持久化 (storage.rs)                │
        │     └─ JSON / PostgreSQL                │
        │                                          │
        └─────────────────────────────────────────┘
                          │  │  │
         ┌────────────────┼──┼──┼────────────────┐
         ↓                ↓  ↓  ↓                ↓
    DeepSeek          OpenAI  Claude  其他 Providers
  (Anthropic API)   (Chat Completions)
                               
         ↑                                        ↑
    Dashboard (React)                   API Clients
    http://127.0.0.1:5173              (Claude Code等)
    用户管理、API密钥、日志监控              数据平面请求
```

---

## 🔍 快速理解核心流程

### 流程 1: 用户发送请求

```
客户端 (Claude Code)
  ↓
  curl -H "Authorization: Bearer $TOKEN" \
       http://127.0.0.1:17878/v1/messages \
       -d '{"model": "deepseek-v4-flash", "messages": [...], "max_tokens": 100}'
  ↓
ModelPort 网关 (routes.rs 处理)
  1. 验证 token 有效性 (auth.rs)
  2. 检查速率限制 (policy.rs)  
  3. 查询默认 Provider (config.rs)
  4. 选择 DeepSeek Provider
  5. 转换协议 (providers/deepseek.rs)
  6. 添加 DeepSeek 的认证 token
  7. 流式转发响应 (SSE)
  8. 记录请求日志
  ↓
上游 Provider (DeepSeek API)
  ↓
响应流式返回给客户端
```

### 流程 2: 管理员在 Dashboard 管理用户

```
Dashboard (React)
  ↓
  [Admin 页面] → 点击 "Add User" 按钮
  ↓
  POST /admin/users (dashboard/src/lib/api-client.ts)
  ↓
ModelPort 后端 (routes.rs 中的 admin 路由)
  1. 验证管理员权限
  2. 验证 CSRF token
  3. 保存用户到存储 (storage.rs)
     - JSON 模式: 写入 .modelport/control-plane.json
     - PostgreSQL 模式: INSERT INTO users
  ↓
存储被更新
  ↓
Dashboard 重新获取用户列表
  ↓
UI 更新显示新用户
```

---

## 📁 关键文件导航

| 文件 | 用途 | 阅读优先级 |
|------|------|---------|
| `src/main.rs` | 程序入口 | ⭐⭐⭐ |
| `src/lib.rs` | 模块导出 | ⭐⭐⭐ |
| `src/server.rs` | 服务器启动 | ⭐⭐⭐ |
| `src/routes.rs` | HTTP 路由处理 | ⭐⭐⭐ |
| `src/auth.rs` | 认证验证 | ⭐⭐⭐ |
| `src/config.rs` | 配置加载 | ⭐⭐ |
| `src/control.rs` | 用户/团队/配额数据 | ⭐⭐ |
| `src/providers/` | Provider 适配器 | ⭐⭐ |
| `src/tool_use.rs` | Tool Use 处理 | ⭐⭐ |
| `src/storage.rs` | 持久化 | ⭐ |
| `dashboard/src/App.tsx` | React 根组件 | ⭐⭐⭐ |
| `dashboard/src/lib/api-client.ts` | API 请求 | ⭐⭐ |
| `dashboard/src/stores/auth.store.ts` | 认证状态 | ⭐⭐ |

---

## 🧪 常用开发命令

```bash
# 后端检查 (不编译完整project)
scripts/check.sh

# 前端检查
cd dashboard && npm run check

# 完整检查 (所有)
scripts/check-all.sh

# 后端单元测试
cargo test --locked

# 前端单元测试
cd dashboard && npm run test

# 前端 E2E 测试 (需要 Playwright)
cd dashboard && npm run e2e

# 验证配置无错误
scripts/config-validate.sh

# 查看服务状态
scripts/status.sh

# 停止服务
scripts/stop.sh

# 重启服务
scripts/restart.sh

# 查看日志
tail -f .modelport/model-port.log
```

---

## 🔑 环境变量说明

从 `.env` 文件:

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `MODELPORT_BIND` | 服务器监听地址 | `127.0.0.1:17878` |
| `MODELPORT_AUTH_TOKEN` | API 路由 token | 必需 |
| `MODELPORT_ADMIN_USERNAME` | Dashboard 管理员用户名 | 必需 |
| `MODELPORT_ADMIN_PASSWORD` | Dashboard 管理员密码 | 必需 |
| `MODELPORT_DEFAULT_PROVIDER` | 默认 Provider | `deepseek` |
| `ANTHROPIC_BASE_URL` | Claude Code 指向的 URL | `http://127.0.0.1:17878` |
| `ANTHROPIC_AUTH_TOKEN` | Claude Code 使用的 token | (同 MODELPORT_AUTH_TOKEN) |
| `DEEPSEEK_ANTHROPIC_AUTH_TOKEN` | DeepSeek API Key | 需要真实 key |

---

## ⚠️ 常见问题

### Q: 启动时报错 "Provider configuration is invalid"
A: 检查 `DEEPSEEK_ANTHROPIC_AUTH_TOKEN` 是否设置为真实的 API key（即使不能调用，也需要有有效格式）

### Q: 无法访问 http://127.0.0.1:5173
A: 检查是否在 dashboard 目录运行了 `npm run dev`，并查看是否有错误

### Q: Dashboard 登录失败
A: 验证 `.env` 中的用户名和密码是否正确

### Q: 后端编译太慢
A: 第一次编译会很慢（3-5 分钟）。使用 debug 模式更快：`cargo build` (而非 --release)

### Q: "Cannot connect to backend" 错误
A: 确保后端在运行：`curl http://127.0.0.1:17878/livez`

---

## 📚 下一步学习

完成上述步骤后，建议按顺序：

1. **理解核心架构**
   - 读 `docs/ARCHITECTURE.md`
   - 阅读 `src/routes.rs` 中的 `/v1/messages` 处理器

2. **探索 Provider 适配**
   - 查看 `src/providers/` 目录
   - 理解如何适配不同的 LLM API

3. **实验 Tool Use**
   - 运行 `scripts/tool-use-acceptance.sh`
   - 研究 `src/tool_use.rs` 的 SSE 处理

4. **深入持久化**
   - 对比 JSON 和 PostgreSQL 存储模式
   - 实验 Dashboard 中的配置更改如何保存

5. **优化方向**
   - 识别性能瓶颈
   - 提议新功能或改进

---

## 📞 获取帮助

```bash
# 查看 CLI 帮助
cargo run -- --help

# 查看接受测试帮助
scripts/acceptance.sh --help

# 查看 Doctor 诊断
scripts/doctor.sh
```

祝您学习愉快！🚀
