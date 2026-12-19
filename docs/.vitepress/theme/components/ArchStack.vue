<script setup lang="ts">
import { computed, ref } from 'vue'

interface Layer {
  id: string
  name: string
  en: string
  tech: string
  color: string
  summary: string
  points: string[]
}

const layers: Layer[] = [
  {
    id: 'app',
    name: '应用层',
    en: 'Application',
    tech: 'Node · Component · Lifecycle Node · 业务代码',
    color: '#0ea5e9',
    summary:
      '开发者写的 C++ 节点与组件运行在这一层：每个节点只做一件逻辑上的事，通过发布/订阅、服务、动作和参数与外界协作。部署时既可以一个节点一个进程，也可以多个组件装进同一个容器进程。',
    points: [
      '节点是计算单元，也是参数与回调的宿主',
      '组件（Component）是可延迟加载到容器中的共享库形态',
      '生命周期节点为驱动与硬件提供受控状态机'
    ]
  },
  {
    id: 'client',
    name: '客户端库层',
    en: 'Client Libraries',
    tech: 'rclcpp · rclpy · 社区语言绑定',
    color: '#6366f1',
    summary:
      '面向语言的惯用 API。C++ 开发者主要使用 rclcpp：创建节点、发布者、订阅者、服务端、客户端、动作与执行器。不同语言客户端库共享下层 rcl 的逻辑，因此跨语言行为一致。',
    points: [
      'rclcpp 负责 C++ 惯用法、执行器与回调组',
      '消息类型由 rosidl 为 C++ 生成结构体与类型支持',
      '客户端库只做薄封装，公共逻辑下沉到 rcl'
    ]
  },
  {
    id: 'rcl',
    name: '公共核心层',
    en: 'rcl + rosidl',
    tech: 'rcl (C API) · rosidl · rcutils',
    color: '#8b5cf6',
    summary:
      'rcl 用 C 接口实现与语言无关的 ROS 核心逻辑：名称与命名空间、时间、参数、日志、图事件等；rosidl 负责解析 .msg / .srv / .action 并生成各语言代码与中间件相关的类型支持。',
    points: [
      'rcl 不处理线程模型，那属于各客户端库',
      'rosidl 生成内存数据结构 + 序列化/反序列化类型支持',
      'rcutils 提供日志、错误处理、命令行解析等公共工具'
    ]
  },
  {
    id: 'rmw',
    name: '中间件抽象层',
    en: 'RMW Interface',
    tech: 'rmw (ROS Middleware Interface, C API)',
    color: '#d946ef',
    summary:
      'rmw 定义 ROS 2 需要中间件提供的最小能力集合：初始化、发现、创建发布者/订阅者/服务/客户端、QoS、等待集、序列化传输等。业务代码不直接接触它，更换 DDS 厂商时改的是这一层下面的实现。',
    points: [
      '隔离 ROS 上层与具体 DDS/RTPS 实现',
      'rmw 实现必须暴露 C 符号，内部可用 C++ 编写',
      'RMW_IMPLEMENTATION 环境变量用于选择实现'
    ]
  },
  {
    id: 'impl',
    name: '中间件实现层',
    en: 'RMW Implementation',
    tech: 'Fast DDS (默认) · Cyclone DDS · Connext · GurumDDS',
    color: '#f59e0b',
    summary:
      '具体中间件实现把 rmw 接口映射到厂商 DDS/RTPS 库。Jazzy 默认打包并启用 rmw_fastrtps_cpp（eProsima Fast DDS），二进制发行版也内置 Cyclone DDS、Connext 与 GurumDDS 的支持。',
    points: [
      'Fast DDS：Apache 2.0，Jazzy 默认 RMW',
      'Cyclone DDS：EPL v2.0，完全支持',
      'Connext / GurumDDS：商业许可，按需安装'
    ]
  },
  {
    id: 'os',
    name: '操作系统与网络',
    en: 'OS & Network',
    tech: 'Linux · Windows · RTOS · UDP 组播/单播 · 共享内存',
    color: '#10b981',
    summary:
      '最底层提供线程、网络与进程能力。DDS 默认基于 UDP 做发现与传输，支持可靠重传与组播；同进程内的组件之间还可以走进程内通信，避免序列化与复制。',
    points: [
      'Domain ID 映射到 UDP 端口，用于同网隔离',
      '实时场景可能配合 RT 内核、CPU 亲和性与优先级',
      '进程内通信（IPC）在组合节点时可实现零拷贝'
    ]
  }
]

const activeId = ref('client')
const active = computed(() => layers.find((l) => l.id === activeId.value) ?? layers[0])

const rails = [
  {
    label: '工程与构建',
    items: ['colcon', 'ament_cmake', 'package.xml', 'rosidl 生成', 'launch 编排']
  },
  {
    label: '工具与观测',
    items: ['ros2 CLI', 'rosbag2', 'tf2', 'RQt / RViz2', '日志与 topic statistics']
  }
]
</script>

<template>
  <div class="arch-stack">
    <div class="arch-main">
      <div class="arch-stack-list" role="tablist" aria-label="ROS 2 分层架构">
        <button
          v-for="(layer, index) in layers"
          :key="layer.id"
          type="button"
          class="arch-layer"
          :class="{ 'is-active': layer.id === activeId }"
          :style="{ '--layer-color': layer.color }"
          role="tab"
          :aria-selected="layer.id === activeId"
          @click="activeId = layer.id"
        >
          <span class="arch-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="arch-layer-body">
            <span class="arch-layer-title">
              {{ layer.name }}
              <span class="arch-layer-en">{{ layer.en }}</span>
            </span>
            <span class="arch-layer-tech">{{ layer.tech }}</span>
          </span>
          <span class="arch-arrow" aria-hidden="true">→</span>
        </button>
      </div>
      <div class="arch-rails">
        <div v-for="rail in rails" :key="rail.label" class="arch-rail">
          <span class="arch-rail-label">{{ rail.label }}</span>
          <span class="arch-rail-items">
            <span v-for="item in rail.items" :key="item" class="arch-chip">{{ item }}</span>
          </span>
        </div>
      </div>
    </div>

    <div class="arch-detail" :style="{ '--layer-color': active.color }" aria-live="polite">
      <div class="arch-detail-head">
        <span class="arch-detail-badge">{{ active.en }}</span>
        <h3>{{ active.name }}</h3>
      </div>
      <p class="arch-detail-summary">{{ active.summary }}</p>
      <ul class="arch-points">
        <li v-for="point in active.points" :key="point">{{ point }}</li>
      </ul>
      <div class="arch-detail-tech">
        <span>关键组件</span>
        <code>{{ active.tech }}</code>
      </div>
      <p class="arch-detail-hint">点击左侧任一层查看它的职责与边界。</p>
    </div>
  </div>
</template>

<style scoped>
.arch-stack {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 16px;
  margin: 22px 0 26px;
  align-items: start;
}

.arch-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.arch-stack-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.arch-layer {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--layer-color);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background 0.2s,
    transform 0.2s,
    box-shadow 0.2s;
}

.arch-layer:hover {
  border-color: var(--layer-color);
  transform: translateX(2px);
}

.arch-layer.is-active {
  border-color: var(--layer-color);
  background: color-mix(in srgb, var(--layer-color) 10%, var(--vp-c-bg));
  box-shadow: 0 12px 26px -22px var(--layer-color);
}

.arch-index {
  font-family: var(--vp-font-family-mono);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--layer-color);
  flex-shrink: 0;
}

.arch-layer-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.arch-layer-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  line-height: 1.35;
}

.arch-layer-en {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--vp-c-text-3);
  letter-spacing: 0.01em;
}

.arch-layer-tech {
  font-size: 11px;
  color: var(--vp-c-text-3);
  line-height: 1.45;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arch-arrow {
  color: var(--vp-c-text-3);
  font-size: 13px;
  flex-shrink: 0;
  transition:
    transform 0.2s,
    color 0.2s;
}

.arch-layer:hover .arch-arrow,
.arch-layer.is-active .arch-arrow {
  color: var(--layer-color);
  transform: translateX(2px);
}

.arch-rails {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.arch-rail {
  padding: 10px 12px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.arch-rail-label {
  display: block;
  margin-bottom: 7px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-3);
}

.arch-rail-items {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.arch-chip {
  display: inline-flex;
  align-items: center;
  height: 21px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-size: 10.5px;
  line-height: 1;
}

.arch-detail {
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-top: 3px solid var(--layer-color);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.2s;
}

.arch-detail-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.arch-detail-badge {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  height: 21px;
  padding: 0 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--layer-color) 14%, transparent);
  color: var(--layer-color);
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.02em;
}

.arch-detail h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 750;
  color: var(--vp-c-text-1);
}

.arch-detail-summary {
  margin: 12px 0 0;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--vp-c-text-2);
}

.arch-points {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.arch-points li {
  position: relative;
  padding-left: 16px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.arch-points li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--layer-color);
}

.arch-detail-tech {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
}

.arch-detail-tech span {
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-3);
}

.arch-detail-tech code {
  padding: 0;
  background: transparent;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--vp-c-text-1);
  word-break: break-word;
}

.arch-detail-hint {
  margin: 12px 0 0;
  font-size: 11px;
  color: var(--vp-c-text-3);
}

@media (max-width: 900px) {
  .arch-stack {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .arch-rails {
    grid-template-columns: 1fr;
  }

  .arch-index {
    font-size: 10.5px;
  }

  .arch-layer {
    padding: 11px 12px;
  }

  .arch-layer-title {
    font-size: 13.5px;
  }

  .arch-layer-en {
    font-size: 10.5px;
  }

  .arch-layer-tech {
    font-size: 11.5px;
  }

  .arch-rail-label {
    font-size: 11px;
  }

  .arch-chip {
    height: 22px;
    padding: 0 8px;
    font-size: 11px;
  }

  .arch-detail {
    padding: 15px;
  }

  .arch-detail-badge {
    height: 22px;
    padding: 0 8px;
    font-size: 11px;
  }

  .arch-detail h3 {
    font-size: 18px;
  }

  .arch-detail-summary {
    font-size: 13.5px;
    line-height: 1.72;
  }

  .arch-points li {
    font-size: 12.5px;
  }

  .arch-detail-tech span {
    font-size: 10.5px;
  }

  .arch-detail-tech code {
    font-size: 12px;
  }

  .arch-detail-hint {
    font-size: 11px;
  }
}
</style>
