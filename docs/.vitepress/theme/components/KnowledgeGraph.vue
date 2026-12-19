<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter, withBase } from 'vitepress'
import {
  categories,
  categoryMap,
  conceptMap,
  concepts,
  edges,
  getDependents,
  getPrereqs,
  nodeDepth,
  type CategoryId,
  type ConceptNode
} from '../../data/topology'

interface Point {
  x: number
  y: number
}

const WIDTH = 1300
const HEIGHT = 800
const PAD_X = 86
const COL_GAP = 222
const LAYER_LABELS = ['起点', '接口与工程基础', '通信原语', '核心机制', '工具与抽象', '综合与进阶']

const router = useRouter()

function buildBasePositions(): Record<string, Point> {
  const groups: Record<number, ConceptNode[]> = {}
  for (const node of concepts) {
    const depth = nodeDepth(node.id)
    ;(groups[depth] ??= []).push(node)
  }
  const result: Record<string, Point> = {}
  for (const depth of Object.keys(groups).map(Number).sort((a, b) => a - b)) {
    const list = groups[depth]
    const x = PAD_X + depth * COL_GAP
    if (list.length === 1) {
      result[list[0].id] = { x, y: HEIGHT / 2 + 8 }
      continue
    }
    const top = 96
    const bottom = 726
    list.forEach((node, index) => {
      const y = top + (index * (bottom - top)) / (list.length - 1)
      result[node.id] = { x, y }
    })
  }
  return result
}

const svgEl = ref<SVGSVGElement | null>(null)
const positions = ref<Record<string, Point>>(buildBasePositions())
const zoom = ref(1)
const pan = reactive({ x: 0, y: 0 })
const query = ref('')
const selectedCategory = ref<CategoryId | 'all'>('all')
const hoverId = ref<string | null>(null)
const detailId = ref('nodes')

const normalizedQuery = computed(() => query.value.trim().toLowerCase())

function matches(node: ConceptNode): boolean {
  if (selectedCategory.value !== 'all' && node.category !== selectedCategory.value) return false
  const q = normalizedQuery.value
  if (!q) return true
  const haystack = `${node.label} ${node.en} ${node.summary} ${categoryMap[node.category].label}`.toLowerCase()
  return haystack.includes(q)
}

const matchSet = computed(() => new Set(concepts.filter(matches).map((n) => n.id)))

const neighborSet = computed(() => {
  if (!hoverId.value) return new Set<string>()
  return new Set([
    hoverId.value,
    ...getPrereqs(hoverId.value).map((n) => n.id),
    ...getDependents(hoverId.value).map((n) => n.id)
  ])
})

function nodeClass(node: ConceptNode) {
  const hovered = hoverId.value
  const filtered = Boolean(normalizedQuery.value) || selectedCategory.value !== 'all'
  return {
    'is-dim':
      !matchSet.value.has(node.id) || (hovered !== null && !neighborSet.value.has(node.id)),
    'is-focus': hovered === node.id,
    'is-neighbor': hovered !== null && hovered !== node.id && neighborSet.value.has(node.id),
    'is-filtered': filtered && matchSet.value.has(node.id)
  }
}

function edgePath(source: string, target: string): string {
  const a = positions.value[source]
  const b = positions.value[target]
  if (!a || !b) return ''
  const x1 = a.x + 77
  const x2 = b.x - 79
  const bend = Math.max(36, Math.abs(x2 - x1) * 0.42)
  const dir = x2 >= x1 ? 1 : -1
  return `M ${x1} ${a.y} C ${x1 + bend * dir} ${a.y}, ${x2 - bend * dir} ${b.y}, ${x2} ${b.y}`
}

function isEdgeConnected(edge: { source: string; target: string }): boolean {
  return hoverId.value !== null && (edge.source === hoverId.value || edge.target === hoverId.value)
}

function isEdgeDim(edge: { source: string; target: string }): boolean {
  if (hoverId.value !== null) return !isEdgeConnected(edge)
  return !(matchSet.value.has(edge.source) && matchSet.value.has(edge.target))
}

const activeNode = computed(() => conceptMap[detailId.value] ?? conceptMap.nodes)
const activeCategory = computed(() => categoryMap[activeNode.value.category])
const activePrereqs = computed(() => getPrereqs(activeNode.value.id))
const activeDependents = computed(() => getDependents(activeNode.value.id))

function go(node: ConceptNode) {
  router.go(withBase(node.to))
}

function clientToView(clientX: number, clientY: number): Point {
  const el = svgEl.value
  if (!el) return { x: 0, y: 0 }
  const rect = el.getBoundingClientRect()
  return {
    x: ((clientX - rect.left) / rect.width) * WIDTH,
    y: ((clientY - rect.top) / rect.height) * HEIGHT
  }
}

function clientToBase(clientX: number, clientY: number): Point {
  const view = clientToView(clientX, clientY)
  return {
    x: (view.x - pan.x) / zoom.value,
    y: (view.y - pan.y) / zoom.value
  }
}

function zoomAt(next: number, cx = WIDTH / 2, cy = HEIGHT / 2) {
  const clamped = Math.min(2.4, Math.max(0.65, next))
  const k = clamped / zoom.value
  pan.x = cx - (cx - pan.x) * k
  pan.y = cy - (cy - pan.y) * k
  zoom.value = clamped
}

function onWheel(e: WheelEvent) {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  const cursor = clientToView(e.clientX, e.clientY)
  zoomAt(zoom.value * (e.deltaY < 0 ? 1.1 : 1 / 1.1), cursor.x, cursor.y)
}

function resetView() {
  zoom.value = 1
  pan.x = 0
  pan.y = 0
  positions.value = buildBasePositions()
}

let dragState: {
  id: string
  sx: number
  sy: number
  ox: number
  oy: number
  moved: boolean
} | null = null

let panState: { sx: number; sy: number; ox: number; oy: number } | null = null

let touchTap: {
  id: string
  x: number
  y: number
  pointerId: number
} | null = null

function onNodePointerDown(e: PointerEvent, node: ConceptNode) {
  if (e.pointerType !== 'mouse') {
    touchTap = { id: node.id, x: e.clientX, y: e.clientY, pointerId: e.pointerId }
    svgEl.value?.setPointerCapture(e.pointerId)
    return
  }
  if (e.button !== 0) return
  e.preventDefault()
  e.stopPropagation()
  const p = clientToBase(e.clientX, e.clientY)
  const origin = positions.value[node.id]
  dragState = {
    id: node.id,
    sx: p.x,
    sy: p.y,
    ox: origin.x,
    oy: origin.y,
    moved: false
  }
  hoverId.value = node.id
  detailId.value = node.id
  svgEl.value?.setPointerCapture(e.pointerId)
}

function onBgPointerDown(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  if (e.button !== 0) return
  e.preventDefault()
  const view = clientToView(e.clientX, e.clientY)
  panState = { sx: view.x, sy: view.y, ox: pan.x, oy: pan.y }
  svgEl.value?.setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (touchTap && e.pointerId === touchTap.pointerId) {
    if (Math.hypot(e.clientX - touchTap.x, e.clientY - touchTap.y) > 8) {
      touchTap = null
    }
    return
  }
  if (dragState) {
    const p = clientToBase(e.clientX, e.clientY)
    const dx = p.x - dragState.sx
    const dy = p.y - dragState.sy
    if (!dragState.moved && Math.hypot(dx, dy) > 3) dragState.moved = true
    if (dragState.moved) {
      positions.value[dragState.id] = { x: dragState.ox + dx, y: dragState.oy + dy }
    }
    return
  }
  if (panState) {
    const view = clientToView(e.clientX, e.clientY)
    pan.x = panState.ox + (view.x - panState.sx)
    pan.y = panState.oy + (view.y - panState.sy)
  }
}

function endPointer(e: PointerEvent) {
  if (touchTap && e.pointerId === touchTap.pointerId) {
    const tap = touchTap
    touchTap = null
    if (e.type === 'pointercancel') {
      hoverId.value = null
    } else {
      const node = conceptMap[tap.id]
      if (node) go(node)
    }
    if (svgEl.value?.hasPointerCapture(e.pointerId)) {
      svgEl.value.releasePointerCapture(e.pointerId)
    }
    return
  }
  if (dragState) {
    const state = dragState
    dragState = null
    if (!state.moved) go(conceptMap[state.id])
  }
  panState = null
  if (svgEl.value?.hasPointerCapture(e.pointerId)) {
    svgEl.value.releasePointerCapture(e.pointerId)
  }
}

function onPointerLeave() {
  if (!dragState && !panState && !touchTap) hoverId.value = null
}
</script>

<template>
  <div class="kg-wrap">
    <div class="kg-toolbar">
      <div class="kg-search">
        <span class="kg-search-icon" aria-hidden="true">⌕</span>
        <input
          v-model="query"
          type="search"
          placeholder="搜索概念：QoS、执行器、rosbag…"
          aria-label="搜索概念"
        />
        <button v-if="query" type="button" class="kg-clear" aria-label="清除搜索" @click="query = ''">
          ×
        </button>
      </div>
      <div class="kg-filters" role="group" aria-label="按分类筛选">
        <button
          type="button"
          class="kg-chip"
          :class="{ 'is-on': selectedCategory === 'all' }"
          @click="selectedCategory = 'all'"
        >
          全部 <span>{{ concepts.length }}</span>
        </button>
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="kg-chip"
          :class="{ 'is-on': selectedCategory === cat.id }"
          :style="{ '--cat-color': cat.color }"
          @click="selectedCategory = cat.id"
        >
          <i />{{ cat.label }}
        </button>
      </div>
      <div class="kg-tools">
        <div class="kg-zoom" role="group" aria-label="缩放控制">
          <button type="button" aria-label="缩小" @click="zoomAt(zoom / 1.15)">−</button>
          <button type="button" class="kg-zoom-val" title="重置为 100%" @click="zoomAt(1)">
            {{ Math.round(zoom * 100) }}%
          </button>
          <button type="button" aria-label="放大" @click="zoomAt(zoom * 1.15)">＋</button>
        </div>
        <button type="button" class="kg-reset" @click="resetView">重置布局</button>
      </div>
    </div>

    <div class="kg-meta">
      <span>显示 <strong>{{ matchSet.size }}</strong> / {{ concepts.length }} 个概念</span>
      <span class="kg-meta-tip">
        <span class="kg-tip-desktop">
          悬停查看关系 · 拖拽节点 · 拖动空白平移 · Ctrl/⌘ + 滚轮缩放 · 点击打开概念页
        </span>
        <span class="kg-tip-mobile">
          左右滑动查看完整图谱 · 点按节点打开概念页 · 可用上方按钮缩放
        </span>
      </span>
    </div>

    <div class="kg-canvas-wrap">
      <div class="kg-canvas">
      <svg
        ref="svgEl"
        class="kg-svg"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="ROS 2 核心概念知识拓扑图"
        @pointermove="onPointerMove"
        @pointerup="endPointer"
        @pointercancel="endPointer"
        @pointerleave="onPointerLeave"
        @wheel="onWheel"
      >
        <defs>
          <marker
            id="kg-arrow"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9 5 L 0 9 z" class="kg-arrow-head" />
          </marker>
          <marker
            id="kg-arrow-hot"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9 5 L 0 9 z" class="kg-arrow-head is-hot" />
          </marker>
          <filter id="kg-shadow" x="-30%" y="-40%" width="160%" height="180%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#0f172a" flood-opacity="0.16" />
          </filter>
        </defs>

        <rect
          class="kg-bg"
          x="0"
          y="0"
          :width="WIDTH"
          :height="HEIGHT"
          rx="18"
          @pointerdown="onBgPointerDown"
        />

        <g :transform="`translate(${pan.x} ${pan.y}) scale(${zoom})`">
          <g class="kg-col-labels" aria-hidden="true">
            <text
              v-for="(label, index) in LAYER_LABELS"
              :key="label"
              :x="PAD_X + index * COL_GAP"
              y="34"
              text-anchor="middle"
            >
              {{ label }}
            </text>
          </g>

          <path
            v-for="edge in edges"
            :key="`${edge.source}-${edge.target}`"
            class="kg-edge"
            :class="{ 'is-hot': isEdgeConnected(edge), 'is-dim': isEdgeDim(edge) }"
            :d="edgePath(edge.source, edge.target)"
            :marker-end="isEdgeConnected(edge) ? 'url(#kg-arrow-hot)' : 'url(#kg-arrow)'"
          />

          <g
            v-for="node in concepts"
            :key="node.id"
            class="kg-node"
            :class="nodeClass(node)"
            :style="{ '--cat-color': categoryMap[node.category].color }"
            :transform="`translate(${positions[node.id].x} ${positions[node.id].y})`"
            tabindex="0"
            role="link"
            :aria-label="`${node.label}（${node.en}）`"
            @pointerdown="onNodePointerDown($event, node)"
            @pointerenter="hoverId = node.id; detailId = node.id"
            @pointerleave="hoverId = null"
            @focus="hoverId = node.id; detailId = node.id"
            @blur="hoverId = null"
            @keydown.enter.prevent="go(node)"
            @keydown.space.prevent="go(node)"
          >
            <rect class="kg-node-box" x="-76" y="-26" width="152" height="52" rx="13" />
            <circle class="kg-node-dot" cx="-59" cy="0" r="4.5" />
            <text class="kg-node-label" x="-47" y="-1">{{ node.label }}</text>
            <text class="kg-node-en" x="-47" y="14">{{ node.en }}</text>
          </g>
        </g>
      </svg>
      </div>
    </div>

    <div class="kg-detail" :style="{ '--cat-color': activeCategory.color }">
      <div class="kg-detail-main">
        <div class="kg-detail-head">
          <span class="kg-detail-cat">{{ activeCategory.label }}</span>
          <h3>
            {{ activeNode.label }}
            <span>{{ activeNode.en }}</span>
          </h3>
        </div>
        <p>{{ activeNode.summary }}</p>
        <div class="kg-detail-rel">
          <span v-if="activePrereqs.length" class="kg-rel-group">
            <em>前置</em>
            <template v-for="(p, index) in activePrereqs" :key="p.id">
              <a :href="withBase(p.to)" @pointerenter="detailId = p.id">{{ p.label }}</a>
              <span v-if="index < activePrereqs.length - 1">、</span>
            </template>
          </span>
          <span v-if="activeDependents.length" class="kg-rel-group">
            <em>后续</em>
            <template v-for="(d, index) in activeDependents" :key="d.id">
              <a :href="withBase(d.to)" @pointerenter="detailId = d.id">{{ d.label }}</a>
              <span v-if="index < activeDependents.length - 1">、</span>
            </template>
          </span>
        </div>
      </div>
      <a class="kg-detail-link" :href="withBase(activeNode.to)">打开概念页 →</a>
    </div>
  </div>
</template>

<style scoped>
.kg-wrap {
  --kg-arrow: #94a3b8;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: var(--vp-c-bg-soft);
  padding: 16px;
  box-shadow: 0 18px 40px -30px rgba(15, 23, 42, 0.35);
}

:global(.dark) .kg-wrap {
  --kg-arrow: #64748b;
  box-shadow: 0 18px 40px -28px rgba(0, 0, 0, 0.65);
}

.kg-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding: 2px 2px 12px;
}

.kg-search {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 230px;
  min-width: 200px;
}

.kg-search-icon {
  position: absolute;
  left: 11px;
  font-size: 15px;
  color: var(--vp-c-text-3);
  pointer-events: none;
}

.kg-search input {
  width: 100%;
  height: 36px;
  padding: 0 32px 0 30px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  outline: none;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.kg-search input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.kg-search input::-webkit-search-cancel-button {
  display: none;
}

.kg-clear {
  position: absolute;
  right: 8px;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 50%;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}

.kg-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.kg-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s,
    color 0.2s;
}

.kg-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.kg-chip.is-on {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.kg-chip span {
  font-size: 11px;
  opacity: 0.7;
}

.kg-chip i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--cat-color);
}

.kg-tools {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.kg-zoom {
  display: inline-flex;
  align-items: center;
  height: 32px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg);
  overflow: hidden;
}

.kg-zoom button {
  height: 100%;
  padding: 0 10px;
  border: 0;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 14px;
  cursor: pointer;
}

.kg-zoom button:hover {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}

.kg-zoom .kg-zoom-val {
  min-width: 52px;
  border-left: 1px solid var(--vp-c-divider);
  border-right: 1px solid var(--vp-c-divider);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.kg-reset {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s;
}

.kg-reset:hover {
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-brand-1);
}

.kg-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 16px;
  padding: 0 4px 10px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.kg-meta strong {
  color: var(--vp-c-brand-1);
}

.kg-meta-tip {
  text-align: right;
}

.kg-tip-mobile {
  display: none;
}

.kg-canvas-wrap {
  position: relative;
  border-radius: 14px;
}

.kg-canvas-wrap::after {
  content: '';
  position: absolute;
  top: 1px;
  right: 1px;
  bottom: 1px;
  width: 26px;
  border-radius: 0 13px 13px 0;
  background: linear-gradient(to left, var(--vp-c-bg), transparent);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}

.kg-canvas {
  border-radius: 14px;
  border: 1px solid var(--vp-c-divider);
  background:
    radial-gradient(circle at 1px 1px, var(--vp-c-divider) 1px, transparent 0) 0 0 / 22px 22px,
    var(--vp-c-bg);
  overflow: hidden;
  touch-action: pan-x pan-y;
}

.kg-svg {
  display: block;
  width: 100%;
  aspect-ratio: 1300 / 800;
  user-select: none;
  cursor: default;
  touch-action: pan-x pan-y;
}

.kg-bg {
  fill: transparent;
  cursor: grab;
}

.kg-bg:active {
  cursor: grabbing;
}

.kg-col-labels text {
  fill: var(--vp-c-text-3);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.kg-arrow-head {
  fill: var(--kg-arrow);
}

.kg-arrow-head.is-hot {
  fill: var(--vp-c-brand-1);
}

.kg-edge {
  fill: none;
  stroke: var(--kg-arrow);
  stroke-width: 1.25;
  stroke-linecap: round;
  opacity: 0.42;
  transition:
    opacity 0.2s,
    stroke 0.2s;
  pointer-events: none;
}

.kg-edge.is-hot {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2;
  opacity: 0.95;
}

.kg-edge.is-dim {
  opacity: 0.07;
}

.kg-node {
  cursor: pointer;
  outline: none;
  transition: opacity 0.2s;
}

.kg-node.is-dim {
  opacity: 0.16;
}

.kg-node.is-filtered {
  opacity: 1;
}

.kg-node-box {
  fill: var(--vp-c-bg);
  stroke: var(--cat-color);
  stroke-width: 1.4;
  stroke-opacity: 0.55;
  transition:
    stroke-opacity 0.2s,
    stroke-width 0.2s,
    fill 0.2s;
}

.kg-node:hover .kg-node-box,
.kg-node:focus-visible .kg-node-box,
.kg-node.is-focus .kg-node-box {
  stroke-opacity: 1;
  stroke-width: 2.2;
  fill: var(--vp-c-bg-soft);
  filter: url(#kg-shadow);
}

.kg-node.is-neighbor .kg-node-box {
  stroke-opacity: 0.95;
  stroke-width: 1.8;
}

.kg-node.is-filtered .kg-node-box {
  stroke-opacity: 1;
  stroke-width: 2;
}

.kg-node-dot {
  fill: var(--cat-color);
}

.kg-node-label {
  fill: var(--vp-c-text-1);
  font-size: 12.5px;
  font-weight: 650;
  pointer-events: none;
}

.kg-node-en {
  fill: var(--vp-c-text-3);
  font-size: 9px;
  letter-spacing: 0.01em;
  pointer-events: none;
}

.kg-detail {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--cat-color);
  background: var(--vp-c-bg);
  transition: border-color 0.2s;
}

.kg-detail-main {
  flex: 1;
  min-width: 0;
}

.kg-detail-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.kg-detail-cat {
  display: inline-flex;
  align-items: center;
  height: 21px;
  padding: 0 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--cat-color) 14%, transparent);
  color: var(--cat-color);
  font-size: 11px;
  font-weight: 600;
}

.kg-detail-head h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}

.kg-detail-head h3 span {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-3);
}

.kg-detail p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.kg-detail-rel {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.kg-rel-group em {
  font-style: normal;
  margin-right: 4px;
  color: var(--vp-c-text-3);
}

.kg-rel-group a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.kg-rel-group a:hover {
  text-decoration: underline;
}

.kg-detail-link {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  transition:
    background 0.2s,
    transform 0.2s;
}

.kg-detail-link:hover {
  background: var(--vp-c-brand-2);
  transform: translateY(-1px);
}

@media (max-width: 720px) {
  .kg-wrap {
    padding: 10px;
    border-radius: 16px;
  }

  .kg-toolbar {
    gap: 8px;
  }

  .kg-search {
    flex-basis: 100%;
    min-width: 0;
  }

  .kg-search input {
    height: 40px;
    font-size: 16px;
  }

  .kg-chip {
    height: 34px;
    padding: 0 11px;
    font-size: 12px;
  }

  .kg-tools {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }

  .kg-zoom {
    height: 36px;
  }

  .kg-zoom button {
    padding: 0 12px;
    font-size: 15px;
  }

  .kg-zoom .kg-zoom-val {
    min-width: 56px;
    font-size: 11.5px;
  }

  .kg-reset {
    height: 36px;
    padding: 0 13px;
    font-size: 12px;
  }

  .kg-meta {
    padding-top: 2px;
    font-size: 12px;
  }

  .kg-meta-tip {
    text-align: left;
  }

  .kg-tip-desktop {
    display: none;
  }

  .kg-tip-mobile {
    display: inline;
  }

  .kg-canvas {
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
  }

  .kg-canvas-wrap::after {
    opacity: 1;
  }

  /* 放大最小宽度，保证在手机上节点文字与点按区域可读 */
  .kg-svg {
    min-width: 940px;
  }

  .kg-detail {
    flex-direction: column;
    align-items: flex-start;
    padding: 13px;
  }

  .kg-detail-head h3 {
    font-size: 15px;
  }

  .kg-detail p {
    font-size: 12.5px;
  }

  .kg-detail-link {
    height: 38px;
    padding: 0 15px;
    font-size: 12.5px;
  }
}
</style>
