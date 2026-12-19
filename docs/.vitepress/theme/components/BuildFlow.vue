<script setup lang="ts">
interface Step {
  no: string
  title: string
  sub: string
  tone: string
  lines: string[]
}

const steps: Step[] = [
  {
    no: '01',
    title: 'src/',
    sub: '源码空间',
    tone: '#0ea5e9',
    lines: ['my_pkg/（ament_cmake）', 'my_interfaces/（rosidl 接口）', 'package.xml + CMakeLists.txt']
  },
  {
    no: '02',
    title: 'colcon build',
    sub: '元构建工具',
    tone: '#6366f1',
    lines: ['按依赖拓扑排序各包', '逐包调用 CMake 构建与安装', '生成 build/ 与 install/']
  },
  {
    no: '03',
    title: 'install/',
    sub: '安装空间',
    tone: '#8b5cf6',
    lines: ['可执行文件与共享库', '接口头文件与生成代码', 'setup.bash 环境钩子']
  },
  {
    no: '04',
    title: 'source setup.bash',
    sub: '叠加环境',
    tone: '#f59e0b',
    lines: ['overlay 叠加到 underlay', '更新 AMENT_PREFIX_PATH 等变量', '可执行文件进入 PATH']
  },
  {
    no: '05',
    title: 'ros2 run / launch',
    sub: '运行与部署',
    tone: '#10b981',
    lines: ['独立进程运行节点', '或加载进 component container', '部署期决定进程、参数与命名空间']
  }
]
</script>

<template>
  <div class="bf-wrap">
    <div class="bf-flow">
      <template v-for="(step, index) in steps" :key="step.no">
        <div class="bf-step" :style="{ '--bf-color': step.tone }">
          <div class="bf-step-head">
            <span class="bf-no">{{ step.no }}</span>
            <span class="bf-sub">{{ step.sub }}</span>
          </div>
          <code class="bf-title">{{ step.title }}</code>
          <ul>
            <li v-for="line in step.lines" :key="line">{{ line }}</li>
          </ul>
        </div>
        <div v-if="index < steps.length - 1" class="bf-arrow" aria-hidden="true">→</div>
      </template>
    </div>
    <div class="bf-commands">
      <div>
        <span class="bf-cmd-label">常用构建命令</span>
        <code>colcon build --symlink-install</code>
        <code>colcon build --packages-select my_pkg</code>
      </div>
      <div>
        <span class="bf-cmd-label">构建后</span>
        <code>source install/setup.bash</code>
        <code>ros2 run my_pkg my_node</code>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bf-wrap {
  margin: 22px 0 26px;
}

.bf-flow {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 10px;
}

.bf-step {
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--vp-c-divider);
  border-top: 3px solid var(--bf-color);
  border-radius: 13px;
  background: var(--vp-c-bg-soft);
}

.bf-step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bf-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 24px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bf-color) 14%, transparent);
  color: var(--bf-color);
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  font-weight: 700;
}

.bf-sub {
  font-size: 10px;
  color: var(--vp-c-text-3);
}

.bf-title {
  display: block;
  margin: 10px 0 0;
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.45;
  white-space: normal;
}

.bf-step ul {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bf-step li {
  position: relative;
  padding-left: 10px;
  font-size: 11px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.bf-step li::before {
  content: '';
  position: absolute;
  left: 1px;
  top: 0.62em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--bf-color);
}

.bf-arrow {
  display: none;
}

.bf-commands {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
  padding: 12px 14px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.bf-commands > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.bf-cmd-label {
  width: 100%;
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-3);
}

.bf-commands code {
  font-size: 10.5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
}

@media (max-width: 720px) {
  .bf-step {
    padding: 13px;
  }

  .bf-no {
    width: 26px;
    height: 24px;
    font-size: 10.5px;
  }

  .bf-sub {
    font-size: 11px;
  }

  .bf-title {
    font-size: 12.5px;
  }

  .bf-step li {
    font-size: 12px;
    line-height: 1.62;
  }

  .bf-commands {
    grid-template-columns: 1fr;
    padding: 12px;
  }

  .bf-cmd-label {
    font-size: 11px;
  }

  .bf-commands code {
    font-size: 11px;
  }
}
</style>
