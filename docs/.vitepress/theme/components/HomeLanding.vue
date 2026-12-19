<script setup lang="ts">
import { withBase } from 'vitepress'

interface ModuleCard {
  no: string
  title: string
  en: string
  desc: string
  bullets: string[]
  link: string
  cta: string
  color: string
  soft: string
}

const modules: ModuleCard[] = [
  {
    no: '01',
    title: '架构设计',
    en: 'Architecture',
    desc: '先看全景：ROS 2 由哪些层、哪些平面组成，概念之间如何协作。',
    bullets: [
      '六层软件栈与通信面 / 执行面 / 工程面',
      'rclcpp → rcl → rmw → DDS 调用链',
      'Executor、组合部署、安全与实时性边界'
    ],
    link: '/architecture/',
    cta: '进入架构设计',
    color: '#0ea5e9',
    soft: 'rgba(14, 165, 233, 0.12)'
  },
  {
    no: '02',
    title: '核心概念',
    en: 'Core Concepts',
    desc: '25 个概念按“一句话 → 机制 → C++/CLI 示例 → 易错点”组织，拒绝零散翻译。',
    bullets: [
      '基础通信：节点、接口、话题、服务、动作、参数',
      '运行机制：发现、QoS、执行器、生命周期、Launch、组合',
      '工具与工程：CLI、rosbag2、tf2、RViz、构建、Pluginlib、RMW、安全、实时'
    ],
    link: '/concepts/',
    cta: '浏览核心概念',
    color: '#8b5cf6',
    soft: 'rgba(139, 92, 246, 0.12)'
  },
  {
    no: '03',
    title: '知识拓扑索引',
    en: 'Knowledge Topology',
    desc: '把概念连成一张图：前置依赖、学习路线、官方文档映射与术语速查都在这里。',
    bullets: [
      '交互式概念拓扑：筛选、搜索、拖拽、缩放、点击跳转',
      '学习路线 + 官方文档全景索引 + 中英术语表',
      'C++ 开发速查卡：包、CMake、节点、QoS、launch 与命令模板'
    ],
    link: '/topology/',
    cta: '打开知识拓扑',
    color: '#10b981',
    soft: 'rgba(16, 185, 129, 0.12)'
  }
]

const stack = [
  { name: '应用层', tech: 'Node · Component · Lifecycle', color: '#0ea5e9' },
  { name: '客户端库层', tech: 'rclcpp（C++17）', color: '#6366f1' },
  { name: '公共核心层', tech: 'rcl + rosidl', color: '#8b5cf6' },
  { name: '中间件抽象层', tech: 'rmw 接口', color: '#d946ef' },
  { name: '中间件实现层', tech: 'Fast DDS（默认）· Cyclone DDS', color: '#f59e0b' },
  { name: '操作系统与网络', tech: 'Linux · UDP · 共享内存', color: '#10b981' }
]

const models = [
  {
    no: '01',
    title: 'ROS 2 = 通信中间件 + 执行框架 + 工程体系',
    desc: 'DDS/RTPS 负责去中心化发现与传输；Executor/回调组决定回调如何被调度；colcon/ament/launch 把一堆包变成可部署的系统。三者缺一不可。',
    links: [
      { label: '架构总览', to: '/architecture/' },
      { label: '分层软件栈', to: '/architecture/software-stack' }
    ]
  },
  {
    no: '02',
    title: '一切通信都发生在“计算图”上',
    desc: '节点是点，话题/服务/动作/参数是边。发布者与订阅者互相匿名；能否连上既看名称与类型，也看 QoS 是否兼容。排障时先画出计算图。',
    links: [
      { label: '通信架构', to: '/architecture/communication' },
      { label: 'QoS 兼容性', to: '/concepts/runtime/qos' }
    ]
  },
  {
    no: '03',
    title: '编程模型与部署形态解耦',
    desc: '同一个 rclcpp 节点，可以独立进程运行，也可以编译成 Component 装进容器进程：调试与隔离用多进程，追求低开销与进程内零拷贝时用组合。',
    links: [
      { label: '执行模型', to: '/architecture/execution' },
      { label: '组合与组件', to: '/concepts/runtime/composition' }
    ]
  }
]

const steps = [
  {
    step: 'STEP 01',
    title: '跑起来，看懂计算图',
    desc: '用 ros2 CLI 观察节点与话题，建立“节点 + 名称 + 消息”的直觉。',
    links: [
      { label: 'ros2 CLI 工具链', to: '/concepts/tools/cli' },
      { label: '节点 Node', to: '/concepts/basics/nodes' },
      { label: '话题 Topic', to: '/concepts/basics/topics' }
    ]
  },
  {
    step: 'STEP 02',
    title: '吃透三种通信模型',
    desc: '用统一接口定义串起话题、服务、动作，并理解参数服务的本质。',
    links: [
      { label: '接口与消息', to: '/concepts/basics/interfaces' },
      { label: '服务 Service', to: '/concepts/basics/services' },
      { label: '动作 Action', to: '/concepts/basics/actions' },
      { label: '参数 Parameter', to: '/concepts/basics/parameters' }
    ]
  },
  {
    step: 'STEP 03',
    title: '掌握运行机制',
    desc: '从发现与 QoS 到 Executor 调度，再到 Launch 编排与组合部署。',
    links: [
      { label: '发现与 Domain ID', to: '/concepts/runtime/discovery-domain' },
      { label: 'QoS', to: '/concepts/runtime/qos' },
      { label: '执行器与回调组', to: '/concepts/runtime/executors' },
      { label: 'Launch', to: '/concepts/runtime/launch' },
      { label: '组合与组件', to: '/concepts/runtime/composition' }
    ]
  },
  {
    step: 'STEP 04',
    title: '工程化与中间件',
    desc: '理解一个 C++ 包如何被构建、安装、覆盖和替换底层中间件。',
    links: [
      { label: '功能包与工作空间', to: '/concepts/engineering/packages-workspace' },
      { label: '构建系统', to: '/concepts/engineering/build-system' },
      { label: '客户端库分层', to: '/concepts/engineering/client-libraries' },
      { label: 'RMW 与 DDS', to: '/concepts/engineering/rmw-dds' }
    ]
  },
  {
    step: 'STEP 05',
    title: '调试、观测与进阶',
    desc: '会用 rosbag2、tf2、日志与 RQt 定位问题，再按需深入安全与实时性。',
    links: [
      { label: 'rosbag2', to: '/concepts/tools/rosbag' },
      { label: 'tf2', to: '/concepts/tools/tf2' },
      { label: 'SROS2 安全', to: '/concepts/engineering/security' },
      { label: '实时性', to: '/concepts/engineering/realtime' }
    ]
  }
]

const facts = [
  { k: '发行版', v: 'Jazzy Jalisco（第 10 个 ROS 2 发行版）' },
  { k: '发布时间', v: '2024-05-23' },
  { k: 'EOL', v: '2029-05（LTS）' },
  { k: 'Tier 1 平台', v: 'Ubuntu 24.04 Noble / Windows 10' },
  { k: 'C++ 要求', v: 'C++17；rclcpp + ament_cmake + colcon' },
  { k: '默认 RMW', v: 'Fast DDS（rmw_fastrtps_cpp）' }
]
</script>

<template>
  <div class="landing">
    <!-- Hero -->
    <section class="hero">
      <div class="hero-glow hero-glow-a" />
      <div class="hero-glow hero-glow-b" />
      <div class="container hero-inner">
        <div class="hero-copy">
          <div class="eyebrow">
            <span class="eyebrow-dot" />
            ROS 2 Jazzy Jalisco · 官方文档精读 · C++ 开发者向
          </div>
          <h1>
            把散落在官方文档里的 <span class="nowrap">ROS 2</span>，<br class="hero-break" />
            <span class="grad">重新组织成一张可学习的地图</span>
          </h1>
          <p class="hero-lead">
            不从逐段翻译开始，而从<strong>架构与心智模型</strong>开始：先看清分层、通信与执行三条主线，
            再把每个概念挂到图上。全站示例只用 <strong>C++17 / rclcpp</strong> 与 <strong>ros2 CLI</strong>，
            帮入门者少走弯路，帮有经验的开发者快速补齐体系。
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" :href="withBase('/architecture/')">
              从架构开始
              <span aria-hidden="true">→</span>
            </a>
            <a class="btn btn-ghost" :href="withBase('/topology/')">
              查看知识拓扑图
            </a>
          </div>
          <div class="hero-stats">
            <div class="stat">
              <strong>3</strong>
              <span>大内容板块</span>
            </div>
            <div class="stat">
              <strong>6</strong>
              <span>篇架构设计</span>
            </div>
            <div class="stat">
              <strong>25</strong>
              <span>个核心概念</span>
            </div>
            <div class="stat">
              <strong>36</strong>
              <span>篇系统文档</span>
            </div>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="stack-card">
            <div class="stack-card-head">
              <span class="stack-dots"><i /><i /><i /></span>
              <span>ROS 2 分层心智模型</span>
              <span class="stack-tag">Jazzy</span>
            </div>
            <div class="mini-stack">
              <div
                v-for="(layer, index) in stack"
                :key="layer.name"
                class="mini-layer"
                :style="{ '--layer-color': layer.color, '--delay': `${index * 60}ms` }"
              >
                <span class="mini-layer-index">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="mini-layer-body">
                  <strong>{{ layer.name }}</strong>
                  <em>{{ layer.tech }}</em>
                </span>
                <span class="mini-layer-bar" />
              </div>
            </div>
            <div class="stack-card-foot">
              <span><i class="dot dot-blue" /> 通信面</span>
              <span><i class="dot dot-violet" /> 执行面</span>
              <span><i class="dot dot-green" /> 工程面</span>
            </div>
          </div>
          <div class="float-badge float-badge-a">
            <span class="fb-k">QoS</span>
            <span class="fb-v">Reliable · Volatile</span>
          </div>
          <div class="float-badge float-badge-b">
            <span class="fb-k">Domain ID</span>
            <span class="fb-v">0 – 101</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Modules -->
    <section class="section container">
      <div class="section-head">
        <span class="kicker">三大板块</span>
        <h2>按“先建模型、再学概念、最后连成网”的顺序组织</h2>
        <p>每个板块各司其职，又通过概念页、图谱与官方链接互相打通。</p>
      </div>

      <div class="module-grid">
        <a
          v-for="mod in modules"
          :key="mod.no"
          class="module-card"
          :href="withBase(mod.link)"
          :style="{ '--mod-color': mod.color, '--mod-soft': mod.soft }"
        >
          <div class="module-top">
            <span class="module-no">{{ mod.no }}</span>
            <span class="module-en">{{ mod.en }}</span>
          </div>
          <h3>{{ mod.title }}</h3>
          <p class="module-desc">{{ mod.desc }}</p>
          <ul class="module-list">
            <li v-for="b in mod.bullets" :key="b">{{ b }}</li>
          </ul>
          <span class="module-cta">{{ mod.cta }} <span aria-hidden="true">→</span></span>
        </a>
      </div>
    </section>

    <!-- Mental models -->
    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <span class="kicker">先建立心智模型</span>
          <h2>开始啃概念之前，先记住这三件事</h2>
          <p>它们解释了大量“为什么这样设计”和“为什么我的节点连不上”的问题。</p>
        </div>

        <div class="model-grid">
          <article v-for="m in models" :key="m.no" class="model-card">
            <span class="model-no">{{ m.no }}</span>
            <h3>{{ m.title }}</h3>
            <p>{{ m.desc }}</p>
            <div class="model-links">
              <a v-for="l in m.links" :key="l.to" :href="withBase(l.to)">{{ l.label }} →</a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Learning path -->
    <section class="section container">
      <div class="section-head">
        <span class="kicker">推荐学习路径</span>
        <h2>从跑通一个节点，到能诊断一套系统</h2>
        <p>更完整的分支路线（应用开发 / 系统集成 / 算法与调试）见「学习路线」页。</p>
      </div>

      <ol class="path">
        <li v-for="s in steps" :key="s.step" class="path-step">
          <div class="path-marker">
            <span>{{ s.step }}</span>
          </div>
          <div class="path-body">
            <h3>{{ s.title }}</h3>
            <p>{{ s.desc }}</p>
            <div class="path-links">
              <a v-for="l in s.links" :key="l.to" :href="withBase(l.to)">{{ l.label }} →</a>
            </div>
          </div>
        </li>
      </ol>
    </section>

    <!-- Facts & CTA -->
    <section class="section container">
      <div class="fact-panel">
        <div class="fact-copy">
          <span class="kicker">Jazzy 速览</span>
          <h2>事实以官方 Jazzy 文档为准</h2>
          <p>
            本站内容依据 <code>ros2/ros2_documentation</code> 的 <code>jazzy</code> 分支精读整理，
            中文解读与图示为原创组织；每个概念页底部都给出对应的官方原文链接，方便核对与继续深入。
          </p>
          <div class="fact-actions">
            <a class="btn btn-primary" :href="withBase('/topology/roadmap')">查看学习路线</a>
            <a class="btn btn-ghost" :href="withBase('/topology/official-index')">
              官方文档全景索引
            </a>
          </div>
        </div>
        <dl class="fact-list">
          <div v-for="f in facts" :key="f.k" class="fact-item">
            <dt>{{ f.k }}</dt>
            <dd>{{ f.v }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <footer class="landing-foot container">
      <span>ROS 2 Jazzy 中文学习手册 · 原创中文整理，非官方翻译</span>
      <a href="https://docs.ros.org/en/jazzy/index.html" target="_blank" rel="noopener noreferrer">
        ROS 2 Jazzy 官方文档 ↗
      </a>
    </footer>
  </div>
</template>

<style scoped>
.landing {
  --landing-max: 1180px;
  padding-bottom: 24px;
  overflow: hidden;
}

.container {
  width: 100%;
  max-width: var(--landing-max);
  margin: 0 auto;
  padding: 0 24px;
}

/* ---------- Hero ---------- */
.hero {
  position: relative;
  padding: 72px 0 64px;
  border-bottom: 1px solid var(--vp-c-divider);
  background:
    linear-gradient(180deg, rgba(11, 132, 243, 0.07), transparent 62%),
    var(--vp-c-bg);
}

:global(.dark) .hero {
  background:
    linear-gradient(180deg, rgba(11, 132, 243, 0.14), transparent 62%),
    var(--vp-c-bg);
}

.hero-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.45;
  pointer-events: none;
}

.hero-glow-a {
  width: 380px;
  height: 380px;
  top: -120px;
  left: -80px;
  background: rgba(14, 165, 233, 0.35);
}

.hero-glow-b {
  width: 420px;
  height: 420px;
  right: -120px;
  bottom: -180px;
  background: rgba(139, 92, 246, 0.3);
}

.hero-inner {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 48px;
  align-items: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.01em;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.18);
}

.hero h1 {
  margin: 20px 0 0;
  font-size: clamp(30px, 3.7vw, 42px);
  line-height: 1.22;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--vp-c-text-1);
}

.hero h1 .nowrap {
  white-space: nowrap;
}

.hero-break {
  display: none;
}

@media (min-width: 1025px) {
  .hero-break {
    display: inline;
  }

  .hero h1 .grad {
    white-space: nowrap;
  }
}

.hero h1 .grad {
  display: inline;
  background: linear-gradient(100deg, #0b84f3 10%, #6366f1 55%, #8b5cf6 90%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-lead {
  margin: 20px 0 0;
  max-width: 600px;
  font-size: 15.5px;
  line-height: 1.8;
  color: var(--vp-c-text-2);
}

.hero-lead strong {
  color: var(--vp-c-text-1);
  font-weight: 650;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 44px;
  padding: 0 20px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 650;
  text-decoration: none !important;
  transition:
    transform 0.2s,
    box-shadow 0.2s,
    background 0.2s,
    border-color 0.2s;
}

.btn:hover {
  transform: translateY(-1px);
}

.btn-primary {
  background: linear-gradient(135deg, #0b84f3, #4f46e5);
  color: #fff !important;
  box-shadow: 0 12px 26px -14px rgba(11, 132, 243, 0.8);
}

.btn-primary:hover {
  box-shadow: 0 16px 32px -14px rgba(79, 70, 229, 0.75);
}

.btn-ghost {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1) !important;
}

.btn-ghost:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1) !important;
}

.hero-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  margin-top: 34px;
  padding-top: 22px;
  border-top: 1px dashed var(--vp-c-divider);
}

.stat {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.stat strong {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}

.stat span {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

/* Hero visual */
.hero-visual {
  position: relative;
  padding: 12px 0;
}

.stack-card {
  position: relative;
  z-index: 1;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: var(--vp-c-bg-soft);
  padding: 14px;
  box-shadow:
    0 24px 60px -34px rgba(15, 23, 42, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.stack-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 4px 12px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--vp-c-text-3);
}

.stack-dots {
  display: inline-flex;
  gap: 4px;
  margin-right: 2px;
}

.stack-dots i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--vp-c-divider);
}

.stack-tag {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 10.5px;
  font-weight: 650;
}

.mini-stack {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.mini-layer {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--layer-color);
  border-radius: 11px;
  background: var(--vp-c-bg);
  overflow: hidden;
  animation: layer-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--delay);
}

@keyframes layer-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mini-layer-index {
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--layer-color);
}

.mini-layer-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.mini-layer-body strong {
  font-size: 12.5px;
  font-weight: 650;
  color: var(--vp-c-text-1);
}

.mini-layer-body em {
  font-style: normal;
  font-size: 10.5px;
  color: var(--vp-c-text-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mini-layer-bar {
  margin-left: auto;
  width: 26px;
  height: 3px;
  border-radius: 999px;
  background: var(--layer-color);
  opacity: 0.55;
}

.stack-card-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 12px 4px 2px;
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.stack-card-foot span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.dot-blue {
  background: #0ea5e9;
}
.dot-violet {
  background: #8b5cf6;
}
.dot-green {
  background: #10b981;
}

.float-badge {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 8px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
  box-shadow: 0 16px 32px -22px rgba(15, 23, 42, 0.45);
  animation: float 5.5s ease-in-out infinite;
}

.float-badge-a {
  top: -6px;
  right: -8px;
}

.float-badge-b {
  bottom: -10px;
  left: -12px;
  animation-delay: 1.4s;
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

.fb-k {
  font-size: 10px;
  font-weight: 650;
  color: var(--vp-c-brand-1);
}

.fb-v {
  font-size: 11px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

/* ---------- Sections ---------- */
.section {
  padding-top: 68px;
}

.section-alt {
  margin-top: 68px;
  padding: 60px 0;
  background: var(--vp-c-bg-soft);
  border-top: 1px solid var(--vp-c-divider);
  border-bottom: 1px solid var(--vp-c-divider);
}

.section-head {
  max-width: 720px;
  margin-bottom: 30px;
}

.kicker {
  display: inline-block;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--vp-c-brand-1);
}

.section-head h2 {
  margin: 8px 0 0;
  padding: 0;
  border: 0;
  font-size: clamp(23px, 2.6vw, 30px);
  line-height: 1.3;
  font-weight: 750;
  letter-spacing: -0.01em;
  color: var(--vp-c-text-1);
}

.section-head p {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

/* Modules */
.module-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.module-card {
  display: flex;
  flex-direction: column;
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
  background: var(--vp-c-bg-soft);
  text-decoration: none !important;
  transition:
    transform 0.22s,
    border-color 0.22s,
    box-shadow 0.22s;
}

.module-card:hover {
  transform: translateY(-3px);
  border-color: var(--mod-color);
  box-shadow: 0 20px 40px -30px var(--mod-color);
}

.module-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.module-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background: var(--mod-soft);
  color: var(--mod-color);
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  font-weight: 700;
}

.module-en {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-3);
}

.module-card h3 {
  margin: 16px 0 0;
  padding: 0;
  border: 0;
  font-size: 20px;
  font-weight: 750;
  color: var(--vp-c-text-1);
}

.module-desc {
  margin: 8px 0 0;
  flex: 1;
  font-size: 13px;
  line-height: 1.7;
  color: var(--vp-c-text-2);
}

.module-list {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.module-list li {
  position: relative;
  padding-left: 15px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.module-list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--mod-color);
}

.module-cta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 18px;
  font-size: 13px;
  font-weight: 650;
  color: var(--mod-color);
}

/* Mental models */
.model-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.model-card {
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
  background: var(--vp-c-bg);
}

.model-no {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
}

.model-card h3 {
  margin: 10px 0 0;
  padding: 0;
  border: 0;
  font-size: 15.5px;
  line-height: 1.5;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.model-card p {
  margin: 10px 0 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

.model-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 14px;
}

.model-links a {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.model-links a:hover {
  text-decoration: underline;
}

/* Learning path */
.path {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
}

.path-step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
}

.path-step::after {
  content: '→';
  position: absolute;
  top: 26px;
  right: -12px;
  z-index: 1;
  width: 22px;
  height: 22px;
  display: none;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-3);
  font-size: 11px;
}

.path-marker span {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-family: var(--vp-font-family-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.path-body h3 {
  margin: 10px 0 0;
  padding: 0;
  border: 0;
  font-size: 14.5px;
  line-height: 1.45;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.path-body p {
  margin: 7px 0 0;
  font-size: 12px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.path-links {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 12px;
}

.path-links a {
  font-size: 11.5px;
  line-height: 1.5;
  font-weight: 550;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.path-links a:hover {
  text-decoration: underline;
}

/* Facts */
.fact-panel {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 32px;
  padding: 30px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 22px;
  background:
    radial-gradient(circle at 100% 0%, rgba(11, 132, 243, 0.1), transparent 55%),
    var(--vp-c-bg-soft);
}

.fact-copy h2 {
  margin: 8px 0 0;
  padding: 0;
  border: 0;
  font-size: 24px;
  line-height: 1.3;
  font-weight: 750;
  color: var(--vp-c-text-1);
}

.fact-copy p {
  margin: 12px 0 0;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--vp-c-text-2);
}

.fact-copy code {
  font-size: 12px;
}

.fact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 20px;
}

.fact-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.fact-item {
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.fact-item dt {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--vp-c-text-3);
}

.fact-item dd {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.55;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.landing-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  padding-top: 28px;
  padding-bottom: 12px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.landing-foot a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
  font-weight: 600;
}

/* ---------- Responsive ---------- */
@media (min-width: 1120px) {
  .path-step::after {
    display: inline-flex;
  }

  .path-step:last-child::after {
    display: none;
  }
}

@media (max-width: 1024px) {
  .hero-inner {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .hero-visual {
    max-width: 560px;
  }

  .module-grid,
  .model-grid {
    grid-template-columns: 1fr;
  }

  .path {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .fact-panel {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .hero {
    padding: 44px 0 42px;
  }

  .container {
    padding: 0 16px;
  }

  .eyebrow {
    font-size: 11.5px;
  }

  .hero h1 {
    font-size: 26px;
  }

  .hero-lead {
    font-size: 14px;
    line-height: 1.75;
  }

  .hero-stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 16px;
  }

  .stat strong {
    font-size: 20px;
  }

  .hero-actions .btn {
    height: 44px;
    font-size: 13.5px;
  }

  .section {
    padding-top: 48px;
  }

  .section-alt {
    margin-top: 48px;
    padding: 44px 0;
  }

  .section-head h2 {
    font-size: 21px;
  }

  .section-head p {
    font-size: 13px;
  }

  .module-card h3 {
    font-size: 18px;
  }

  .module-desc {
    font-size: 12.5px;
  }

  .module-list li {
    font-size: 12px;
  }

  .module-cta {
    font-size: 12.5px;
  }

  .model-card h3 {
    font-size: 15px;
  }

  .model-card p {
    font-size: 12.5px;
  }

  .path {
    grid-template-columns: 1fr;
  }

  .path-body h3 {
    font-size: 14px;
  }

  .path-body p {
    font-size: 11.5px;
  }

  .path-links a {
    font-size: 11px;
  }

  .fact-copy h2 {
    font-size: 20px;
  }

  .fact-copy p {
    font-size: 13px;
  }

  .fact-list {
    grid-template-columns: 1fr;
  }

  .float-badge {
    display: none;
  }

  .fact-panel {
    padding: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mini-layer,
  .float-badge {
    animation: none;
  }
}
</style>
