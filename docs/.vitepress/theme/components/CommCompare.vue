<script setup lang="ts">
import { withBase } from 'vitepress'

interface Model {
  id: 'topic' | 'service' | 'action'
  en: string
  zh: string
  tag: string
  color: string
  soft: string
  desc: string
  points: string[]
  link: string
  cta: string
}

const models: Model[] = [
  {
    id: 'topic',
    en: 'Topic',
    zh: '话题',
    tag: '异步 · 单向 · 多对多',
    color: '#0ea5e9',
    soft: 'rgba(14, 165, 233, 0.12)',
    desc: '连续数据流的默认选择：传感器数据、里程计、状态与事件广播。',
    points: ['发布者与订阅者互相匿名', '同一话题可有多个发布者与订阅者', '没有返回值，也没有“完成”概念'],
    link: '/concepts/basics/topics',
    cta: '深入话题'
  },
  {
    id: 'service',
    en: 'Service',
    zh: '服务',
    tag: '同步 · 请求/响应 · 快速完成',
    color: '#8b5cf6',
    soft: 'rgba(139, 92, 246, 0.12)',
    desc: '需要明确结果的短操作：查询配置、触发一次计算、开关设备。',
    points: ['客户端等待服务端返回响应', '同一服务名只应有一个服务端', '服务端回调应尽快返回，不做长任务'],
    link: '/concepts/basics/services',
    cta: '深入服务'
  },
  {
    id: 'action',
    en: 'Action',
    zh: '动作',
    tag: '长耗时 · 反馈 · 可取消',
    color: '#10b981',
    soft: 'rgba(16, 185, 129, 0.12)',
    desc: '耗时数秒到数分钟的任务：导航到目标点、机械臂运动、任务编排。',
    points: ['Goal / Feedback / Result 三段式接口', '执行中可持续反馈进度', '客户端可取消或抢占目标'],
    link: '/concepts/basics/actions',
    cta: '深入动作'
  }
]
</script>

<template>
  <div class="cc-list">
    <article
      v-for="model in models"
      :key="model.id"
      class="cc-card"
      :class="`is-${model.id}`"
      :style="{ '--cc-color': model.color, '--cc-soft': model.soft }"
    >
      <div class="cc-left">
        <div class="cc-head">
          <span class="cc-badge">{{ model.en }}</span>
          <h3>{{ model.zh }}</h3>
          <span class="cc-tag">{{ model.tag }}</span>
        </div>

        <div class="cc-diagram" aria-hidden="true">
          <svg viewBox="0 0 300 96" role="img" :aria-label="`${model.zh}通信示意`">
            <defs>
              <marker
                :id="`cc-arrow-${model.id}`"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" class="cc-arrow-head" />
              </marker>
            </defs>

            <!-- Topic -->
            <template v-if="model.id === 'topic'">
              <rect class="cc-box" x="4" y="12" width="62" height="26" rx="9" />
              <text class="cc-text" x="35" y="29" text-anchor="middle">发布者</text>
              <rect class="cc-box" x="4" y="58" width="62" height="26" rx="9" />
              <text class="cc-text" x="35" y="75" text-anchor="middle">发布者</text>
              <rect class="cc-pill" x="108" y="35" width="84" height="26" rx="13" />
              <text class="cc-text cc-text-strong" x="150" y="52" text-anchor="middle">话题 /scan</text>
              <rect class="cc-box" x="234" y="12" width="62" height="26" rx="9" />
              <text class="cc-text" x="265" y="29" text-anchor="middle">订阅者</text>
              <rect class="cc-box" x="234" y="58" width="62" height="26" rx="9" />
              <text class="cc-text" x="265" y="75" text-anchor="middle">订阅者</text>
              <path class="cc-wire cc-wire-anim" d="M 66 25 C 84 25, 90 43, 108 46" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim" d="M 66 71 C 84 71, 90 53, 108 50" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim" d="M 192 46 C 210 43, 216 25, 234 25" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim" d="M 192 50 C 210 53, 216 71, 234 71" :marker-end="`url(#cc-arrow-${model.id})`" />
              <text class="cc-caption" x="150" y="91" text-anchor="middle">发布一条消息，所有订阅者都会收到</text>
            </template>

            <!-- Service -->
            <template v-else-if="model.id === 'service'">
              <rect class="cc-box" x="6" y="30" width="72" height="36" rx="10" />
              <text class="cc-text cc-text-strong" x="42" y="52" text-anchor="middle">客户端</text>
              <rect class="cc-box" x="222" y="30" width="72" height="36" rx="10" />
              <text class="cc-text cc-text-strong" x="258" y="52" text-anchor="middle">服务端</text>
              <path class="cc-wire cc-wire-anim" d="M 80 42 C 122 22, 178 22, 220 40" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim cc-wire-delay" d="M 220 54 C 178 74, 122 74, 80 56" :marker-end="`url(#cc-arrow-${model.id})`" />
              <text class="cc-caption" x="150" y="19" text-anchor="middle">request（请求）</text>
              <text class="cc-caption" x="150" y="90" text-anchor="middle">response（响应）</text>
            </template>

            <!-- Action -->
            <template v-else>
              <rect class="cc-box" x="6" y="24" width="72" height="48" rx="10" />
              <text class="cc-text cc-text-strong" x="42" y="52" text-anchor="middle">客户端</text>
              <rect class="cc-box" x="222" y="24" width="72" height="48" rx="10" />
              <text class="cc-text cc-text-strong" x="258" y="52" text-anchor="middle">服务端</text>
              <path class="cc-wire cc-wire-anim" d="M 80 35 L 220 35" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim cc-wire-delay cc-wire-dash" d="M 220 48 L 80 48" :marker-end="`url(#cc-arrow-${model.id})`" />
              <path class="cc-wire cc-wire-anim cc-wire-delay2" d="M 220 61 L 80 61" :marker-end="`url(#cc-arrow-${model.id})`" />
              <text class="cc-caption" x="150" y="29" text-anchor="middle">goal</text>
            </template>
          </svg>
          <div v-if="model.id === 'action'" class="cc-legend">
            <span><i class="lg solid" /> goal →</span>
            <span><i class="lg dashed" /> feedback ←</span>
            <span><i class="lg solid" /> result ←</span>
            <span class="lg-cancel">cancel ✕</span>
          </div>
        </div>
      </div>

      <div class="cc-right">
        <p class="cc-desc">{{ model.desc }}</p>
        <ul class="cc-points">
          <li v-for="point in model.points" :key="point">{{ point }}</li>
        </ul>
        <a class="cc-link" :href="withBase(model.link)">{{ model.cta }} →</a>
      </div>
    </article>
  </div>
</template>

<style scoped>
.cc-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 22px 0 26px;
}

.cc-card {
  display: grid;
  grid-template-columns: minmax(230px, 290px) minmax(0, 1fr);
  gap: 18px;
  align-items: center;
  padding: 16px 18px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--cc-color);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}

.cc-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 32px -26px var(--cc-color);
}

.cc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.cc-badge {
  display: inline-flex;
  align-items: center;
  height: 21px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--cc-soft);
  color: var(--cc-color);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.cc-head h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 18px;
  font-weight: 750;
  color: var(--vp-c-text-1);
}

.cc-tag {
  width: 100%;
  font-size: 11.5px;
  font-weight: 550;
  color: var(--vp-c-text-3);
}

.cc-diagram {
  margin-top: 10px;
  padding: 8px 6px 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.cc-diagram svg {
  display: block;
  width: 100%;
  height: auto;
}

.cc-box {
  fill: var(--vp-c-bg-soft);
  stroke: var(--vp-c-divider);
  stroke-width: 1;
}

.cc-pill {
  fill: var(--cc-soft);
  stroke: var(--cc-color);
  stroke-width: 1.2;
}

.cc-text {
  fill: var(--vp-c-text-2);
  font-size: 11px;
  font-weight: 550;
}

.cc-text-strong {
  fill: var(--vp-c-text-1);
  font-weight: 650;
}

.cc-caption {
  fill: var(--vp-c-text-3);
  font-size: 9px;
}

.cc-wire {
  fill: none;
  stroke: var(--cc-color);
  stroke-width: 1.5;
  stroke-linecap: round;
}

.cc-wire-anim {
  stroke-dasharray: 5 4;
  animation: cc-dash 1.4s linear infinite;
}

.cc-wire-dash {
  stroke-dasharray: 2 3;
}

.cc-wire-delay {
  animation-delay: 0.45s;
}

.cc-wire-delay2 {
  animation-delay: 0.85s;
}

@keyframes cc-dash {
  to {
    stroke-dashoffset: -18;
  }
}

.cc-arrow-head {
  fill: var(--cc-color);
}

.cc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 10px;
  padding: 2px 4px 4px;
  font-size: 10px;
  color: var(--vp-c-text-3);
}

.cc-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cc-legend .lg {
  display: inline-block;
  width: 14px;
  height: 0;
  border-top: 1.5px solid var(--cc-color);
}

.cc-legend .lg.dashed {
  border-top-style: dashed;
}

.cc-legend .lg-cancel {
  margin-left: auto;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--cc-soft);
  color: var(--cc-color);
  font-weight: 600;
}

.cc-desc {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--vp-c-text-1);
  font-weight: 550;
}

.cc-points {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cc-points li {
  position: relative;
  padding-left: 14px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.cc-points li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cc-color);
}

.cc-link {
  display: inline-flex;
  margin-top: 12px;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--cc-color);
  text-decoration: none;
}

.cc-link:hover {
  text-decoration: underline;
}

@media (max-width: 720px) {
  .cc-card {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 14px;
  }

  .cc-badge {
    height: 22px;
    font-size: 11px;
  }

  .cc-tag {
    font-size: 11.5px;
  }

  .cc-text {
    font-size: 11.5px;
  }

  .cc-caption {
    font-size: 10px;
  }

  .cc-legend {
    font-size: 10.5px;
  }

  .cc-desc {
    font-size: 13.5px;
  }

  .cc-points li {
    font-size: 12.5px;
  }

  .cc-link {
    font-size: 12.5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cc-wire-anim {
    animation: none;
  }
}
</style>
