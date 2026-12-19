<script setup lang="ts">
interface Stage {
  no: string
  title: string
  en: string
  tone: string
  items: string[]
  note: string
}

const stages: Stage[] = [
  {
    no: '01',
    title: '中间件队列',
    en: 'RMW / DDS',
    tone: '#0ea5e9',
    items: ['订阅消息队列', '服务请求队列', '动作事件队列', '定时器 / 等待条件'],
    note: '消息停留在中间件，由 QoS 决定保留与丢弃。'
  },
  {
    no: '02',
    title: '等待集 WaitSet',
    en: 'Readiness',
    tone: '#6366f1',
    items: ['每个队列一个就绪标志', '定时器到期通知', '只报告“有没有”，不报告“有多少”'],
    note: 'Executor 通过 wait set 得知哪些实体可以处理。'
  },
  {
    no: '03',
    title: 'Executor',
    en: '调度器',
    tone: '#8b5cf6',
    items: ['SingleThreadedExecutor', 'MultiThreadedExecutor', 'StaticSingleThreadedExecutor'],
    note: '从等待集取出就绪实体，按回调组约束分发回调。'
  },
  {
    no: '04',
    title: '回调组',
    en: 'Callback Group',
    tone: '#d946ef',
    items: ['MutuallyExclusive：组内串行', 'Reentrant：组内可并行', '不同回调组之间可并行'],
    note: '未指定时进入 default 组，也是互斥组。'
  },
  {
    no: '05',
    title: '用户回调',
    en: 'Callback',
    tone: '#10b981',
    items: ['subscription callback', 'timer callback', 'service / action callback', '执行完才释放线程'],
    note: '回调耗时越长，其它回调等待越久。'
  }
]
</script>

<template>
  <div class="ep-wrap">
    <div class="ep-flow">
      <template v-for="(stage, index) in stages" :key="stage.no">
        <div class="ep-stage" :style="{ '--ep-color': stage.tone }">
          <div class="ep-stage-head">
            <span class="ep-no">{{ stage.no }}</span>
            <div>
              <strong>{{ stage.title }}</strong>
              <em>{{ stage.en }}</em>
            </div>
          </div>
          <ul class="ep-items">
            <li v-for="item in stage.items" :key="item">{{ item }}</li>
          </ul>
          <p class="ep-note">{{ stage.note }}</p>
        </div>
        <div v-if="index < stages.length - 1" class="ep-arrow" aria-hidden="true">→</div>
      </template>
    </div>

    <div class="ep-tips">
      <div class="ep-tip">
        <span class="ep-tip-badge">并行</span>
        <p>
          <code>MultiThreadedExecutor</code> 的并行度<strong>不由消息数量决定，而由回调组决定</strong>：
          同一互斥组内的两个回调永远不会同时运行；不同组或可重入组内的回调才会并行。
        </p>
      </div>
      <div class="ep-tip">
        <span class="ep-tip-badge">阻塞</span>
        <p>
          默认回调组是互斥的：如果订阅回调里阻塞等待某个服务响应，而该服务的客户端回调又在同一互斥组中，
          服务响应就永远无法被处理——这是最常见的回调死锁来源之一。
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ep-wrap {
  margin: 22px 0 26px;
}

.ep-flow {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 10px;
}

.ep-stage {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 12px;
  border: 1px solid var(--vp-c-divider);
  border-top: 3px solid var(--ep-color);
  border-radius: 13px;
  background: var(--vp-c-bg-soft);
}

.ep-stage-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.ep-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 8px;
  background: color-mix(in srgb, var(--ep-color) 14%, transparent);
  color: var(--ep-color);
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  font-weight: 700;
}

.ep-stage-head strong {
  display: block;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--vp-c-text-1);
}

.ep-stage-head em {
  display: block;
  margin-top: 1px;
  font-style: normal;
  font-size: 10px;
  color: var(--vp-c-text-3);
}

.ep-items {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1;
}

.ep-items li {
  position: relative;
  padding-left: 11px;
  font-size: 11px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.ep-items li::before {
  content: '';
  position: absolute;
  left: 1px;
  top: 0.62em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--ep-color);
}

.ep-note {
  margin: 10px 0 0;
  padding-top: 8px;
  border-top: 1px dashed var(--vp-c-divider);
  font-size: 10.5px;
  line-height: 1.55;
  color: var(--vp-c-text-3);
}

.ep-arrow {
  display: none;
}

.ep-tips {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.ep-tip {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.ep-tip-badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 10.5px;
  font-weight: 650;
}

.ep-tip p {
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.ep-tip p strong {
  color: var(--vp-c-text-1);
}

.ep-tip code {
  font-size: 11px;
}

@media (max-width: 760px) {
  .ep-stage {
    padding: 13px;
  }

  .ep-no {
    width: 26px;
    height: 26px;
    font-size: 10.5px;
  }

  .ep-stage-head strong {
    font-size: 13.5px;
  }

  .ep-stage-head em {
    font-size: 10.5px;
  }

  .ep-items li {
    font-size: 12px;
    line-height: 1.62;
  }

  .ep-note {
    font-size: 11.5px;
  }

  .ep-tips {
    grid-template-columns: 1fr;
  }

  .ep-tip-badge {
    font-size: 10.5px;
  }

  .ep-tip p {
    font-size: 12px;
  }

  .ep-tip code {
    font-size: 11px;
  }
}
</style>
