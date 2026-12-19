<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import {
  categories,
  concepts,
  getPrereqs,
  type CategoryId,
  type ConceptNode
} from '../../data/topology'

const query = ref('')
const selected = ref<CategoryId | 'all'>('all')

function matches(node: ConceptNode): boolean {
  if (selected.value !== 'all' && node.category !== selected.value) return false
  const q = query.value.trim().toLowerCase()
  if (!q) return true
  return `${node.label} ${node.en} ${node.summary}`.toLowerCase().includes(q)
}

const filtered = computed(() => concepts.filter(matches))

const groups = computed(() =>
  categories
    .filter((cat) => selected.value === 'all' || cat.id === selected.value)
    .map((cat) => ({
      ...cat,
      items: filtered.value.filter((node) => node.category === cat.id)
    }))
    .filter((group) => group.items.length > 0)
)
</script>

<template>
  <div class="ci-wrap">
    <div class="ci-toolbar">
      <div class="ci-search">
        <span class="ci-search-icon" aria-hidden="true">⌕</span>
        <input
          v-model="query"
          type="search"
          placeholder="筛选概念，例如：QoS、launch、构建…"
          aria-label="筛选概念"
        />
      </div>
      <div class="ci-chips" role="group" aria-label="按分类筛选">
        <button
          type="button"
          class="ci-chip"
          :class="{ 'is-on': selected === 'all' }"
          @click="selected = 'all'"
        >
          全部
        </button>
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="ci-chip"
          :class="{ 'is-on': selected === cat.id }"
          :style="{ '--cat-color': cat.color }"
          @click="selected = cat.id"
        >
          <i />{{ cat.label }}
        </button>
      </div>
    </div>

    <p class="ci-count">
      共 <strong>{{ filtered.length }}</strong> / {{ concepts.length }} 个概念。点击卡片进入概念页。
    </p>

    <div v-if="groups.length === 0" class="ci-empty">
      没有匹配的概念，换个关键词试试。
    </div>

    <section
      v-for="group in groups"
      :key="group.id"
      class="ci-group"
      :style="{ '--cat-color': group.color, '--cat-soft': group.soft }"
    >
      <header class="ci-group-head">
        <div class="ci-group-title">
          <span class="ci-dot" />
          <h3>{{ group.label }}</h3>
          <span class="ci-group-en">{{ group.en }}</span>
          <span class="ci-group-count">{{ group.items.length }}</span>
        </div>
        <p>{{ group.description }}</p>
      </header>

      <div class="ci-list">
        <a
          v-for="node in group.items"
          :key="node.id"
          class="ci-card"
          :href="withBase(node.to)"
        >
          <div class="ci-card-head">
            <span class="ci-card-title">{{ node.label }}</span>
            <span class="ci-card-en">{{ node.en }}</span>
            <span class="ci-card-arrow" aria-hidden="true">→</span>
          </div>
          <p class="ci-card-summary">{{ node.summary }}</p>
          <div v-if="node.prereq.length" class="ci-card-prereq">
            <span class="ci-prereq-label">前置</span>
            <span v-for="p in getPrereqs(node.id)" :key="p.id" class="ci-prereq-chip">
              {{ p.label }}
            </span>
          </div>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ci-wrap {
  margin-top: 8px;
}

.ci-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.ci-search {
  position: relative;
  flex: 1 1 240px;
}

.ci-search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--vp-c-text-3);
  font-size: 15px;
  pointer-events: none;
}

.ci-search input {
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

.ci-search input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.ci-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ci-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
  transition:
    border-color 0.2s,
    color 0.2s,
    background 0.2s;
}

.ci-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.ci-chip.is-on {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.ci-chip i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--cat-color);
}

.ci-count {
  margin: 12px 0 20px;
  font-size: 12.5px;
  color: var(--vp-c-text-3);
}

.ci-count strong {
  color: var(--vp-c-brand-1);
}

.ci-empty {
  padding: 32px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 14px;
  text-align: center;
  color: var(--vp-c-text-3);
  font-size: 13px;
}

.ci-group {
  margin-bottom: 28px;
}

.ci-group-head {
  margin-bottom: 12px;
}

.ci-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ci-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--cat-color);
}

.ci-group-title h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.ci-group-en {
  font-size: 11px;
  font-weight: 500;
  color: var(--vp-c-text-3);
  letter-spacing: 0.02em;
}

.ci-group-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--cat-soft);
  color: var(--cat-color);
  font-size: 11px;
  font-weight: 650;
}

.ci-group-head p {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: var(--vp-c-text-3);
}

.ci-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.ci-card {
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  text-decoration: none !important;
  transition:
    transform 0.2s,
    border-color 0.2s,
    box-shadow 0.2s;
}

.ci-card:hover {
  transform: translateY(-2px);
  border-color: var(--cat-color);
  box-shadow: 0 12px 28px -22px var(--cat-color);
}

.ci-card-head {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.ci-card-title {
  font-size: 14.5px;
  font-weight: 650;
  color: var(--vp-c-text-1);
}

.ci-card-en {
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.ci-card-arrow {
  margin-left: auto;
  color: var(--cat-color);
  font-size: 14px;
  transition: transform 0.2s;
}

.ci-card:hover .ci-card-arrow {
  transform: translateX(3px);
}

.ci-card-summary {
  margin: 7px 0 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.ci-card-prereq {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
}

.ci-prereq-label {
  font-size: 10.5px;
  color: var(--vp-c-text-3);
}

.ci-prereq-chip {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-3);
  font-size: 10.5px;
}

@media (max-width: 720px) {
  .ci-search {
    flex-basis: 100%;
  }

  .ci-search input {
    height: 40px;
    font-size: 16px;
  }

  .ci-chip {
    height: 34px;
    padding: 0 11px;
    font-size: 12px;
  }

  .ci-group-en {
    font-size: 11px;
  }

  .ci-group-head p {
    font-size: 12.5px;
  }

  .ci-card-summary {
    font-size: 12.5px;
  }

  .ci-prereq-label,
  .ci-prereq-chip {
    font-size: 10.5px;
  }

  .ci-list {
    grid-template-columns: 1fr;
  }
}
</style>
