import { Link } from 'react-router-dom'
import { ArrowRight, Boxes, KeyRound, ScrollText, Terminal, Users } from 'lucide-react'
import { useAuthStore } from '@/stores'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function CodeBlock({ children }: { children: string }) {
  return <pre className="max-w-full overflow-x-auto rounded-md bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100"><code>{children}</code></pre>
}

function Step({ number, title, children, to }: { number: number; title: string; children: string; to?: string }) {
  const content = <>
    <span className="font-mono text-xs font-semibold text-primary">0{number}</span>
    <p className="mt-2 font-semibold">{title}</p>
    <p className="mt-1 text-sm leading-6 text-muted-foreground">{children}</p>
  </>
  return <li className="border-t pt-4">{to ? <Link className="group block" to={to}>{content}</Link> : content}</li>
}

export function UsageGuidePage() {
  const isAdmin = useAuthStore((state) => state.currentUser?.role === 'admin')
  const origin = String(import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/+$/, '')

  return <div className="space-y-8">
    <PageHeader title="用户使用说明" description="使用同一把客户端密钥调用 Anthropic Messages 或 OpenAI Chat Completions，并在请求日志中核对真实路由证据。" />

    <section aria-labelledby="guide-quick-start">
      <h2 id="guide-quick-start" className="text-lg font-semibold">最短调用路径</h2>
      <ol className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Step number={1} title="保存客户端密钥" to="/api-keys">完整密钥只显示一次；不要把预览值当作可用凭证。</Step>
        <Step number={2} title="读取模型目录">调用 GET /v1/models，并使用响应中的真实模型 ID 或管理员提供的稳定别名。</Step>
        <Step number={3} title="选择客户端协议">Claude Code 使用 Anthropic Messages；OpenAI SDK 使用 Chat Completions。</Step>
        <Step number={4} title="核对请求日志" to="/logs">确认 Provider、模型、Token 来源、延迟、终止状态和 estimate cost。</Step>
      </ol>
    </section>

    <section className="grid gap-4 xl:grid-cols-2" aria-label="客户端配置">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Terminal className="h-4 w-4 text-primary" />Claude Code / Anthropic SDK</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <CodeBlock>{`ANTHROPIC_BASE_URL=${origin}\nANTHROPIC_AUTH_TOKEN=<客户端密钥>\nANTHROPIC_MODEL=<从 /v1/models 选择>`}</CodeBlock>
          <p className="text-xs text-muted-foreground">请求：<code>POST /v1/messages</code> · 认证：<code>x-api-key</code></p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Terminal className="h-4 w-4 text-primary" />OpenAI SDK</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <CodeBlock>{`OPENAI_BASE_URL=${origin}/v1\nOPENAI_API_KEY=<客户端密钥>\nOPENAI_MODEL=<从 /v1/models 选择>`}</CodeBlock>
          <p className="text-xs text-muted-foreground">请求：<code>POST /v1/chat/completions</code> · 认证：<code>Authorization: Bearer …</code></p>
        </CardContent>
      </Card>
    </section>

    <section className="grid gap-6 border-y py-6 lg:grid-cols-2">
      <div>
        <h2 className="text-lg font-semibold">调用后检查</h2>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
          <li>路由：请求模型、解析后模型和 Provider 是否符合策略。</li>
          <li>用量：区分 upstream-returned 与 local-estimate Token 来源。</li>
          <li>费用：Dashboard 金额是 estimate，不是 Provider 发票。</li>
          <li>错误：403 多为权限/治理拒绝；429 多为配额或限流。</li>
        </ul>
      </div>
      <div>
        <h2 className="text-lg font-semibold">密钥安全</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">不要把密钥写进前端代码、聊天、截图或 Git。不同应用使用不同密钥；自动化任务使用有期限、有用途且明确限定模型和 Provider 的服务账号密钥。</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/api-keys"><KeyRound className="h-4 w-4" />查看客户端密钥</Link></Button>
      </div>
    </section>

    {isAdmin && <section>
      <h2 className="text-lg font-semibold">管理员：首次接入顺序</h2>
      <div className="mt-4 divide-y border-y">
        {[
          ['/models', Boxes, '1. 接入组织已审核的 Provider 与模型目录'],
          ['/users', Users, '2. 创建用户并确认角色和状态'],
          ['/api-keys', KeyRound, '3. 签发最小权限客户端密钥'],
        ].map(([to, Icon, label]) => <Link key={String(to)} to={String(to)} className="flex items-center gap-3 py-4 text-sm font-medium hover:text-primary">
          <Icon className="h-4 w-4 text-primary" /><span className="flex-1">{String(label)}</span><ArrowRight className="h-4 w-4" />
        </Link>)}
      </div>
    </section>}

    <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span className="flex items-center gap-2"><ScrollText className="h-4 w-4 text-primary" />请求日志是路由、用量和计费证据的核对入口。</span>
      <Button asChild size="sm"><Link to="/logs">打开请求日志<ArrowRight className="h-4 w-4" /></Link></Button>
    </footer>
  </div>
}
