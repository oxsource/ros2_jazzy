<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { glossary, type GlossaryTerm } from '../../data/glossary'

const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = q
    ? glossary.filter((t) =>
        `${t.en} ${t.zh} ${t.definition}`.toLowerCase().includes(q)
      )
    : glossary
  return [...list].sort((a, b) => a.en.localeCompare(b.en, 'en'))
})

interface GlossaryGroup {
  letter: string
  terms: GlossaryTerm[]
}

const groups = computed<GlossaryGroup[]>(() => {
  const buckets = new Map<string, GlossaryTerm[]>()
  for (const term of filtered.value) {
    const first = term.en.trim().charAt(0).toUpperCase()
    const letter = /[A-Z]/.test(first) ? first : '#'
    if (!buckets.has(letter)) buckets.set(letter, [])
    buckets.get(letter)!.push(term)
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, terms]) => ({ letter, terms }))
})
</script>

<template>
  <div class="gl-wrap">
    <div class="gl-toolbar">
      <div class="gl-search">
        <span class="gl-search-icon" aria-hidden="true">⌕</span>
        <input
          v-model="query"
          type="search"
          placeholder="搜索术语：QoS、Executor、Domain ID、colcon…"
          aria-label="搜索术语"
        />
      </div>
      <span class="gl-count">
        <strong>{{ filtered.length }}</strong> / {{ glossary.length }} 个术语
      </span>
    </div>

    <div v-if="groups.length === 0" class="gl-empty">没有匹配的术语，换个关键词试试。</div>

    <section v-for="group in groups" :key="group.letter" class="gl-group">
      <h3 class="gl-letter">{{ group.letter }}</h3>
      <div class="gl-terms">
        <article v-for="term in group.terms" :key="term.en" class="gl-term">
          <div class="gl-term-head">
            <span class="gl-en">{{ term.en }}</span>
            <span class="gl-zh">{{ term.zh }}</span>
          </div>
          <p class="gl-def">{{ term.definition }}</p>
          <a v-if="term.to" class="gl-link" :href="withBase(term.to)">概念页 →</a>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.gl-wrap {
  margin-top: 8px;
}

.gl-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.gl-search {
  position: relative;
  flex: 1 1 260px;
}

.gl-search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 15px;
  color: var(--vp-c-text-3);
  pointer-events: none;
}

.gl-search input {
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

.gl-search input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.gl-count {
  font-size: 12.5px;
  color: var(--vp-c-text-3);
}

.gl-count strong {
  color: var(--vp-c-brand-1);
}

.gl-empty {
  padding: 32px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 14px;
  text-align: center;
  color: var(--vp-c-text-3);
  font-size: 13px;
}

.gl-group {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 10px;
  margin-bottom: 20px;
}

.gl-letter {
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 15px;
  font-weight: 750;
  line-height: 1;
}

.gl-terms {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gl-term {
  display: grid;
  grid-template-columns: minmax(190px, 240px) minmax(0, 1fr) auto;
  gap: 8px 16px;
  align-items: baseline;
  padding: 11px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.gl-term-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gl-en {
  font-size: 13px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}

.gl-zh {
  font-size: 12px;
  color: var(--vp-c-brand-1);
}

.gl-def {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.gl-link {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
  white-space: nowrap;
}

.gl-link:hover {
  text-decoration: underline;
}

@media (max-width: 720px) {
  .gl-search {
    flex-basis: 100%;
  }

  .gl-search input {
    height: 40px;
    font-size: 16px;
  }

  .gl-group {
    grid-template-columns: 1fr;
  }

  .gl-letter {
    width: 34px;
  }

  .gl-term {
    grid-template-columns: 1fr;
    gap: 6px;
    padding: 11px 13px;
  }

  .gl-en {
    font-size: 13.5px;
  }

  .gl-zh {
    font-size: 12px;
  }

  .gl-def {
    font-size: 12.5px;
    line-height: 1.68;
  }

  .gl-link {
    font-size: 12px;
  }
}
</style>
