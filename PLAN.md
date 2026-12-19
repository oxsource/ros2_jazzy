# ROS 2 Jazzy 中文学习手册 · 实施方案与任务清单

> 状态：**M3 完成 · 全部交付**（2026-12-18）
> 评审结论（2026-12-18）：
> - 技术栈：VitePress 1.6 + Vue 3
> - Python 边界：省略 rclpy/Python 节点实现与教程；保留 Launch 配置与 CLI 命令，其余示例全部 C++/CLI
> - 内容规模：完整版（架构 6 + 概念 25 + 拓扑 4）+ C++ 开发速查卡（2026-12-19 补充 RViz、Pluginlib 与 P1 进阶内容）
> - 交付节奏：按 M1 → M2 → M3 里程碑分批确认
> - 附加内容：包含 C++ 开发速查卡与部署配置示例（GitHub Pages workflow + Nginx）
>
> 目标入口：<https://docs.ros.org/en/jazzy/index.html>
> 目标读者：**以 C++ 开发为主的 ROS 2 入门与进阶开发者**

---

## 0. 当前进度与素材来源

- 已拉取官方文档源码 `ros2/ros2_documentation` 的 `jazzy` 分支到 `/tmp/opencode/ros2_documentation`，用于精读和核对 Jazzy 版内容（官网有反爬验证，直接抓取不稳定，GitHub 源码与官网同源且更可靠）。
- 已核对的关键事实（写作时以此为准）：
  - Jazzy Jalisco 是 ROS 2 第 10 个发行版，**2024-05-23 发布，EOL 2029-05**，LTS。
  - Tier 1 平台：Ubuntu 24.04 (Noble) amd64/arm64、Windows 10；C++17 要求，Ubuntu 24.04 上 Python 3.12。
  - 默认 RMW：`rmw_fastrtps_cpp`（Fast DDS）；可选 Cyclone DDS、Connext、GurumDDS。
  - QoS 默认：KeepLast(10) + Reliable + Volatile。
  - rosbag2 在 Jazzy 的默认存储插件为 MCAP，仍可选 SQLite3。
- 站点工程目录目前为空，等待方案确认后再生成代码。
- 之前试装依赖时产生的临时 `package.json` 已清理，无残留。

---

## 1. 定位与写作原则

**不是翻译，而是“为 C++ 开发者重建一套可学习的心智模型”。**

1. **架构先行**：先告诉读者 ROS 2 由哪些层、哪些平面组成，再把散落的概念挂到架构图上。
2. **C++ 优先**：
   - 示例只用 **C++17 + rclcpp + ament_cmake + colcon**，配 CLI 命令。
   - **省略 rclpy 代码、Python 节点教程、Python/C++ 对比**；`rclpy` 只在架构分层中作为“多语言客户端库之一”一句话带过。
   - 参数 YAML、XML/YAML Launch 可保留；**Python Launch 是否保留待确认**（ROS 2 实际工程中 `launch.py` 很常见）。
3. **概念页统一模板**：一句话理解 → 为什么需要 → 核心机制（图/表） → 最小 C++ 示例或 CLI → 常见误区 → 与周边概念的关系 → 官方原文链接。
4. **原创中文整理**：只引用极短定义与链接，不整段翻译或复制官方文本；所有事实可回溯到 Jazzy 文档。
5. **可跳转的拓扑**：每个概念都是知识图谱里的节点，前置、后续、相关概念可点击，而不是线性目录。
6. **准确性与边界**：只写 Jazzy 已验证内容；对生态项目（Nav2、MoveIt、ros2_control、Gazebo、RViz2 等）只做定位说明，不展开教学。

---

## 2. 信息架构总览

站点分三大内容板块 + 一个首页（首页不计入三大板块）：

| 板块 | 路径前缀 | 解决的问题 | 页面数 |
|---|---|---|---|
| 一、架构设计 | `/architecture/` | ROS 2 整体如何分层、如何通信、如何执行、如何构建与保障安全 | 6 |
| 二、核心概念 | `/concepts/` | 每个核心概念是什么、为什么需要、C++ 怎么用、易错点 | 23 |
| 三、知识目录拓扑索引 | `/topology/` | 概念之间的依赖拓扑、学习路线、官方文档映射、术语速查 | 4（+1 可选速查卡） |
| 首页 | `/` | 定位、三大入口、核心心智模型、推荐起点 | 1 |

导航结构：

- 顶部导航：首页 · 架构设计 · 核心概念 · 知识拓扑
- 侧边栏按板块分组；概念板块再分：基础通信 / 运行机制 / 工具与数据 / 工程与进阶
- 每页右侧：本页大纲（VitePress outline）
- 全站本地搜索 + 拓扑图搜索定位

---

## 3. 详细页面清单

### 3.1 架构设计（6 篇）

| # | 页面 | 路径 | 核心内容 | 主要可视化 |
|---|---|---|---|---|
| A1 | 架构总览 | `/architecture/` | ROS 2 的定位；“一个中间件 + 一套执行/工程框架”；六层软件栈；通信面 / 执行面 / 工程面；与 ROS 1 的关键差异；全站阅读地图 | `ArchStack` 交互分层图 |
| A2 | 分层软件栈 | `/architecture/software-stack` | 用户代码 → rclcpp → rcl → rmw → RMW 实现 → DDS/RTPS；rosidl 接口生成链路（`.msg/.srv/.action` → 代码/type support）；静态/动态 type support；为什么换中间件不用改业务代码 | 调用链/代码生成链路图 |
| A3 | 通信架构 | `/architecture/communication` | 计算图（Node 为点，Topic/Service/Action/Parameter 为边）；匿名发布订阅；DDS 去中心化发现；Domain ID 与端口；QoS 兼容性如何决定“能否连上”；接口与 namespace/remap | `CommCompare` 三通信模型对比 |
| A4 | 执行模型 | `/architecture/execution` | 进程/线程/回调；Executor 三种类型；Callback Group（互斥/可重入）；spin 的工作方式；wait set 与调度语义；Composition / 组件容器 / 进程内零拷贝；生命周期节点；实时性边界 | `ExecPipeline` 执行管线图 |
| A5 | 工程与构建架构 | `/architecture/engineering` | workspace 与 overlay；package.xml / CMakeLists.txt；ament_cmake 与 colcon 的职责边界；rosidl 生成接口包；launch 如何编排系统；环境变量与 setup.bash；部署期决定进程布局 | `BuildFlow` 构建流程图 |
| A6 | 安全、可观测性与实时性 | `/architecture/security-realtime` | SROS2/DDS-Security 信任模型与环境变量；日志三层输出与 `/rosout`；topic statistics；rosbag/tracing 定位；实时性的瓶颈与改进方向（WaitSet、rclc、实时内核等） | 横切能力矩阵 |

### 3.2 核心概念（23 篇，C++ 视角）

统一模板：**一句话 / 为什么需要 / 核心机制 / C++ 或 CLI 最小示例 / 常见误区 / 关系链接 / 官方链接**。

**基础通信（6）**

| # | 页面 | 路径 | 核心内容 |
|---|---|---|---|
| C1 | 节点 Node | `/concepts/basics/nodes` | 计算单元；命名空间与名称；publisher/subscriber/server/client 组合；sub-node 简介 |
| C2 | 接口与消息 Interfaces | `/concepts/basics/interfaces` | `.msg/.srv/.action` 语法；字段/常量/数组；IDL 与 rosidl；如何定义并生成 C++ 接口 |
| C3 | 话题 Topic | `/concepts/basics/topics` | 发布/订阅、匿名、强类型；连续数据流；topic key；`ros2 topic` 常用命令 |
| C4 | 服务 Service | `/concepts/basics/services` | 同步请求/响应；一问一答；单服务端约束；与 action 的选型边界 |
| C5 | 动作 Action | `/concepts/basics/actions` | Goal / Result / Feedback；取消与抢占；长任务；底层由 topic+service 支撑的实现直觉 |
| C6 | 参数 Parameter | `/concepts/basics/parameters` | 节点级配置；声明与类型；三种回调（pre-set/set/post-set）；YAML 与 `ros2 param`；参数服务 |

**运行机制（6）**

| # | 页面 | 路径 | 核心内容 |
|---|---|---|---|
| C7 | 发现与 Domain ID | `/concepts/runtime/discovery-domain` | 分布式发现流程；`ROS_DOMAIN_ID` 选择；多域隔离；daemon 的作用 |
| C8 | QoS | `/concepts/runtime/qos` | History/Depth、Reliability、Durability、Deadline、Lifespan、Liveliness、Lease Duration；Request vs Offered 兼容矩阵；常用 profile 与选型；常见“连不上”排查 |
| C9 | 执行器与回调组 | `/concepts/runtime/executors` | Single/Multi/StaticSingle；MutuallyExclusive vs Reentrant；回调组与线程池；阻塞回调导致死锁/饿死案例；WaitSet 简介 |
| C10 | 生命周期节点 | `/concepts/runtime/lifecycle` | 状态机（Unconfigured/Inactive/Active/Finalized + 转换）；硬件驱动与有序启停；`ros2 lifecycle` 命令 |
| C11 | Launch 启动系统 | `/concepts/runtime/launch` | 一条命令启动多节点；参数/remap/命名空间/事件处理；XML 与 YAML 为主（Python launch 保留与否待确认） |
| C12 | 组合与组件 Composition | `/concepts/runtime/composition` | Component 与 ComponentContainer；`component_container` / `_mt` / `_isolated`；运行时加载；进程内通信与零拷贝；何时该组合、何时该隔离 |

**工具与数据（5）**

| # | 页面 | 路径 | 核心内容 |
|---|---|---|---|
| C13 | ros2 CLI 工具链 | `/concepts/tools/cli` | `node/topic/service/action/param/interface/pkg/run/launch/bag/doctor/component/lifecycle` 速查；introspection 实战流程 |
| C14 | rosbag2 | `/concepts/tools/rosbag` | record/play/info；topic 与 service 录制；MCAP/SQLite3；QoS 覆盖；回放时钟；典型调试流程 |
| C15 | tf2 坐标变换 | `/concepts/tools/tf2` | 坐标系树与时间缓冲；broadcaster/listener；静态/动态变换；`lookupTransform` 与 `transform`；tf2_ros 常用类 |
| C16 | 日志系统 | `/concepts/tools/logging` | DEBUG/INFO/WARN/ERROR/FATAL；日志层次与节点 logger；流式/节流/once 宏；`rosout`、文件、环境变量 |
| C17 | 调试与可视化 | `/concepts/tools/debugging` | RQt 插件式调试；topic statistics（消息年龄/周期）；RViz2 定位；ros2 doctor；`rqt_graph`/`rqt_console` 等常用入口 |

**工程与进阶（6）**

| # | 页面 | 路径 | 核心内容 |
|---|---|---|---|
| C18 | 功能包与工作空间 | `/concepts/engineering/packages-workspace` | src/build/install/log；package.xml；C++ 包目录规范；overlay 与 underlay；`--symlink-install` |
| C19 | 构建系统 | `/concepts/engineering/build-system` | colcon（元构建）+ CMake（构建工具）+ ament_cmake（构建助手）+ ament_lint；`CMakeLists.txt` 最小模板；依赖声明 |
| C20 | 客户端库与 rcl 分层 | `/concepts/engineering/client-libraries` | rclcpp/rcl/rmw 关系；`rclcpp::init`、Node、executor 生命周期；为什么行为跨语言一致；C++ 惯用法 |
| C21 | RMW 与 DDS | `/concepts/engineering/rmw-dds` | DDS/RTPS 提供什么；RMW 抽象边界；Fast DDS/Cyclone DDS/Connext/GurumDDS 对比；`RMW_IMPLEMENTATION` 切换；跨厂商互通注意点 |
| C22 | SROS2 安全 | `/concepts/engineering/security` | 认证/加密/访问控制；6 类安全文件；enclave；`ROS_SECURITY_ENABLE/STRATEGY`；sros2 工具链流程 |
| C23 | 实时性与确定性 | `/concepts/engineering/realtime` | 非实时瓶颈来源；回调组与线程优先级；内存分配与 executor 开销；WaitSet / rclc Executor / 实时内核；何时真正需要硬实时 |

### 3.3 知识目录拓扑索引（4 篇 + 1 可选）

| # | 页面 | 路径 | 内容 |
|---|---|---|---|
| T1 | 知识拓扑图 | `/topology/` | **交互式 SVG 概念图谱**：23 个概念节点按 4 大类别分列布局，依赖边带箭头；支持分类筛选、搜索高亮、悬停高亮邻接、拖拽、缩放、点击跳转；下方提供按分类的概念索引表 |
| T2 | 学习路线 | `/topology/roadmap` | 3 条路线：① C++ 应用开发（推荐主线）② 系统集成/部署 ③ 算法与调试；每条路线分阶段、给目标、给练习任务和对应页面链接 |
| T3 | 官方文档全景索引 | `/topology/official-index` | 把官网入口页的目录结构（Installation / Tutorials Beginner CLI & Client Libraries / Intermediate / Concepts Basic/Intermediate/Advanced / How-To-Guides / Releases / Glossary / Package Docs）映射成表格：官方栏目、官方 URL、该栏目真正要掌握的点、对应本站页面、优先级（必读/选读/查阅） |
| T4 | 术语速查表 | `/topology/glossary` | 60+ 中英术语对照：英文术语、中文、一句话解释、对应概念页链接；支持按字母/分类筛选 |
| T5（可选） | C++ 开发速查卡 | `/topology/cheatsheet` | 可直接抄的模板：最小 package（package.xml + CMakeLists.txt + C++ 节点骨架）、QoS 常用写法、launch XML 模板、构建/运行/调试命令清单 |

### 3.4 首页

- Hero：标题「把散落在官方文档里的 ROS 2，重新组织成一张可学习的地图」+ 副标题 + 两个主按钮（从架构开始 / 查看知识拓扑）。
- 快速数据：3 大板块 / 6 篇架构 / 23 个核心概念 / 4 条索引。
- 架构速览：嵌入 `ArchStack` 交互图。
- 三大板块入口卡片。
- 三个“先建立的心智模型”卡片：① ROS 2 = 通信中间件 + 执行框架 + 工程体系；② 一切通信都发生在计算图上；③ 编程模型与部署形态解耦（进程/组件容器）。
- 推荐学习路径 5 步（带链接）。
- 数据来源与 Jazzy 版本事实卡。

---

## 4. 技术方案

### 4.1 技术栈

- **VitePress 1.6.x + Vue 3**（静态站点生成，零后端，Markdown 驱动，内置本地搜索、暗色模式、代码高亮、侧边栏、大纲、死链检测）。
- 自定义主题与组件：`docs/.vitepress/theme/`。
- 纯 CSS + SVG 手绘图表，不引入 Mermaid/重型图表库（避免 SSR 与构建不稳定，视觉更可控）。
- 目标：`npm run dev` 本地预览，`npm run build` 产出 `docs/.vitepress/dist`，可直接静态托管（GitHub Pages / Nginx / 对象存储）。
- 不初始化或提交 Git 仓库，除非评审时要求。

### 4.2 自定义组件清单

| 组件 | 用途 | 使用位置 |
|---|---|---|
| `HomeLanding.vue` | 首页完整落地页 | 首页 |
| `ArchStack.vue` | 可点击的六层架构栈 + 侧栏工具链/构建体系，点击显示说明 | 首页、A1、A2 |
| `CommCompare.vue` | Topic / Service / Action 三卡片，带轻量动画的示意 | 首页可选、A3、概念总览 |
| `ExecPipeline.vue` | 中间件队列 → WaitSet → Executor → Callback Group → 线程 | A4、C9 |
| `BuildFlow.vue` | 源码 → colcon → build/install/log → setup.bash → ros2 run/launch | A5、C18、C19 |
| `LifecycleStates.vue` | 生命周期主状态与转换 SVG 状态机 | A4、C10 |
| `KnowledgeGraph.vue` | 交互式知识拓扑图（拖拽/缩放/筛选/搜索/点击跳转） | T1 |
| `ConceptIndex.vue` | 按分类/关键词筛选的概念索引表 | T1 |
| `GlossaryTable.vue` | 术语表筛选 | T4 |

共享数据文件：`docs/.vitepress/data/topology.ts`（23 个节点、分类、坐标/依赖边、摘要、链接）、`officialIndex.ts`、`glossary.ts`。图表与页面都从同一份数据渲染，避免链接不一致。

### 4.3 视觉风格

- 主色：ROS 2 蓝 `#0b84f3` → 靛蓝渐变，暗色模式深蓝灰底。
- 字体：系统中文字体栈 + 等宽代码字体；正文行高与最大宽度按阅读优化。
- 卡片化提示：一句话用主色左边框卡片；易错点用 warning 容器；官方链接统一底部区块。
- 响应式：桌面侧边栏 + 大纲；移动端折叠；**手机端友好是硬性验收项**（以 360–430px 视口为准）：不得出现页面级横向溢出，正文与组件字号可读，触摸目标不小于约 36–40px，表格/代码可横向滑动，触屏滚动不被画布劫持。拓扑图移动端可原生横向滑动、点按节点跳转、使用缩放/重置按钮，并以概念索引列表作为等价入口。

### 4.4 目录结构（计划）

```text
ros2_jazzy/
├── PLAN.md                          # 本方案
├── README.md                        # 使用说明、结构、来源
├── package.json                     # dev / build / preview
├── .gitignore
└── docs/
    ├── index.md                     # 首页
    ├── public/                      # favicon.svg / logo.svg
    ├── architecture/                # ① 架构设计
    │   ├── index.md
    │   ├── software-stack.md
    │   ├── communication.md
    │   ├── execution.md
    │   ├── engineering.md
    │   └── security-realtime.md
    ├── concepts/                    # ② 核心概念
    │   ├── index.md
    │   ├── basics/{nodes,interfaces,topics,services,actions,parameters}.md
    │   ├── runtime/{discovery-domain,qos,executors,lifecycle,launch,composition}.md
    │   ├── tools/{cli,rosbag,tf2,logging,debugging}.md
    │   └── engineering/{packages-workspace,build-system,client-libraries,rmw-dds,security,realtime}.md
    ├── topology/                    # ③ 知识目录拓扑索引
    │   ├── index.md
    │   ├── roadmap.md
    │   ├── official-index.md
    │   ├── glossary.md
    │   └── cheatsheet.md            # 可选
    └── .vitepress/
        ├── config.mts               # 导航/侧边栏/搜索/构建配置
        ├── data/{topology,official-index,glossary}.ts
        └── theme/
            ├── index.ts
            ├── custom.css
            └── components/*.vue
```

---

## 5. 任务拆解

> 说明：任务编号 T 为执行任务；`S/M/L` 为相对工作量（S≈小、M≈中、L≈大）。并行执行前先冻结「内容模板 + 数据模型 + 链接规范」。

| ID | 任务 | 产出 | 依赖 | 规模 | 可并行 |
|---|---|---|---|---|---|
| T0 | 方案评审与口径冻结 | 确认技术栈、Python 边界、页面规模、交付节奏 | — | S | — |
| T1 | 工程脚手架 | package.json、VitePress 配置、主题入口、全局 CSS、导航/侧边栏、favicon、`.gitignore` | T0 | M | 组 1 |
| T2 | 数据层与内容规范 | `topology.ts`（23 节点 + 边 + 分类 + 链接）、`official-index.ts`、`glossary.ts`、概念页模板、官方链接常量 | T0 | M | 组 1 |
| T3 | 架构设计 6 篇 | A1–A6 全部正文 + 对应图示，交叉链接 | T2（模板/链接） | L | 组 2（可拆 2 批：A1–A3 / A4–A6） |
| T4 | 核心概念 23 篇 | 4 个批次：基础 6 / 运行 6 / 工具 5 / 工程 6；C++ 示例经编译语法核对（尽量） | T2（模板/数据） | L | 组 2（4 批并行） |
| T5 | 交互组件 | `ArchStack`、`CommCompare`、`ExecPipeline`、`BuildFlow`、`LifecycleStates`、`KnowledgeGraph`、`ConceptIndex`、`GlossaryTable`、`HomeLanding` | T1、T2（拓扑数据） | L | 组 1 / 组 3 |
| T6 | 拓扑索引 4 篇（+1 可选） | T1 图谱页、T2 学习路线、T3 官方索引、T4 术语表、T5 速查卡 | T2、T4（链接冻结） | M | 组 3 |
| T7 | 集成与验收 | 构建通过、0 死链、响应式/暗色检查、C++ 口径检查、官方链接映射抽查、首页与图谱可用性走查、修复问题 | T3–T6 | M | 组 4（串行收尾） |
| T8 | 交付文档 | README（启动/构建/部署/目录说明/来源声明）、最终变更清单 | T7 | S | 组 4 |

**执行波次（确认后）：**

1. **波次 1（地基）**：T1 + T2，先产出可运行的骨架、主题、内容模板、拓扑数据。
2. **波次 2（并行生产）**：T3（架构设计）与 T4（概念 4 批）并行撰写；T5 组件与 T6 中不依赖正文的页面同步开发（学习路线/术语/官方索引可在链接确定后收尾）。可分配给多个子任务/子代理执行，但统一使用冻结模板与数据。
3. **波次 3（集成）**：T6 收尾 + T7 验收 + T8 交付。

**工作量占比预估**：脚手架与数据 10% ｜ 架构设计 20% ｜ 核心概念 42% ｜ 交互组件与拓扑 18% ｜ 集成验收与文档 10%。

---

## 6. 里程碑与验收标准

### M1 地基可预览
- `npm run dev` 可打开首页、导航与占位页；主题、暗色模式、搜索可用。
- 拓扑数据与模板冻结；`ArchStack` / `KnowledgeGraph` 基础可交互。
- 验收：无构建错误；三大板块路由可访问。

### M2 内容完成
- 6 篇架构 + 23 篇概念 + 4 篇拓扑索引全部完成；所有内部链接互达。
- 每篇概念页具备：一句话、机制、C++/CLI 示例、易错点、关系、官方链接。
- 验收：全文无 rclpy 代码/Python 节点教程（除非确认保留 launch.py）；无未完成占位。

### M3 最终验收
- `npm run build` 成功，VitePress 死链检查 0 报错。
- 桌面/移动、亮/暗色抽查通过；拓扑图拖拽/缩放/筛选/搜索/跳转可用。
- 手机端（375px / 390px）验收：全站路由无页面级横向溢出；文档表格保持可读列宽并可横向滑动；知识图谱可横向滑动、点按跳转、缩放/重置；触屏可正常上下滚动页面；输入框聚焦不触发页面放大。
- 至少抽查 10 个官方链接路径与 Jazzy 文档源码一致；关键事实与第 0 节一致。
- 组件在 Chrome 最新版运行正常（可选：用无头浏览器截图复核）。
- `README.md` 完成，含本地启动、构建、部署、移动端适配与目录说明。

---

## 7. 质量与准确性控制

- **单一事实来源**：Jazzy 官方文档源码（`/tmp/opencode/ros2_documentation`）+ 必要时 ros2 GitHub `jazzy` 分支 README/源码。
- **链接策略**：官方链接统一 `https://docs.ros.org/en/jazzy/...html`；路径根据文档源码树生成，交付前统一扫描。
- **C++ 口径**：代码块语言标记只用 `cpp`、`cmake`、`xml`、`yaml`、`bash`；不出现 `rclpy` 教程内容。
- **原创性**：中文重新组织与举例，不逐段搬运官方英文；引用定义保持简短并附原文链接。
- **一致性**：概念名称、分类、路径、摘要统一放在 `topology.ts`，侧边栏/图谱/索引表共用。
- **可维护性**：数据与组件分离；新增概念只需加一个数据节点 + 一个 md 页面 + 侧边栏项。

---

## 8. 评审结论（已确认）

| 事项 | 结论 |
| --- | --- |
| 技术栈 | VitePress 1.6 + Vue 3 |
| Python 边界 | 省略 rclpy / Python 节点实现与教程；保留 Launch 配置（含 `launch.py`）与 CLI 命令，其余示例全部 C++/CLI |
| 内容规模 | 完整版：架构 6 + 概念 23 + 拓扑 4 + C++ 开发速查卡 1 |
| 交付节奏 | 按 M1 → M2 → M3 里程碑分批确认 |
| 附加内容 | 包含 C++ 开发速查卡与部署配置示例（GitHub Pages workflow + Nginx） |

## 9. M1 执行记录（2026-12-18）

M1 已完成，可本地预览（`npm install && npm run dev`）：

- [x] T1 工程脚手架：VitePress 1.6.4 + Vue 3、主题 CSS、暗色模式、本地搜索、导航/侧边栏、favicon/logo、`.gitignore`
- [x] T2 数据层：`docs/.vitepress/data/topology.ts`（23 概念 / 44 依赖边 / 4 分类，按前置依赖自动分 6 层）、`official-index.ts`（73 条官方映射）、`glossary.ts`（67 条术语）、占位页模板
- [x] T5 首批组件：`HomeLanding`、`ArchStack`、`KnowledgeGraph`（筛选/搜索/悬停高亮/拖拽/平移/缩放/重置/点击与键盘跳转）、`ConceptIndex`、`GlossaryTable`、`OfficialIndex`
- [x] 首页、架构总览、概念总览、知识拓扑图、官方文档全景索引、术语速查表已具备实际内容
- [x] 其余 30 篇页面路由与占位页全部建立（M1 允许占位）
- [x] 验证：`npm run build` 通过；内部链接 0 死链；官方链接路径与 Jazzy 文档源码树核对 0 缺失；Playwright 交互测试通过；桌面/移动、亮/暗色截图走查通过
- [ ] M2 待办：6 篇架构正文（除总览）、23 篇概念正文、学习路线、C++ 速查卡、`CommCompare` / `ExecPipeline` / `BuildFlow` / `LifecycleStates` 组件
- [ ] M3 待办：部署配置示例（GitHub Pages workflow + Nginx）、最终验收与交付

> 下一步：等待 M1 预览确认后进入 M2。M2 按「基础通信 6 篇 → 运行机制 6 篇 → 工具与数据 5 篇 → 工程与进阶 6 篇 + 架构 5 篇 + 图示组件 → 学习路线 + 速查卡」分批推进。

---

## 10. M2 执行记录（2026-12-18）

M1 已获确认并进入 M2；M2 已完成，待预览确认：

- [x] 架构设计 5 篇正文：`software-stack`、`communication`、`execution`、`engineering`、`security-realtime`（架构总览在 M1 已完成）
- [x] 核心概念 23 篇正文：基础通信 6 篇、运行机制 6 篇、工具与数据 5 篇、工程与进阶 6 篇；统一模板（一句话 → 为什么 → 机制 → C++/CLI 示例 → 常见误区 → 关系 → 官方原文）
- [x] 学习路线 `topology/roadmap.md`：3 条路线 + 阶段 0–5 + 过关标准 + 项目作业
- [x] C++ 开发速查卡 `topology/cheatsheet.md`：最小包、package.xml、CMakeLists、节点骨架、QoS、服务、参数回调、多线程 Executor、组件、YAML/launch 模板、命令与排障
- [x] 新增图示组件：`CommCompare`、`ExecPipeline`、`BuildFlow`、`LifecycleStates`，并接入架构页与概念页；修正窄容器下的布局使其自动换行适配
- [x] 清理 M1 占位提示；`concepts/index.md` 加入通信模型对比组件；`topology/index.md` 移除阶段说明
- [x] Python 边界：仅 Launch 配置（`launch.py` / XML / YAML）与 CLI 命令；无 rclpy/Python 节点教程或代码
- [x] 验证：
  - `npm run build` 通过（36 个路由，含首页与概念总览）
  - Playwright 全站爬取：36 个路由全部 200、无控制台错误、每个内容页有 H1
  - 内部链接（含图谱详情动态链接）0 死链
  - 官方文档链接（85 个唯一 `.html` 路径）逐条与 Jazzy 文档源码树核对 0 缺失
  - 移动端关键页面无页面级横向溢出；桌面/移动、亮/暗色截图走查通过
- [ ] M3 待办：部署配置示例（GitHub Pages workflow + Nginx）、最终验收、交付说明

> 下一步：等待 M2 预览确认后进入 M3。M3 计划：新增 `deploy/`（GitHub Pages workflow、Nginx 配置示例与说明）、补充 README 部署章节、执行最终验收清单。

---

## 11. M3 执行记录（2026-12-18）

M2 已获确认并进入 M3；M3 已完成，项目全部交付：

- [x] 部署配置示例：
  - `.github/workflows/build.yml` + `.github/workflows/deploy.yml`：GitHub Pages 标签自动部署（Node 22、`npm ci`、自动计算项目/用户主页仓库 `BASE_PATH`、构建产物跨 workflow 传递、官方 Pages actions）
  - `deploy/nginx.conf`：静态托管配置（clean URLs `try_files`、`/assets/` 不可变缓存、gzip、基础安全响应头、404 页面）
  - `deploy/Dockerfile` + `.dockerignore`：Node 22 构建 + Nginx 1.27 托管的多阶段镜像
  - `deploy/README.md`：构建产物、GitHub Pages、Nginx、Docker、HTTPS、部署后验证清单与回滚说明
- [x] `docs/.vitepress/config.mts` 增加 `base: process.env.BASE_PATH || '/'`，支持子路径部署
- [x] 子路径部署验证：以 `BASE_PATH=/ros2-jazzy/ npm run build` 构建并用本地静态服务器模拟 `/ros2-jazzy/` 子路径，Playwright 验证首页样式/资源、CTA 跳转、知识图谱节点点击、侧边栏导航全部正常，无控制台错误
- [x] 最终验收：
  - 默认 `npm run build` 通过
  - 全站 36 个路由全部返回 200、每个内容页有 H1、无控制台错误
  - 站内链接（SSR 链接 + 图谱动态链接）0 死链
  - 36 个路由在 390px 移动视口下均无页面级横向溢出
  - 知识拓扑图 23 节点 / 44 边，悬停高亮、分类筛选、搜索、缩放、拖拽、重置、点击跳转全部复测通过
  - 本地搜索（Ctrl/⌘+K）输入 QoS 正常返回结果（16 条）
  - 官方文档 `.html` 链接路径逐条与 Jazzy 文档源码树核对 0 缺失
- [x] 交付文档收尾：根 `README.md` 更新至 M3 完成状态并新增部署章节；`PLAN.md` 记录全部里程碑
- 说明：当前执行环境无可用 Docker daemon 与 Nginx 可执行文件，因此 `deploy/Dockerfile` 与 `deploy/nginx.conf` 未在本机实际启动验证；workflow YAML 已通过解析校验，子路径构建与静态托管行为已通过本地服务器模拟验证。部署到目标环境后请按 `deploy/README.md` 的验证清单复核。

---

## 12. 移动端友好专项（2026-12-18）

背景：GitHub Pages 部署后在手机上查看效果不佳（表格列被压缩、知识图谱仅显示局部且触摸滚动体验差、部分组件字号偏小）。现将“手机端显示友好”提升为硬性验收要求并完成修复：

- [x] 文档声明：`README.md`、`PLAN.md`、`deploy/README.md` 明确移动端友好要求与验收清单
- [x] 全局移动端样式（`custom.css`）：字号/间距分级、行内代码换行、表格最小列宽 + 横向滑动、代码块触屏滚动；480px 以下输入框字号 16px 防止 iOS 自动放大
- [x] 知识图谱（`KnowledgeGraph.vue`）：移除 `touch-action: none` 对页面滚动的劫持，改为原生横向滑动 + 点按跳转；移动端放大图谱最小宽度与节点字号；补充缩放/重置触控尺寸与移动端操作提示
- [x] 组件适配：`HomeLanding` 数据卡改 2×2 网格；`ArchStack`、`CommCompare`、`BuildFlow`、`ExecPipeline`、`ConceptIndex`、`GlossaryTable`、`OfficialIndex` 在窄屏提高字号与点按目标高度，搜索结果与输入框更易操作
- [x] 拓扑页说明补充手机端操作方式（左右滑动、点按节点、使用下方概念索引列表）
- [x] 修正子路径部署下 `favicon` 未带 `BASE_PATH` 的问题（`config.mts`）
- [x] 验证：`npm run build` 通过；本地静态服务 + Firefox 无头截图复核 390px 视口下首页、概念页、QoS/架构表格页、知识图谱、概念索引、术语表与官方索引页

---

## 13. 标签推送自动部署修复（2026-12-19）

问题：推送标签 `v1.0.1` 后 `Build` 成功，但 `Deploy to GitHub Pages` 的部署作业被 `github-pages` 环境保护规则拒绝：`Tag "v1.0.1" is not allowed to deploy to github-pages due to environment protection rules.`（规则只允许默认分支部署）。

修复方案：拆分为两个 workflow，保持“推送 `v*` 标签自动部署”的使用方式，同时不绕过 Pages 环境保护规则：

- [x] `.github/workflows/build.yml`（`Build Site`）：`push: tags: ['v*']` 与 `workflow_dispatch` 触发，构建并上传 `site-dist` 产物
- [x] `.github/workflows/deploy.yml`（`Deploy to GitHub Pages`）：`workflow_run` 监听 `Build Site` 成功后触发，在默认分支上下文下载产物并交由 `upload-pages-artifact` / `deploy-pages` 部署
- [x] 说明：`workflow_run` 在默认分支上下文中运行，因此部署作业满足 `github-pages` 环境“仅允许默认分支”的保护规则，同时仍由标签构建产物驱动
- [x] 更新 `README.md`、`deploy/README.md` 与版本号至 `1.0.2`
- [x] 已验证：推送 `v1.0.2` 标签后 `Build Site`（success）→ `Deploy to GitHub Pages`（`workflow_run` / `main`，success）自动完成，线上 favicon 与样式资源已更新


---

## 14. RViz 可视化内容补充（2026-12-19）

按“不超出官方文档范围”原则，依据 ROS 2 Jazzy 官方 `Tutorials/Intermediate/RViz` 系列教程补充日常常用的 RViz 内容：

- [x] 新增概念页 `docs/concepts/tools/rviz.md`：启动与界面（Displays、Display Status、Views、Time、Tools）、Fixed Frame 与 Target Frame、常用 Display 及数据来源、`visualization_msgs/msg/Marker` 字段/类型、C++ 最小发布示例与常见误区；自定义 Display/Panel 仅保留官方教程入口
- [x] `docs/concepts/tools/debugging.md` 的 RViz2 小节改为摘要并链接到独立页面
- [x] 知识拓扑新增 `rviz` 节点（`工具与数据` 分类，前置 `tf2` 与 `topic`）：现为 **24 概念 / 46 依赖边 / 4 分类 × 6 概念**，自动分层仍为 6 层
- [x] 同步侧边栏、概念总览、首页计数（24 概念 / 35 篇系统文档）、学习路线阶段 4 与路线③作业
- [x] 术语表新增 `Display`、`Fixed Frame`、`Marker`、`MarkerArray` 并将 `RViz2` 指向新页面（71 条）；官方文档索引补充 RViz User Guide、Marker 三个教程与自定义 Display/Panel（79 条）
- [x] 验证：`npm run build` 通过（0 死链）；37 个路由全部生成；390px 移动端页面与知识图谱截图复核


---

## 15. P1 进阶内容补充（2026-12-19）

按官方 Jazzy 文档范围完成 P1 各项学习内容，均补充到对应概念页/进阶小节：

- [x] **Pluginlib**：新增 `docs/concepts/engineering/pluginlib.md`（基类、`PLUGINLIB_EXPORT_CLASS`、插件声明 XML、CMake 导出、`ClassLoader`、`ros2 plugin list` 与常见误区）；接入拓扑、侧边栏、概念索引与学习路线
- [x] **Fast DDS 配置 / DDS 调优**：`docs/concepts/engineering/rmw-dds.md` 增加 XML profiles、环境变量、同步/异步发布、partitions 与 DDS tuning（WiFi IP 分片、序列化、Cyclone/Connext 缓冲）
- [x] **rosbag2 C++ API**：`docs/concepts/tools/rosbag.md` 增加 `rosbag2_cpp::Writer` 节点内录制与 `ReaderWriterFactory` / `rclcpp::Serialization` 读取示例
- [x] **tf2 进阶**：`docs/concepts/tools/tf2.md` 增加时间旅行与高级 `lookupTransform`、`tf2_ros::MessageFilter`、四元数基础与 `tf2_echo` / `tf2_monitor` / `view_frames` 调试流程
- [x] **Composition 零拷贝**：`docs/concepts/runtime/composition.md` 增加 RMW loaned messages、`borrow_loaned_message()`、RMW 支持状态与 `ROS_DISABLE_LOANED_MESSAGES`
- [x] **Launch 进阶**：`docs/concepts/runtime/launch.md` 增加 YAML launch 写法、Substitutions/条件判断、Event Handlers 与大型项目组织方式
- [x] 同步计数：概念 **25**（6/6/6/7） / 依赖边 **48** / 6 层 / 官方索引 **91** 条 / 术语 **72** 条；侧边栏、概念总览、拓扑页、首页（25 概念 / 36 篇系统文档）与 README 已更新
- [x] 验证：`npm run build` 通过（0 死链）；路由与移动端截图复核
