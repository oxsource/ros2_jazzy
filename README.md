# ROS 2 Jazzy 中文学习手册

面向 **C++ 开发者** 的 ROS 2 Jazzy 中文学习站点：不从逐段翻译出发，而是把官方文档中散落的架构、概念与工具重新组织成“**架构设计 → 核心概念 → 知识目录拓扑索引**”三大部分。

**在线站点**：<https://oxsource.github.io/ros2_jazzy/>

- 目标入口：[ROS 2 Jazzy Documentation](https://docs.ros.org/en/jazzy/index.html)
- 事实来源：`ros2/ros2_documentation` 仓库 `jazzy` 分支
- 技术栈：VitePress 1.6 + Vue 3 + 手写 SVG/CSS 图示，无后端，构建产物为纯静态站点
- **移动端友好是硬性要求**：手机（360–430px）可正常阅读与操作，无页面级横向溢出；正文与组件字号可读，表格与代码块支持横向滑动；知识图谱在手机端支持左右滑动与点按跳转，并以概念索引列表作为补充入口
- 当前阶段：**M3 完成（交付）**（M1/M2 已验收，M3 部署示例与最终验收已完成，详见 [`PLAN.md`](./PLAN.md)）

## 快速开始

环境要求：Node.js 18+（当前验证版本 Node 24）。

```bash
npm install        # 安装依赖
npm run dev        # 本地开发预览（默认 http://localhost:5173）
npm run build      # 构建静态站点到 docs/.vitepress/dist
npm run preview    # 本地预览构建产物
```

## 站点结构

```text
docs/
├── index.md                     # 首页（自定义落地页）
├── architecture/                # ① 架构设计（6 篇，全部完成）
│   ├── index.md                 #    架构总览
│   ├── software-stack.md        #    分层软件栈
│   ├── communication.md         #    通信架构
│   ├── execution.md             #    执行模型
│   ├── engineering.md           #    工程与构建架构
│   └── security-realtime.md     #    安全、可观测性与实时性
├── concepts/                    # ② 核心概念（25 篇正文 + 总览）
│   ├── index.md                 #    概念总览 + 交互对比 + 可筛选索引
│   ├── basics/                  #    基础通信 6 篇
│   ├── runtime/                 #    运行机制 6 篇
│   ├── tools/                   #    工具与数据 6 篇
│   └── engineering/             #    工程与进阶 7 篇
├── topology/                    # ③ 知识目录拓扑索引（5 篇）
│   ├── index.md                 #    交互式知识拓扑图 + 概念索引
│   ├── roadmap.md               #    学习路线（三条路线 × 6 个阶段）
│   ├── official-index.md        #    官方文档全景索引（91 条）
│   ├── glossary.md              #    中英术语速查表（72 条）
│   └── cheatsheet.md            #    C++ 开发速查卡
└── .vitepress/
    ├── config.mts               # 导航 / 侧边栏 / 本地搜索 / 构建配置
    ├── data/                    # 单一数据源：拓扑、官方索引、术语
    │   ├── topology.ts
    │   ├── official-index.ts
    │   └── glossary.ts
    └── theme/
        ├── index.ts
        ├── custom.css
        └── components/          # 10 个交互组件（见下）
```

## 交互组件

| 组件 | 用途 |
| --- | --- |
| `HomeLanding` | 首页落地页 |
| `ArchStack` | 六层架构栈交互图（首页 / 架构总览 / 分层软件栈） |
| `CommCompare` | Topic / Service / Action 对比卡片 |
| `ExecPipeline` | 中间件队列 → WaitSet → Executor → 回调组 → 回调 |
| `BuildFlow` | src → colcon → install → source → run/launch |
| `LifecycleStates` | 生命周期节点状态机 SVG |
| `KnowledgeGraph` | 25 概念 / 48 边交互式知识拓扑（筛选、搜索、悬停、拖拽、平移、缩放、跳转） |
| `ConceptIndex` | 按分类/关键词筛选的概念索引 |
| `GlossaryTable` | 中英术语搜索与字母分组 |
| `OfficialIndex` | 官方文档映射表（搜索、优先级、阶段筛选） |

## 内容约定

- **C++ 优先**：示例统一使用 C++17、`rclcpp`、`ament_cmake`、`colcon` 与 `ros2` CLI。
- **Python 边界**：不写 `rclpy` / Python 节点教程；仅保留 Launch 配置（含 `launch.py` 常见写法）与 CLI 命令。
- **概念页模板**：一句话理解 → 为什么需要 → 核心机制 → C++ / CLI 最小示例 → 常见误区 → 关系链接 → 官方原文。
- **准确性**：所有官方文档链接均指向 `https://docs.ros.org/en/jazzy/...`，路径已与 Jazzy 文档源码树逐条核对。
- **移动端友好**：所有页面与交互组件都必须通过手机视口检查（360–430px），不得出现页面级横向溢出；可横向滚动区域需有明确提示，触屏不得被画布劫持页面滚动。

## 移动端适配

- 文档表格在窄屏下保持可读的最小列宽并横向滚动，避免被压成单字换行；代码块与长行内代码可换行或横向滑动。
- 知识图谱在手机端放大节点绘制尺寸并支持原生横向滑动与点按跳转；顶部保留缩放/重置按钮，页面下方的**概念索引**提供等价列表入口。
- 组件在窄屏下采用单列布局，并提高辅助文字字号与点按目标高度；搜索/筛选输入框使用 16px 字号避免 iOS 聚焦时自动缩放。
- 部署后验证请按 [`deploy/README.md`](./deploy/README.md) 的验证清单，在手机宽度（375/390px）下逐项检查首页、概念页表格与知识图谱。

## 当前进度

### M1（已验收）
- [x] VitePress 脚手架、主题、暗色模式、本地搜索、导航与侧边栏
- [x] 首页、架构总览、概念索引、知识拓扑图、官方索引、术语表、数据层
- [x] 全部页面路由与占位页、交互验证

### M2（本次完成，待确认）
- [x] 架构设计 5 篇正文（分层软件栈、通信架构、执行模型、工程与构建架构、安全/可观测性/实时性）
- [x] 核心概念 23 篇正文（C++/CLI 示例、核心机制、易错点、关系与官方链接；后续补充 RViz、Pluginlib 等后共 25 篇）
- [x] 学习路线（3 条路线 × 阶段 0–5，含练习与项目作业）
- [x] C++ 开发速查卡（包结构、package.xml、CMakeLists、节点、QoS、服务、参数、组件、launch、命令与排障）
- [x] 新增 `CommCompare`、`ExecPipeline`、`BuildFlow`、`LifecycleStates` 图示组件
- [x] 清理占位页说明与 M1 阶段提示
- [x] 验证：构建通过；全站 36 个路由 200 且无控制台错误；内部链接 0 死链；官方链接路径与 Jazzy 文档源码树核对 0 缺失；移动端无页面级横向溢出；桌面/移动、亮/暗色截图走查通过

### M3（已完成）
- [x] 部署配置示例：GitHub Pages workflows（`.github/workflows/build.yml` 构建 + `.github/workflows/deploy.yml` 部署）、Nginx 配置（`deploy/nginx.conf`）、Docker 多阶段构建（`deploy/Dockerfile`）、部署指南（`deploy/README.md`）
- [x] `BASE_PATH` 子路径构建支持：已验证 `/ros2-jazzy/` 子路径部署下首页、导航、知识图谱跳转与侧边栏均正常
- [x] 最终验收：`npm run build` 通过；全站 36 个路由 200；内部链接 0 死链；移动端 36 个路由均无页面级横向溢出；知识拓扑交互与本地搜索复测通过
- [x] 移动端体验专项修复：声明移动端友好要求，优化手机端字号、表格横向滚动、搜索框防缩放、知识图谱原生滑动/点按与缩放提示，并修正子路径部署下的 favicon 路径
- [x] 交付文档与 PLAN 记录更新完成

### 内容补充（2026-12-19）
- [x] 新增 [RViz 可视化](./docs/concepts/tools/rviz.md) 概念页：RViz2 启动、Displays / Display Status、Fixed/Target Frame、Views、Tools 与 Time；常用 Display；`visualization_msgs/msg/Marker` 字段、类型、C++ 最小示例与常见误区；自定义 Display/Panel 官方入口
- [x] 新增 [插件 Pluginlib](./docs/concepts/engineering/pluginlib.md) 概念页：抽象基类、`PLUGINLIB_EXPORT_CLASS`、插件声明 XML、CMake 导出与 `pluginlib::ClassLoader` 动态加载
- [x] 补充 P1 进阶内容：Fast DDS XML profiles 与 DDS 调优（`rmw-dds`）、rosbag2 C++ Writer/Reader API（`rosbag`）、tf2 时间旅行 / `MessageFilter` / 四元数 / 调试工具（`tf2`）、进程内零拷贝与 RMW loaned messages（`composition`）、YAML launch / Substitutions / Event Handlers / 大型项目组织（`launch`）
- [x] 知识拓扑、概念索引、侧边栏、学习路线、术语表与官方文档索引同步纳入 RViz 与 Pluginlib（25 概念 / 48 边 / 91 条官方映射 / 72 条术语）

## 部署

站点为纯静态产物（`docs/.vitepress/dist`），支持三种部署方式，详见 [`deploy/README.md`](./deploy/README.md)：

```bash
# 1) 本地构建与预览
npm ci && npm run build && npm run preview

# 2) 子路径构建（如 GitHub Pages 项目仓库）
BASE_PATH=/ros2-jazzy/ npm run build

# 3) Docker + Nginx
docker build -f deploy/Dockerfile -t ros2-jazzy-handbook .
docker run --rm -p 8080:80 ros2-jazzy-handbook
```

- **GitHub Pages**：推送 `v*` 版本标签后由 `.github/workflows/build.yml` 自动构建、`.github/workflows/deploy.yml` 自动部署；首次需在仓库 Settings → Pages 将 Source 设为 GitHub Actions。
- **Nginx**：将 `docs/.vitepress/dist` 部署到 `/usr/share/nginx/html`，使用 `deploy/nginx.conf`（已处理 clean URLs 的 `try_files`、缓存、gzip 与基础安全响应头）。

## 说明

本站为原创中文学习整理，不是 ROS 2 官方翻译；ROS 2 文档版权归 Open Robotics / ROS 2 Project Contributors 所有。发现事实偏差时，请以每个页面底部链接的官方 Jazzy 文档为准。
