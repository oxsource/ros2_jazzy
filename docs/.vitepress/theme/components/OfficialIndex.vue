<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { officialIndex, type OfficialEntry, type Priority } from '../../data/official-index'

const query = ref('')
const priority = ref<Priority | '全部'>('全部')
const stage = ref<string>('全部')

const stages = computed(() => ['全部', ...new Set(officialIndex.map((e) => e.stage))])
const priorities: Array<Priority | '全部'> = ['全部', '必读', '选读', '查阅']

function matches(entry: OfficialEntry): boolean {
  if (priority.value !== '全部' && entry.priority !== priority.value) return false
  if (stage.value !== '全部' && entry.stage !== stage.value) return false
  const q = query.value.trim().toLowerCase()
  if (!q) return true
  return `${entry.section} ${entry.title} ${entry.focus}`.toLowerCase().includes(q)
}

const filtered = computed(() => officialIndex.filter(matches))

const groups = computed(() => {
  const map = new Map<string, OfficialEntry[]>()
  for (const entry of filtered.value) {
    if (!map.has(entry.section)) map.set(entry.section, [])
    map.get(entry.section)!.push(entry)
  }
  return [...map.entries()].map(([section, items]) => ({
    section,
    items,
    mustRead: items.filter((i) => i.priority === '必读').length
  }))
})

const priorityClass = (p: Priority) => `is-${p}`
</script>

<template>
  <div class="oi-wrap">
    <div class="oi-toolbar">
      <div class="oi-search">
        <span class="oi-search-icon" aria-hidden="true">⌕</span>
        <input
          v-model="query"
          type="search"
          placeholder="搜索官方栏目或文档，例如：QoS、Composition、launch…"
          aria-label="搜索官方文档"
        />
      </div>
      <div class="oi-chips" role="group" aria-label="按优先级筛选">
        <button
          v-for="p in priorities"
          :key="p"
          type="button"
          class="oi-chip"
          :class="{ 'is-on': priority === p }"
          @click="priority = p"
        >
          {{ p }}
        </button>
      </div>
      <select v-model="stage" class="oi-select" aria-label="按学习阶段筛选">
        <option v-for="s in stages" :key="s" :value="s">{{ s === '全部' ? '全部阶段' : s }}</option>
      </select>
    </div>

    <p class="oi-count">
      共 <strong>{{ filtered.length }}</strong> / {{ officialIndex.length }} 条官方文档映射。链接均指向
      <code>docs.ros.org/en/jazzy</code>。
    </p>

    <div v-if="groups.length === 0" class="oi-empty">没有匹配的官方文档条目。</div>

    <section v-for="group in groups" :key="group.section" class="oi-group">
      <header class="oi-group-head">
        <h3>{{ group.section }}</h3>
        <span>{{ group.items.length }} 篇</span>
        <span v-if="group.mustRead" class="oi-must">必读 {{ group.mustRead }}</span>
      </header>

      <div class="oi-list">
        <article
          v-for="entry in group.items"
          :key="entry.url + entry.title"
          class="oi-entry"
          :class="priorityClass(entry.priority)"
        >
          <div class="oi-entry-main">
            <div class="oi-entry-top">
              <a class="oi-ext" :href="entry.url" target="_blank" rel="noopener noreferrer">
                {{ entry.title }}
              </a>
              <span class="oi-badge" :class="priorityClass(entry.priority)">{{ entry.priority }}</span>
              <span class="oi-stage">{{ entry.stage }}</span>
            </div>
            <p class="oi-focus">{{ entry.focus }}</p>
          </div>
          <div class="oi-entry-side">
            <a
              v-if="entry.local"
              class="oi-local"
              :href="withBase(entry.local)"
            >
              {{ entry.localLabel ?? '本站解读' }} →
            </a>
            <span v-else class="oi-nolocal">按需查阅官方原文</span>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.oi-wrap {
  margin-top: 8px;
}

.oi-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.oi-search {
  position: relative;
  flex: 1 1 260px;
}

.oi-search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 15px;
  color: var(--vp-c-text-3);
  pointer-events: none;
}

.oi-search input {
  width: 100%;
  height: 38px;
  padding: 0 12px 0 32px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  outline: none;
}

.oi-search input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.oi-chips {
  display: flex;
  gap: 5px;
}

.oi-chip {
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
}

.oi-chip.is-on {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.oi-select {
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  outline: none;
}

.oi-count {
  margin: 12px 0 18px;
  font-size: 12.5px;
  color: var(--vp-c-text-3);
}

.oi-count strong {
  color: var(--vp-c-brand-1);
}

.oi-empty {
  padding: 32px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 14px;
  text-align: center;
  color: var(--vp-c-text-3);
  font-size: 13px;
}

.oi-group {
  margin-bottom: 24px;
}

.oi-group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.oi-group-head h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.oi-group-head > span {
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.oi-group-head .oi-must {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(11, 132, 243, 0.12);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.oi-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.oi-entry {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  transition:
    border-color 0.2s,
    transform 0.2s;
}

.oi-entry:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateX(2px);
}

.oi-entry.is-必读 {
  border-left-color: var(--vp-c-brand-1);
}

.oi-entry.is-选读 {
  border-left-color: #f59e0b;
}

.oi-entry.is-查阅 {
  border-left-color: #94a3b8;
}

.oi-entry-main {
  flex: 1;
  min-width: 0;
}

.oi-entry-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.oi-ext {
  font-size: 13.5px;
  font-weight: 650;
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.oi-ext:hover {
  color: var(--vp-c-brand-1);
}

.oi-ext span {
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.oi-badge {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 650;
}

.oi-badge.is-必读 {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.oi-badge.is-选读 {
  background: rgba(245, 158, 11, 0.14);
  color: #b45309;
}

:global(.dark) .oi-badge.is-选读 {
  color: #fbbf24;
}

.oi-badge.is-查阅 {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-3);
}

.oi-stage {
  font-size: 10.5px;
  color: var(--vp-c-text-3);
}

.oi-focus {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.oi-entry-side {
  flex-shrink: 0;
  text-align: right;
}

.oi-local {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  font-size: 11.5px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.oi-local:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.oi-nolocal {
  font-size: 10.5px;
  color: var(--vp-c-text-3);
  white-space: nowrap;
}

@media (max-width: 720px) {
  .oi-search {
    flex-basis: 100%;
  }

  .oi-search input {
    height: 40px;
    font-size: 16px;
  }

  .oi-chip {
    height: 34px;
    padding: 0 12px;
    font-size: 12px;
  }

  .oi-select {
    height: 36px;
    font-size: 16px;
  }

  .oi-entry {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 13px;
  }

  .oi-entry-side {
    text-align: left;
  }

  .oi-ext {
    font-size: 13.5px;
  }

  .oi-badge,
  .oi-stage {
    font-size: 11px;
  }

  .oi-focus {
    font-size: 12.5px;
    line-height: 1.68;
  }

  .oi-local {
    height: 36px;
    padding: 0 12px;
    font-size: 12px;
  }

  .oi-nolocal {
    font-size: 11px;
  }
}
</style>
