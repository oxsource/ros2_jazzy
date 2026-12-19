<template>
  <div class="ls-wrap">
    <svg viewBox="0 0 900 300" role="img" aria-label="ROS 2 生命周期节点状态机">
      <defs>
        <marker id="ls-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" class="ls-arrow-head" />
        </marker>
        <marker id="ls-arrow-err" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" class="ls-arrow-head is-err" />
        </marker>
      </defs>

      <!-- Primary states -->
      <g class="ls-state" style="--st-color: #0ea5e9">
        <rect x="24" y="72" width="168" height="58" rx="14" />
        <text class="ls-name" x="108" y="96" text-anchor="middle">Unconfigured</text>
        <text class="ls-zh" x="108" y="114" text-anchor="middle">未配置</text>
      </g>
      <g class="ls-state" style="--st-color: #8b5cf6">
        <rect x="258" y="72" width="168" height="58" rx="14" />
        <text class="ls-name" x="342" y="96" text-anchor="middle">Inactive</text>
        <text class="ls-zh" x="342" y="114" text-anchor="middle">未激活</text>
      </g>
      <g class="ls-state" style="--st-color: #10b981">
        <rect x="492" y="72" width="168" height="58" rx="14" />
        <text class="ls-name" x="576" y="96" text-anchor="middle">Active</text>
        <text class="ls-zh" x="576" y="114" text-anchor="middle">运行中</text>
      </g>
      <g class="ls-state" style="--st-color: #64748b">
        <rect x="720" y="72" width="156" height="58" rx="14" />
        <text class="ls-name" x="798" y="96" text-anchor="middle">Finalized</text>
        <text class="ls-zh" x="798" y="114" text-anchor="middle">已终结</text>
      </g>

      <!-- Forward transitions -->
      <path class="ls-edge" d="M 192 88 C 214 66, 236 66, 258 88" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="225" y="56" text-anchor="middle">configure</text>

      <path class="ls-edge" d="M 426 88 C 448 66, 470 66, 492 88" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="459" y="56" text-anchor="middle">activate</text>

      <path class="ls-edge" d="M 660 88 C 684 66, 704 66, 720 88" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="693" y="56" text-anchor="middle">shutdown</text>

      <!-- Back transitions -->
      <path class="ls-edge" d="M 258 116 C 236 140, 214 140, 192 116" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="225" y="156" text-anchor="middle">cleanup</text>

      <path class="ls-edge" d="M 492 116 C 470 140, 448 140, 426 116" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="459" y="156" text-anchor="middle">deactivate</text>

      <!-- Shutdown from any primary -->
      <path class="ls-edge ls-edge-dash" d="M 108 130 C 120 228, 700 236, 760 132" marker-end="url(#ls-arrow)" />
      <text class="ls-label" x="648" y="198" text-anchor="middle">shutdown（任意主状态均可）</text>

      <!-- Error processing -->
      <g class="ls-state is-error">
        <rect x="342" y="206" width="190" height="46" rx="12" />
        <text class="ls-name" x="437" y="226" text-anchor="middle">ErrorProcessing</text>
        <text class="ls-zh" x="437" y="242" text-anchor="middle">转换失败时进入</text>
      </g>
      <path class="ls-edge is-err" d="M 132 178 C 160 214, 300 232, 340 230" marker-end="url(#ls-arrow-err)" />
      <path class="ls-edge is-err ls-edge-dash" d="M 342 230 C 220 250, 108 200, 106 132" marker-end="url(#ls-arrow-err)" />
      <text class="ls-label is-err" x="180" y="264" text-anchor="middle">on_error 成功 → Unconfigured</text>
      <path class="ls-edge is-err ls-edge-dash" d="M 532 230 C 670 240, 800 180, 804 132" marker-end="url(#ls-arrow-err)" />
      <text class="ls-label is-err" x="712" y="264" text-anchor="middle">无法恢复 → Finalized</text>
    </svg>
    <div class="ls-legend">
      <span><i class="lg-primary" /> 主状态（4 个）</span>
      <span><i class="lg-error" /> 转换状态：Configuring / Activating / Deactivating / CleaningUp / ShuttingDown / ErrorProcessing</span>
      <span>外部监督进程通过 ChangeState 服务触发转换，节点通过生命周期话题通告状态。</span>
    </div>
  </div>
</template>

<style scoped>
.ls-wrap {
  margin: 22px 0 26px;
  padding: 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.ls-wrap svg {
  display: block;
  width: 100%;
  height: auto;
}

.ls-name {
  fill: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  font-weight: 700;
}

.ls-zh {
  fill: var(--vp-c-text-3);
  font-size: 12px;
}

@media (max-width: 720px) {
  .ls-wrap svg {
    min-width: 740px;
  }
}

.ls-state rect {
  fill: var(--vp-c-bg);
  stroke: var(--st-color);
  stroke-width: 1.8;
}

.ls-state.is-error rect {
  stroke: #ef4444;
  stroke-dasharray: 5 4;
}

.ls-edge {
  fill: none;
  stroke: #64748b;
  stroke-width: 1.5;
  stroke-linecap: round;
}

.ls-edge.ls-edge-dash {
  stroke-dasharray: 4 4;
  opacity: 0.75;
}

.ls-edge.is-err {
  stroke: #ef4444;
}

.ls-arrow-head {
  fill: #64748b;
}

.ls-arrow-head.is-err {
  fill: #ef4444;
}

.ls-label {
  fill: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 600;
}

.ls-label.is-err {
  fill: #ef4444;
  font-family: var(--vp-font-family-base);
  font-size: 11px;
}

.ls-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  padding: 4px 4px 2px;
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.ls-legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ls-legend i {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 4px;
}

.lg-primary {
  border: 2px solid #10b981;
  background: transparent;
}

.lg-error {
  border: 2px dashed #ef4444;
  background: transparent;
}
</style>
