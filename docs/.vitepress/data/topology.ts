export type CategoryId = 'basics' | 'runtime' | 'tools' | 'engineering'

export interface Category {
  id: CategoryId
  label: string
  en: string
  color: string
  soft: string
  description: string
}

export const categories: Category[] = [
  {
    id: 'basics',
    label: '基础通信',
    en: 'Basics',
    color: '#0ea5e9',
    soft: 'rgba(14, 165, 233, 0.14)',
    description: '计算图上的点与边：节点、接口、话题、服务、动作与参数。'
  },
  {
    id: 'runtime',
    label: '运行机制',
    en: 'Runtime',
    color: '#8b5cf6',
    soft: 'rgba(139, 92, 246, 0.14)',
    description: '节点如何发现彼此、如何匹配 QoS、如何被调度与编排。'
  },
  {
    id: 'tools',
    label: '工具与数据',
    en: 'Tools & Data',
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.16)',
    description: '观测、记录、变换与调试 ROS 2 系统的日常工具链。'
  },
  {
    id: 'engineering',
    label: '工程与进阶',
    en: 'Engineering',
    color: '#10b981',
    soft: 'rgba(16, 185, 129, 0.14)',
    description: '软件包、构建系统、客户端库分层、中间件、安全与实时性。'
  }
]

export interface ConceptNode {
  id: string
  label: string
  en: string
  category: CategoryId
  summary: string
  to: string
  prereq: string[]
  official: string
}

const DOCS = 'https://docs.ros.org/en/jazzy'

/**
 * 顺序即层级布局顺序：
 * 元素在数组中的先后决定同一层级内的纵向排列，前置关系决定节点所在列。
 */
export const concepts: ConceptNode[] = [
  // ---------- 基础通信 ----------
  {
    id: 'nodes',
    label: '节点',
    en: 'Node',
    category: 'basics',
    summary: '计算图的基本参与者，通过客户端库发布、订阅、提供或请求服务与动作，并持有参数。',
    to: '/concepts/basics/nodes',
    prereq: [],
    official: `${DOCS}/Concepts/Basic/About-Nodes.html`
  },
  {
    id: 'interfaces',
    label: '接口与消息',
    en: 'Interfaces',
    category: 'basics',
    summary: '用 .msg / .srv / .action 定义通信数据结构，由 rosidl 生成 C++ 等语言代码与类型支持。',
    to: '/concepts/basics/interfaces',
    prereq: ['nodes'],
    official: `${DOCS}/Concepts/Basic/About-Interfaces.html`
  },
  {
    id: 'topic',
    label: '话题',
    en: 'Topic',
    category: 'basics',
    summary: '匿名、强类型、异步的发布/订阅模型，适合传感器与状态等连续数据流。',
    to: '/concepts/basics/topics',
    prereq: ['interfaces'],
    official: `${DOCS}/Concepts/Basic/About-Topics.html`
  },
  {
    id: 'service',
    label: '服务',
    en: 'Service',
    category: 'basics',
    summary: '同步的请求/响应调用，适合快速完成的一次性计算；同一服务名只应有一个服务端。',
    to: '/concepts/basics/services',
    prereq: ['interfaces'],
    official: `${DOCS}/Concepts/Basic/About-Services.html`
  },
  {
    id: 'action',
    label: '动作',
    en: 'Action',
    category: 'basics',
    summary: '带目标、周期反馈、最终结果且可取消的长耗时调用，适合导航、机械臂运动等任务。',
    to: '/concepts/basics/actions',
    prereq: ['topic', 'service'],
    official: `${DOCS}/Concepts/Basic/About-Actions.html`
  },
  {
    id: 'parameters',
    label: '参数',
    en: 'Parameter',
    category: 'basics',
    summary: '绑定在节点上的运行时可配置键值，支持声明、类型约束、校验回调与外部参数服务。',
    to: '/concepts/basics/parameters',
    prereq: ['nodes', 'service'],
    official: `${DOCS}/Concepts/Basic/About-Parameters.html`
  },

  // ---------- 运行机制 ----------
  {
    id: 'packages-workspace',
    label: '功能包与工作空间',
    en: 'Packages & Workspace',
    category: 'engineering',
    summary: 'ROS 2 的软件组织单位（package.xml）与覆盖式工作空间（src / build / install / log）。',
    to: '/concepts/engineering/packages-workspace',
    prereq: ['nodes'],
    official: `${DOCS}/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html`
  },
  {
    id: 'discovery-domain',
    label: '发现与 Domain ID',
    en: 'Discovery & Domain ID',
    category: 'runtime',
    summary: '节点通过 DDS 自动发现同域伙伴；ROS_DOMAIN_ID 用于在同一物理网络上做逻辑隔离。',
    to: '/concepts/runtime/discovery-domain',
    prereq: ['nodes'],
    official: `${DOCS}/Concepts/Basic/About-Discovery.html`
  },
  {
    id: 'client-libraries',
    label: '客户端库分层',
    en: 'Client Libraries & rcl',
    category: 'engineering',
    summary: 'rclcpp 等语言绑定建立在公共 rcl 之上，统一 ROS 概念与行为，语言惯用法留给各自实现。',
    to: '/concepts/engineering/client-libraries',
    prereq: ['nodes', 'packages-workspace'],
    official: `${DOCS}/Concepts/Basic/About-Client-Libraries.html`
  },
  {
    id: 'build-system',
    label: '构建系统',
    en: 'Build System',
    category: 'engineering',
    summary: 'colcon（元构建）+ CMake（构建工具）+ ament_cmake（构建助手）组成的多包构建与安装体系。',
    to: '/concepts/engineering/build-system',
    prereq: ['packages-workspace', 'interfaces'],
    official: `${DOCS}/Concepts/Advanced/About-Build-System.html`
  },
  {
    id: 'pluginlib',
    label: '插件 Pluginlib',
    en: 'Pluginlib',
    category: 'engineering',
    summary: '基于抽象基类与 ClassLoader 在运行时动态加载共享库插件；用 XML 声明并由 CMake 导出插件信息。',
    to: '/concepts/engineering/pluginlib',
    prereq: ['packages-workspace', 'build-system'],
    official: `${DOCS}/Tutorials/Beginner-Client-Libraries/Pluginlib.html`
  },
  {
    id: 'qos',
    label: 'QoS',
    en: 'Quality of Service',
    category: 'runtime',
    summary: '一组通信策略的组合；发布者“提供”的 QoS 必须不弱于订阅者“请求”的 QoS，连接才能建立。',
    to: '/concepts/runtime/qos',
    prereq: ['topic', 'service'],
    official: `${DOCS}/Concepts/Intermediate/About-Quality-of-Service-Settings.html`
  },
  {
    id: 'lifecycle',
    label: '生命周期节点',
    en: 'Lifecycle Node',
    category: 'runtime',
    summary: '受管节点状态机：Unconfigured → Inactive → Active → Finalized，用于硬件与资源的受控启停。',
    to: '/concepts/runtime/lifecycle',
    prereq: ['service'],
    official: `${DOCS}/Tutorials/Demos/Managed-Nodes.html`
  },
  {
    id: 'tf2',
    label: 'tf2 坐标变换',
    en: 'tf2',
    category: 'tools',
    summary: '维护随时间变化的坐标系树，支持在任意帧、任意时刻查询与变换位姿、向量和点。',
    to: '/concepts/tools/tf2',
    prereq: ['topic', 'interfaces'],
    official: `${DOCS}/Concepts/Intermediate/About-Tf2.html`
  },
  {
    id: 'launch',
    label: 'Launch 启动系统',
    en: 'Launch',
    category: 'runtime',
    summary: '用一条命令按配置启动、监控并编排多个节点、参数、命名空间、重映射与进程事件。',
    to: '/concepts/runtime/launch',
    prereq: ['parameters', 'nodes'],
    official: `${DOCS}/Concepts/Basic/About-Launch.html`
  },
  {
    id: 'executors',
    label: '执行器与回调组',
    en: 'Executors',
    category: 'runtime',
    summary: '单线程/多线程/静态执行器调度回调；回调组决定哪些回调可以并行执行。',
    to: '/concepts/runtime/executors',
    prereq: ['action', 'nodes'],
    official: `${DOCS}/Concepts/Intermediate/About-Executors.html`
  },
  {
    id: 'cli',
    label: 'ros2 CLI 工具链',
    en: 'ros2 CLI',
    category: 'tools',
    summary: 'ros2 命令族：内省节点/话题/服务/动作/参数，运行节点、启动 launch、录制与诊断。',
    to: '/concepts/tools/cli',
    prereq: ['nodes', 'topic', 'service', 'action', 'parameters'],
    official: `${DOCS}/Concepts/Basic/About-Command-Line-Tools.html`
  },
  {
    id: 'rmw-dds',
    label: 'RMW 与 DDS',
    en: 'RMW & DDS',
    category: 'engineering',
    summary: 'rmw 隔离中间件实现；DDS/RTPS 提供分布式发现、序列化、传输与 QoS；默认使用 Fast DDS。',
    to: '/concepts/engineering/rmw-dds',
    prereq: ['discovery-domain', 'client-libraries', 'qos'],
    official: `${DOCS}/Concepts/Intermediate/About-Different-Middleware-Vendors.html`
  },

  // ---------- 综合与进阶 ----------
  {
    id: 'composition',
    label: '组合与组件',
    en: 'Composition',
    category: 'runtime',
    summary: '把多个 Component 加载进同一进程容器，降低进程开销并支持进程内零拷贝通信。',
    to: '/concepts/runtime/composition',
    prereq: ['executors', 'launch'],
    official: `${DOCS}/Concepts/Intermediate/About-Composition.html`
  },
  {
    id: 'rosbag',
    label: 'rosbag2',
    en: 'rosbag2',
    category: 'tools',
    summary: '录制与回放话题及服务数据（Jazzy 默认 MCAP，可选 SQLite3），用于复现问题与离线调试。',
    to: '/concepts/tools/rosbag',
    prereq: ['topic', 'service', 'cli'],
    official: `${DOCS}/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html`
  },
  {
    id: 'logging',
    label: '日志系统',
    en: 'Logging',
    category: 'tools',
    summary: 'DEBUG 到 FATAL 五级日志，可同时输出到控制台、磁盘与 /rosout，并支持节点级配置。',
    to: '/concepts/tools/logging',
    prereq: ['nodes', 'cli'],
    official: `${DOCS}/Concepts/Intermediate/About-Logging.html`
  },
  {
    id: 'debugging',
    label: '调试与可视化',
    en: 'Debugging & RQt',
    category: 'tools',
    summary: 'RQt 插件式调试、topic statistics 与 ros2 doctor 等观测与诊断入口。',
    to: '/concepts/tools/debugging',
    prereq: ['cli', 'qos'],
    official: `${DOCS}/Concepts/Intermediate/About-RQt.html`
  },
  {
    id: 'rviz',
    label: 'RViz 可视化',
    en: 'RViz',
    category: 'tools',
    summary: '通过 Display 在三维场景中显示机器人模型、TF、点云与传感器数据；用 Marker 消息发布自定义可视化标记。',
    to: '/concepts/tools/rviz',
    prereq: ['tf2', 'topic'],
    official: `${DOCS}/Tutorials/Intermediate/RViz/RViz-User-Guide/RViz-User-Guide.html`
  },
  {
    id: 'security',
    label: 'SROS2 安全',
    en: 'Security',
    category: 'engineering',
    summary: '基于 DDS-Security 提供认证、加密、完整性与访问控制；安全 enclave 由证书与权限文件定义。',
    to: '/concepts/engineering/security',
    prereq: ['rmw-dds', 'discovery-domain'],
    official: `${DOCS}/Concepts/Intermediate/About-Security.html`
  },
  {
    id: 'realtime',
    label: '实时性与确定性',
    en: 'Real-time',
    category: 'engineering',
    summary: '关注确定性、优先级与可分析的调度；需要正视通用 Executor、动态内存与锁竞争的限制。',
    to: '/concepts/engineering/realtime',
    prereq: ['executors', 'qos', 'rmw-dds'],
    official: `${DOCS}/Tutorials/Demos/Real-Time-Programming.html`
  }
]

export const conceptMap: Record<string, ConceptNode> = Object.fromEntries(
  concepts.map((c) => [c.id, c])
)

export const categoryMap: Record<CategoryId, Category> = Object.fromEntries(
  categories.map((c) => [c.id, c])
) as Record<CategoryId, Category>

export interface ConceptEdge {
  source: string
  target: string
}

export const edges: ConceptEdge[] = concepts.flatMap((c) =>
  c.prereq.map((p) => ({ source: p, target: c.id }))
)

export function getPrereqs(id: string): ConceptNode[] {
  return (conceptMap[id]?.prereq ?? []).map((p) => conceptMap[p]).filter(Boolean)
}

export function getDependents(id: string): ConceptNode[] {
  return concepts.filter((c) => c.prereq.includes(id))
}

export function nodeDepth(id: string): number {
  const node = conceptMap[id]
  if (!node || node.prereq.length === 0) return 0
  return 1 + Math.max(...node.prereq.map((p) => nodeDepth(p)))
}

export const maxDepth = Math.max(...concepts.map((c) => nodeDepth(c.id)))

export function conceptsByCategory(category: CategoryId): ConceptNode[] {
  return concepts.filter((c) => c.category === category)
}
