---
title: 架构总览
description: 从分层软件栈、通信面、执行面与工程面建立 ROS 2 Jazzy 的整体心智模型。
---

# 架构总览：先把 ROS 2 看成一个整体

<p class="lead">官方文档把节点、话题、QoS、Executor、Launch 等概念分散在不同章节里。这一章先把它们放回同一张架构图：ROS 2 是一个由<strong>通信中间件、执行框架与工程体系</strong>组成的分布式机器人软件框架。</p>

<ArchStack />

## 一分钟版本

如果只记住三句话：

1. **通信靠 DDS/RTPS，而不是中心节点**：节点启动后自动发现同一 Domain 内的伙伴；发布者与订阅者能否通信，由名称、类型与 **QoS 兼容性** 共同决定。
2. **回调靠 Executor 调度**：`rclcpp::spin` 背后是 Executor 在等待集上收取事件，再按回调组约束分发给线程池。
3. **工程靠 package + colcon + launch 组织**：代码以包为单位、以工作空间叠加构建，再由 Launch 在部署期决定进程布局与参数。

## 六层软件栈：每层只解决一类问题

| 层次 | 关键组件 | 解决什么问题 | 对 C++ 开发者的意义 |
| --- | --- | --- | --- |
| 应用层 | Node、Component、Lifecycle Node | 业务逻辑、驱动、算法与编排 | 你写的代码主要在这一层 |
| 客户端库层 | `rclcpp`（C++）、`rclpy` 等 | 提供语言惯用的 ROS API | 日常直接调用的接口 |
| 公共核心层 | `rcl`、`rosidl`、`rcutils` | 跨语言一致的 ROS 逻辑、接口代码生成、日志等公共工具 | 消息头文件、参数与名称规则来自这里 |
| 中间件抽象层 | `rmw` | 隔离上层与具体中间件实现 | 切换 DDS 厂商不改变业务代码 |
| 中间件实现层 | `rmw_fastrtps_cpp`、`rmw_cyclonedds_cpp` 等 | 发现、序列化、传输与 QoS 落地 | 通过 `RMW_IMPLEMENTATION` 选择 |
| 操作系统与网络 | Linux / Windows / RTOS、UDP、共享内存 | 线程、网络与进程基础能力 | 影响实时性、端口与多机通信 |

> **关键直觉**：业务代码只依赖客户端库 API；中间件被 `rmw` 挡在最底层。这正是同一个 `rclcpp` 节点可以在 Fast DDS、Cyclone DDS 之间切换的原因。

## 三条主线

### 1. 通信面：计算图与 DDS

节点是计算图上的点，话题、服务、动作与参数是边。发布/订阅用于连续数据流，服务用于快速的一问一答，动作用于可反馈、可取消的长任务，参数则是绑定在节点上的配置与参数服务。

- 详细展开：[通信架构](/architecture/communication)
- 深入概念：[话题](/concepts/basics/topics)、[服务](/concepts/basics/services)、[动作](/concepts/basics/actions)、[QoS](/concepts/runtime/qos)

### 2. 执行面：回调、Executor 与部署形态

节点本身只是回调的容器；真正让回调运行的是 Executor。单线程、多线程与静态单线程 Executor 决定并发模型；回调组决定哪些回调可以并行；组合（Composition）允许把多个组件加载进同一个进程容器，从而降低开销并支持进程内零拷贝。

- 详细展开：[执行模型](/architecture/execution)
- 深入概念：[执行器与回调组](/concepts/runtime/executors)、[组合与组件](/concepts/runtime/composition)、[生命周期节点](/concepts/runtime/lifecycle)

### 3. 工程面：包、构建与部署

C++ 代码以 `ament_cmake` 包组织，`package.xml` 声明依赖与元数据，`colcon` 按依赖拓扑构建整个工作空间，`setup.bash` 把安装空间叠加到当前环境；Launch 再把这些可执行文件、参数与命名空间编排成一套系统。

- 详细展开：[工程与构建架构](/architecture/engineering)
- 深入概念：[功能包与工作空间](/concepts/engineering/packages-workspace)、[构建系统](/concepts/engineering/build-system)、[Launch 启动系统](/concepts/runtime/launch)

## 六个值得记住的设计决策

| 设计决策 | 带来的能力 | 代价 / 注意点 |
| --- | --- | --- |
| 基于 DDS/RTPS 的去中心化发现 | 无单点 master，节点可自由上下线、跨机通信 | 发现流量、Domain ID 与端口规划需要理解 |
| 公共核心 `rcl` + 语言绑定 | 多语言行为一致，C++/Python 节点可直接互通 | 语言相关部分（如线程模型）仍由各客户端库实现 |
| 丰富且可组合的 QoS | 可模拟 TCP 可靠传输，也可做尽力而为的低延迟传输 | 收发双方 QoS 不兼容时**不会报错，只会连不上** |
| `rosidl` 强类型接口与代码生成 | 跨语言数据结构一致，编译期检查字段类型 | 新增/修改接口需要重新构建依赖包 |
| 统一节点 API + 组件化部署 | 同一份代码既可是独立进程，也可装进容器共享进程 | 组件构造函数不能阻塞，需注意线程与执行器模型 |
| 内建安全与可观测性 | DDS-Security、`/rosout`、topic statistics、tracing | 安全默认关闭，需要证书与配置；观测有额外开销 |

## 与 ROS 1 的关键差异

- **发现机制**：ROS 1 依赖中心化的 `roscore`/master；ROS 2 使用 DDS 分布式发现。
- **传输与 QoS**：ROS 1 主要基于 TCPROS；ROS 2 基于 DDS/RTPS（通常走 UDP），提供 Reliability、Durability、Deadline 等 QoS 策略。
- **节点形态**：ROS 1 的 node 与 nodelet 是两套 API；ROS 2 用统一的 Component API，部署时再决定是否组合。
- **参数模型**：ROS 2 参数绑定到节点，需要声明与类型约束，并通过参数服务访问。

## 接下来怎么读

1. 想先补概念：前往 [核心概念总览](/concepts/)，或直接打开 [知识拓扑图](/topology/) 按依赖关系学习。
2. 想按顺序系统学：跟随 [学习路线](/topology/roadmap)。
3. 想查官方原文：使用 [官方文档全景索引](/topology/official-index)，每条都对应到 Jazzy 官方链接与本站页面。
