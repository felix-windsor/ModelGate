const icons = {
  pulse: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2.2-6 4.1 12 2.3-6H21"/></svg>',
  route: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h3a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3M6 8v10h10"/></svg>',
  logs: '<svg viewBox="0 0 24 24"><path d="M5 5h14M5 12h14M5 19h9"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3.2 2.4-5 5.5-5s5 1.8 5.5 5M16 5.5a3 3 0 0 1 0 5.8M17 14c2.1.4 3.2 2 3.5 4"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8m-2 2 2 2m-5 1 2 2"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a8 8 0 0 0-1.8-1L14.4 3h-4.8l-.4 3.1a8 8 0 0 0-1.8 1L5 6.1 3 9.5 5.1 11a7 7 0 0 0 0 2L3 14.5 5 18l2.4-1a8 8 0 0 0 1.8 1l.4 3h4.8l.4-3a8 8 0 0 0 1.8-1l2.4 1 2-3.5-2.1-1.5a7 7 0 0 0 .1-1Z"/></svg>',
  cube: '<svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.7 7.5 4.2 7.5-4.2M12 12v9"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5.1-3.1 8.6-8 10-4.9-1.4-8-4.9-8-10V6l8-3Z"/><path d="m9 12 2 2 4-5"/></svg>',
};

const variants = {
  A: { name: 'Signal Deck', render: renderA },
  B: { name: 'Route Canvas', render: renderB },
  C: { name: 'Gateway Studio', render: renderC },
};

const navIcon = (name) => `<span class="icon">${icons[name]}</span>`;
function sparkline(color, points = '0,40 32,32 62,36 94,16 126,22 158,8 190,18 224,5') {
  const id = color.replace('#', '');
  return `<svg class="sparkline" viewBox="0 0 224 48" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="M${points} L224 48 L0 48Z" fill="url(#fade-${id})"/><polyline points="${points}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}

function renderA() {
  return `<section class="variant variant-a">
    <aside class="a-rail">
      <div class="a-mark">M<span>·</span>G</div>
      <nav aria-label="主导航"><button class="active">${navIcon('pulse')}</button><button>${navIcon('route')}</button><button>${navIcon('logs')}</button><button>${navIcon('key')}</button><button>${navIcon('gear')}</button></nav>
      <div class="a-avatar">FX</div>
    </aside>
    <div class="a-shell">
      <header class="a-header"><div><span class="eyebrow">MODELGATE / CONTROL PLANE</span><h1>系统态势</h1></div><div class="a-header-actions"><span class="live-pill"><i></i> Gateway live</span><button class="icon-button">⌘ K</button></div></header>
      <div class="demo-notice"><span>DEMO DATA</span>只读原型 · 费用均为 estimate，不代表账单</div>
      <div class="a-overview-grid">
        <article class="a-hero-card"><div class="card-top"><span>过去 24 小时请求</span><button>24H⌄</button></div><div class="hero-number">18,429 <em>+12.4%</em></div><div class="hero-chart"><svg viewBox="0 0 760 220" preserveAspectRatio="none"><defs><linearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#91f7c5" stop-opacity=".3"/><stop offset="1" stop-color="#91f7c5" stop-opacity="0"/></linearGradient></defs><g class="grid-lines"><path d="M0 35H760M0 95H760M0 155H760M0 215H760"/></g><path class="hero-area" d="M0 175 C35 164 55 179 88 147 S140 125 166 141 S220 168 250 116 S304 52 338 88 S398 152 430 112 S486 72 520 90 S580 120 612 67 S675 80 706 44 S738 29 760 18 V220H0Z"/><path class="hero-line" d="M0 175 C35 164 55 179 88 147 S140 125 166 141 S220 168 250 116 S304 52 338 88 S398 152 430 112 S486 72 520 90 S580 120 612 67 S675 80 706 44 S738 29 760 18"/></svg><div class="chart-labels"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>NOW</span></div></div></article>
        <article class="a-metric"><span>成功率</span><strong>99.82<small>%</small></strong><div class="micro-state good">稳定 · +0.06%</div>${sparkline('#91f7c5')}</article>
        <article class="a-metric"><span>P95 延迟</span><strong>1.84<small>s</small></strong><div class="micro-state">样本 18.4k</div>${sparkline('#8ab4ff','0,18 32,23 62,12 94,27 126,16 158,31 190,20 224,25')}</article>
        <article class="a-metric"><span>今日成本估算</span><strong>$42.68</strong><div class="micro-state warn">月度预算 37%</div>${sparkline('#f5c572','0,42 32,38 62,34 94,31 126,23 158,20 190,11 224,8')}</article>
      </div>
      <div class="a-lower-grid">
        <article class="a-panel"><div class="panel-heading"><div><span class="eyebrow">UPSTREAM MATRIX</span><h2>供应商健康</h2></div><button class="text-button">管理路由 →</button></div>
          ${providerRow('violet','A','Anthropic','claude-sonnet-4','Healthy','99.9%','1.6s')}
          ${providerRow('blue','O','OpenAI','gpt-5.2','Healthy','99.7%','2.1s')}
          ${providerRow('amber','G','GLM Gateway','glm-5.2','Cooldown','94.1%','4.8s',true)}
        </article>
        <article class="a-panel"><div class="panel-heading"><div><span class="eyebrow">LIVE FEED</span><h2>最近活动</h2></div><button class="more">•••</button></div>
          ${activity('success','请求路由成功','fast-chat → openai:gpt-5.2','刚刚')}${activity('warn','进入冷却窗口','GLM Gateway · HTTP 429','3m')}${activity('info','配置已热重载','6 个供应商 · 无校验错误','18m')}
        </article>
      </div>
    </div>
  </section>`;
}

function providerRow(tone, initial, name, model, status, success, latency, alert = false) {
  return `<div class="provider-row ${alert ? 'attention' : ''}"><span class="provider-logo ${tone}">${initial}</span><div><strong>${name}</strong><small>${model}</small></div><span class="status ${status.toLowerCase()}">${status}</span><div class="provider-stat"><strong>${success}</strong><small>成功率</small></div><div class="provider-stat"><strong>${latency}</strong><small>P95</small></div></div>`;
}
function activity(tone, title, detail, time) { return `<div class="activity"><i class="${tone}-dot"></i><div><strong>${title}</strong><p>${detail}</p></div><time>${time}</time></div>`; }

function renderB() {
  return `<section class="variant variant-b">
    <aside class="b-sidebar"><div class="b-brand"><span class="b-logo">MG</span><div><strong>ModelGate</strong><small>Gateway Console</small></div></div><div class="b-workspace"><span>工作空间</span><button>Acme Infra <b>⌄</b></button></div>
      <nav><p>观察</p><button class="active">${navIcon('pulse')}运行态势 <kbd>1</kbd></button><button>${navIcon('logs')}请求与延迟 <kbd>2</kbd></button><p>编排</p><button>${navIcon('route')}路由工作台 <span class="nav-alert">1</span></button><button>${navIcon('cube')}供应商与模型</button><p>治理</p><button>${navIcon('users')}团队与成员</button><button>${navIcon('key')}密钥与配额</button><button>${navIcon('shield')}审计与安全</button></nav>
      <div class="b-system"><span class="signal-bars"><i></i><i></i><i></i></span><div><strong>System ready</strong><small>6 / 6 checks passed</small></div></div>
    </aside>
    <div class="b-main"><header class="b-header"><div><p class="breadcrumb">观察 / <b>运行态势</b></p><h1>上午好，Felix</h1><p>所有数据面保护措施运行正常，1 个上游需要关注。</p></div><div class="b-actions"><button class="search">⌕ <span>搜索或运行命令</span><kbd>⌘ K</kbd></button><button class="avatar-button">FX</button></div></header>
      <div class="b-demo"><b>演示数据</b><span>更新于 12 秒前</span><button>最近 24 小时⌄</button></div>
      <div class="b-kpis"><article><div><span>成功请求</span><strong>18,396</strong></div><em class="up">↗ 12.4%</em>${sparkline('#167f58')}</article><article><div><span>Token 吞吐</span><strong>48.2M</strong></div><em>1,842 TPM</em>${sparkline('#3357a4')}</article><article><div><span>成本估算</span><strong>$42.68</strong></div><em>预算余量 63%</em><div class="budget-bar"><i></i></div></article><article><div><span>故障转移</span><strong>23</strong></div><em class="warn-text">1 个正在冷却</em><div class="tiny-route"><i></i><i></i><i></i><i></i></div></article></div>
      <div class="b-workbench"><article class="route-canvas"><div class="b-panel-title"><div><span class="overline">ROUTE CANVAS</span><h2>路由实时图</h2></div><div class="legend"><span><i class="lg-green"></i>健康</span><span><i class="lg-amber"></i>冷却</span></div></div>
        <div class="topology"><svg class="connectors" viewBox="0 0 780 360" preserveAspectRatio="none"><path d="M120 180 C210 180 190 72 294 72M120 180 C210 180 190 180 294 180M120 180 C210 180 190 288 294 288M444 72 C530 72 500 124 590 124M444 180 C530 180 500 180 590 180M444 288 C530 288 500 236 590 236"/><path class="route-hot" d="M444 72 C530 72 500 124 590 124"/></svg>
          ${topoNode('entry','','/v1/messages','18.4k requests')}${topoNode('alias n1','ALIAS','fast-chat','47% 流量')}${topoNode('alias n2','EXACT','claude-sonnet-4','31% 流量')}${topoNode('alias n3','DEFAULT','general','22% 流量')}${topoNode('provider p1','●','OpenAI','gpt-5.2 · 99.7%')}${topoNode('provider p2','●','Anthropic','sonnet-4 · 99.9%')}${topoNode('provider p3 alert','●','GLM Gateway','glm-5.2 · cooldown')}
        </div><div class="canvas-footer"><span>确定性路由 · 不使用随机负载均衡</span><button>打开路由工作台 →</button></div></article>
        <aside class="b-attention"><div class="b-panel-title"><div><span class="overline">ATTENTION</span><h2>需要处理</h2></div><span class="count">3</span></div>
          <article class="attention-card critical"><div class="attention-head"><span>上游冷却</span><time>3 分钟前</time></div><h3>GLM Gateway</h3><p>连续 3 次 HTTP 429。当前有可用替代供应商，流量已软跳过。</p><div><button>查看请求</button><button class="plain">测试连接</button></div></article>
          <article class="attention-card"><div class="attention-head"><span>配额接近阈值</span><time>24 分钟前</time></div><h3>Research Team</h3><p>月度成本估算已使用 82%，7 天后重置。</p><div class="quota-track"><i></i></div></article>
          <article class="attention-card quiet"><div class="attention-head"><span>配置告警</span><time>1 小时前</time></div><p>1 个模型前缀可能与精确匹配产生歧义。</p></article>
        </aside>
      </div>
    </div>
  </section>`;
}
function topoNode(cls, label, title, detail) { return `<div class="topo-node ${cls}"><small>${label}</small><strong>${title}</strong><em>${detail}</em></div>`; }

function renderC() {
  return `<section class="variant variant-c">
    <header class="c-titlebar"><div class="traffic-lights"><i></i><i></i><i></i></div><div class="c-title">modelgate — gateway-studio</div><div class="c-env"><i></i> localhost:17878</div></header>
    <div class="c-body"><aside class="c-activitybar"><button class="active">${navIcon('route')}</button><button>${navIcon('pulse')}</button><button>${navIcon('logs')}</button><button>${navIcon('users')}</button><span></span><button>${navIcon('gear')}</button><button class="c-user">FX</button></aside>
      <aside class="c-explorer"><div class="explorer-title">EXPLORER <button>•••</button></div><div class="tree"><p>⌄ GATEWAY</p><button class="tree-row">⌄ <span class="folder">◇</span> providers <b>3</b></button><button class="tree-row indent"><i class="health green"></i> anthropic <em>A</em></button><button class="tree-row indent"><i class="health green"></i> openai <em>O</em></button><button class="tree-row indent warn"><i class="health amber"></i> glm-gateway <em>G</em></button><button class="tree-row">⌄ <span class="folder">⇄</span> routes <b>4</b></button><button class="tree-row indent active"><span class="yaml">Y</span> fast-chat.route</button><button class="tree-row indent"><span class="yaml">Y</span> coding.route</button><button class="tree-row indent"><span class="yaml">Y</span> general.route</button><button class="tree-row">› <span class="folder">♙</span> identities <b>18</b></button><button class="tree-row">› <span class="folder">⌁</span> quotas <b>7</b></button></div><div class="outline"><p>OUTLINE</p><button>◇ Routing resolution</button><button>◇ Fallback policy</button><button>◇ Cost boundaries</button></div></aside>
      <section class="c-workspace"><div class="c-tabs"><button class="active"><span class="yaml">Y</span> fast-chat.route <i>×</i></button><button><span class="dotfile">●</span> live-observability <i>×</i></button><span></span><button class="split">◫</button></div>
        <div class="c-editor-grid"><div class="route-editor"><div class="editor-breadcrumb">routes › <b>fast-chat.route</b> › Routing resolution</div><div class="route-heading"><div><span class="code-comment">// deterministic resolution preview</span><h1>fast-chat</h1></div><span class="saved"><i></i> synced</span></div>
          <div class="pipeline">${pipe('01','REQUESTED MODEL','fast-chat','alias','done')}<div class="pipe-arrow">↓</div>${pipe('02','RESOLVES TO','openai:gpt-5.2','exact target','active')}<div class="pipe-arrow">↓</div>${pipe('03','UPSTREAM ATTEMPT','OpenAI / primary-01','healthy','')}</div>
          <div class="fallback-code"><div class="line-no">1<br>2<br>3<br>4<br>5<br>6<br>7</div><pre><span class="purple">fallback</span>:<br>  <span class="blue">on</span>: [<span class="green">transport</span>, <span class="green">429</span>, <span class="green">5xx</span>]<br>  <span class="blue">never_on</span>: [<span class="orange">4xx</span>]<br>  <span class="blue">candidates</span>:<br>    - anthropic:claude-sonnet-4<br>    - glm-gateway:glm-5.2<br>  <span class="blue">cooldown</span>: <span class="green">soft_skip</span></pre></div>
          <div class="semantic-note"><span>ⓘ</span><p><strong>Attempt-scoped accounting</strong><br>只有真正发往上游的 attempt 才会消耗配额；认证与预检拒绝不会计费。</p></div></div>
          <aside class="c-inspector"><div class="inspector-head"><span>LIVE INSPECTOR</span><button>↻</button></div><section><label>Resolved target</label><strong>openai:gpt-5.2</strong><p><i class="green-dot"></i> available · 38 ms check</p></section><section><label>Protocol adapter</label><div class="adapter"><span>Anthropic</span><b>→</b><span>OpenAI</span></div><p>Tool use enabled · streaming</p></section><section><label>Credential pool</label><div class="pool"><span><i></i> primary-01</span><em>active</em></div><div class="pool"><span><i></i> reserve-02</span><em>standby</em></div></section><section><label>Estimated today</label><div class="estimate"><strong>$18.42</strong><span>7.2M tokens</span></div><p>upstream-returned 91% · local estimate 9%</p></section></aside>
        </div>
        <div class="c-console"><div class="console-tabs"><button>PROBLEMS <b>1</b></button><button class="active">REQUEST LOG</button><button>LATENCY</button><button>AUDIT</button><span></span><button>⌃</button><button>×</button></div>${consoleLine('10:42:18.442','200','fast-chat','→ openai:gpt-5.2','1.42s','2,481 tok')}${consoleLine('10:42:17.906','429','general','glm-5.2 → fallback openai:gpt-5.2','3.08s','1,024 tok')}</div>
        <footer class="c-statusbar"><span>⑂ main*</span><span>⟳ 0</span><span>△ 1</span><span></span><span>Admin session</span><span>UTF-8</span><span>ModelGate 0.1</span></footer>
      </section>
    </div>
  </section>`;
}
function pipe(n, label, value, state, cls) { return `<div class="pipe-step ${cls}"><span>${n}</span><div><small>${label}</small><strong>${value}</strong></div><em>${state}</em></div>`; }
function consoleLine(time, code, alias, route, latency, tokens) { return `<div class="console-line"><time>${time}</time><span class="log-${code === '200' ? 'ok' : 'warn'}">${code}</span><b>${alias}</b><span>${route}</span><em>${latency}</em><i>${tokens}</i></div>`; }

function currentVariant() { const key = new URLSearchParams(location.search).get('variant')?.toUpperCase(); return variants[key] ? key : 'A'; }
function showVariant(key, updateUrl = true) {
  const variant = variants[key] ?? variants.A;
  document.querySelector('#app').innerHTML = variant.render();
  document.querySelector('#variant-label').textContent = `${key} — ${variant.name}`;
  document.body.dataset.variant = key;
  document.title = `ModelGate — ${variant.name}`;
  if (updateUrl) { const url = new URL(location.href); url.searchParams.set('variant', key); history.replaceState({}, '', url); }
}
function cycle(delta) { const keys = Object.keys(variants); const index = keys.indexOf(currentVariant()); showVariant(keys[(index + delta + keys.length) % keys.length]); }
document.querySelector('#variant-prev').addEventListener('click', () => cycle(-1));
document.querySelector('#variant-next').addEventListener('click', () => cycle(1));
window.addEventListener('keydown', (event) => { if (!['ArrowLeft','ArrowRight'].includes(event.key) || event.target.matches('input, textarea, [contenteditable="true"]')) return; cycle(event.key === 'ArrowRight' ? 1 : -1); });
window.addEventListener('popstate', () => showVariant(currentVariant(), false));
showVariant(currentVariant(), false);
