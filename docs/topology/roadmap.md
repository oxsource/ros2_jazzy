---
title: 学习路线
description: 面向 C++ 开发者的 ROS 2 Jazzy 分阶段学习路线：C++ 应用开发、系统集成与部署、算法与调试三条路径。
---

# 学习路线

<p class="lead">知识拓扑图告诉你概念之间的依赖关系，这一页把依赖变成<strong>可执行的阶段计划</strong>：每个阶段给出目标、必读页面与动手练习。三条路线共享前两个阶段，之后按目标分流。</p>

## 先选一条主线

| 路线 | 适合谁 | 重点 | 最终产出 |
| --- | --- | --- | --- |
| **① C++ 应用开发（推荐主线）** | 写节点、算法封装、业务功能的 C++ 开发者 | 通信模型、rclcpp、执行器、Launch、组件、构建 | 一个多节点、可组合、可配置、可 launch 的 C++ 功能包 |
| **② 系统集成与部署** | 负责把多个模块跑稳、上线、隔离与安全的人 | 发现/Domain、QoS、Launch、Composition、RMW、SROS2、实时性 | 一套可重复部署的多节点系统方案与排障手册 |
| **③ 算法与调试** | 做感知/规划/控制并需要定位问题的人 | 话题数据、tf2、rosbag2、topic statistics、日志、实时性 | 能复现问题、量化延迟并用数据验证改进 |

> 不确定选哪条？先走 **① C++ 应用开发** 的前 4 个阶段，再按工作需要补充 ② 或 ③。

## 阶段 0：把环境跑起来

**目标**：在 Ubuntu 24.04（Jazzy Tier 1）上安装并验证 ROS 2，能用 CLI 观察系统。

| 必读 | 动手练习 |
| --- | --- |
| [官方安装指南](https://docs.ros.org/en/jazzy/Installation.html) · [ros2 CLI 工具链](/concepts/tools/cli) | 安装后开两个终端运行 talker/listener，用 `ros2 node list`、`ros2 topic echo` 验证 |

```bash
source /opt/ros/jazzy/setup.bash
ros2 run demo_nodes_cpp talker
# 另一个终端
ros2 run demo_nodes_cpp listener
ros2 topic list -t
```

**过关标准**：能解释为什么 `talker` 和 `listener` 不需要手动指定对方地址；知道 `echo $ROS_DOMAIN_ID` 的作用。

## 阶段 1：计算图与基础通信

**目标**：建立“节点 + 接口 + 话题/服务/动作/参数”的计算图直觉，能读懂并修改最小 C++ 节点。

| 顺序 | 必读页面 | 动手练习 |
| --- | --- | --- |
| 1 | [节点 Node](/concepts/basics/nodes) | 写一个带定时器的节点，用 `__ns` 重映射命名空间，观察 `/robot1/...` 名称变化 |
| 2 | [接口与消息 Interfaces](/concepts/basics/interfaces) | 创建一个 `my_interfaces` 包，定义一条 `.msg` 和一条 `.srv`，用 `ros2 interface show` 验证 |
| 3 | [话题 Topic](/concepts/basics/topics) | 实现 C++ 发布者与订阅者，用 `ros2 topic hz`、`echo`、`info --verbose` 检查 |
| 4 | [服务 Service](/concepts/basics/services) | 实现 `AddTwoInts` 服务端与异步客户端，用 `ros2 service call` 调用 |
| 5 | [动作 Action](/concepts/basics/actions) | 实现 Fibonacci 动作服务端，用 `ros2 action send_goal ... --feedback` 测试并尝试取消 |
| 6 | [参数 Parameter](/concepts/basics/parameters) | 给节点加 `max_speed` 参数与 set 校验回调，通过 YAML 与 `ros2 param set` 修改 |

**过关标准**：能不看文档说出话题、服务、动作的选型边界；能解释为什么服务回调里不应该做长任务。

## 阶段 2：运行机制

**目标**：从“能写节点”升级到“知道节点怎么被发现、怎么被调度、怎么被编排”。

| 顺序 | 必读页面 | 动手练习 |
| --- | --- | --- |
| 1 | [发现与 Domain ID](/concepts/runtime/discovery-domain) | 用两个不同 `ROS_DOMAIN_ID` 启动 talker/listener 验证互不可见；再切回同域观察 |
| 2 | [QoS](/concepts/runtime/qos) | 写一个 `Best Effort` 发布者 + 默认 Reliable 订阅者复现“连不上”，再用 `ros2 topic info --verbose` 定位；对比 `Transient Local` 的 latched 效果 |
| 3 | [执行器与回调组](/concepts/runtime/executors) | 用慢回调阻塞默认互斥组，然后用独立回调组 + `MultiThreadedExecutor` 解决，观察定时器是否恢复 |
| 4 | [Launch 启动系统](/concepts/runtime/launch) | 写一个 XML 或 Python launch 文件同时启动两个节点，设置命名空间、参数与重映射 |
| 5 | [组合与组件](/concepts/runtime/composition) | 把发布者改写为 Component，加载进 `component_container`，用 `ros2 component list` 查看 |
| 6 | [生命周期节点](/concepts/runtime/lifecycle) | 把发布者改为 `LifecycleNode`，用 `ros2 lifecycle set` 完成 configure → activate → deactivate → cleanup |

**过关标准**：遇到“收不到消息”能按 Domain → 名称 → 类型 → QoS → 网络的顺序排查；能解释回调死锁的原因。

## 阶段 3：工程化与中间件

**目标**：能独立组织 C++ 包、编写规范的 `package.xml`/`CMakeLists.txt`，理解客户端库分层与中间件可替换性。

| 顺序 | 必读页面 | 动手练习 |
| --- | --- | --- |
| 1 | [功能包与工作空间](/concepts/engineering/packages-workspace) | 从零创建工作空间与 `ament_cmake` 包，理解 `src/build/install/log` 与 overlay |
| 2 | [构建系统](/concepts/engineering/build-system) | 写一份完整 `CMakeLists.txt`：可执行文件、库、接口、launch/config 安装、ament_lint |
| 3 | [插件 Pluginlib](/concepts/engineering/pluginlib) | 定义基类与两个实现插件，用 `PLUGINLIB_EXPORT_CLASS` 导出并通过 `ClassLoader` 加载 |
| 4 | [客户端库分层](/concepts/engineering/client-libraries) | 画出 `rclcpp → rcl → rmw → DDS` 调用链，解释 `rcl` 做了哪些与语言无关的事 |
| 5 | [RMW 与 DDS](/concepts/engineering/rmw-dds) | 切换 `RMW_IMPLEMENTATION` 运行同一组节点，用 `ros2 doctor --report` 查看差异 |
| 6 | [SROS2 安全](/concepts/engineering/security) | 创建 keystore 与两个 enclave，启用 `Enforce` 后运行 talker/listener |
| 7 | [实时性与确定性](/concepts/engineering/realtime) | 检查自己的节点回调里是否有分配、日志、锁；设计一条隔离的实时回调路径 |

**过关标准**：能解释 `ros2 run my_pkg my_node` 背后从源码到可执行文件的完整路径；能评估更换 DDS 厂商的影响。

## 阶段 4：调试、数据与可视化

**目标**：形成“观察 → 复现 → 量化 → 修复”的调试闭环。

| 顺序 | 必读页面 | 动手练习 |
| --- | --- | --- |
| 1 | [ros2 CLI 工具链](/concepts/tools/cli) | 完整跑一遍 CLI 排障流程；熟悉 `ros2 daemon`、`ros2 doctor` |
| 2 | [日志系统](/concepts/tools/logging) | 用 `--log-level node:=DEBUG`、`_THROTTLE`、`_ONCE` 控制输出并观察 `/rosout` |
| 3 | [rosbag2](/concepts/tools/rosbag) | 录制 talker 话题并回放；尝试 `--rate 0.5`、`--loop` 与 QoS 覆盖文件 |
| 4 | [tf2 坐标变换](/concepts/tools/tf2) | 写一个动态广播者与监听者，用 `lookupTransform` 查询变换；故意写错 frame 观察异常 |
| 5 | [RViz 可视化](/concepts/tools/rviz) | 启动 RViz 设置 Fixed Frame 与 TF/Marker Display；编写一个每秒发布 CUBE Marker 的节点并观察显示 |
| 6 | [调试与可视化](/concepts/tools/debugging) | 用 `rqt_graph` 看计算图、用 `rqt_console` 过滤日志、开启 topic statistics 观察统计值 |

**过关标准**：能把一次复现步骤写成“录包 → 回放 → 对比 → 修复验证”的闭环记录。

## 阶段 5：三条路线的项目作业

### 路线 ① C++ 应用开发

完成一个 `mini_robot` 工程，至少包含：

- [ ] `mini_interfaces` 接口包（1 条 `.msg`、1 条 `.srv`、1 条 `.action`）
- [ ] 传感器模拟节点（定时器发布话题）+ 控制器节点（订阅话题、提供服务）
- [ ] 一个长任务动作服务端与客户端（支持反馈与取消）
- [ ] 参数：频率、速度上限等可通过 YAML 配置并做 set 校验
- [ ] 一个自定义节点改写为 Component，可被 `component_container` 加载
- [ ] 写一个插件基类与实现，导出插件声明并用 `ClassLoader` 动态加载
- [ ] launch 文件一键启动全部节点，带命名空间与参数文件
- [ ] README 说明构建、运行与验证命令

### 路线 ② 系统集成与部署

围绕上面的工程补充：

- [ ] 多实例隔离：用命名空间 + 不同 `ROS_DOMAIN_ID` 运行两套系统
- [ ] QoS 设计表：为每个话题写明 Reliability / Durability / Depth 及理由
- [ ] 进程布局决策：哪些组件独立进程、哪些放进 `_mt` / `_isolated` 容器
- [ ] 启用 SROS2 `Enforce` 为关键节点配置最小权限
- [ ] 构建/启动脚本固定 `RMW_IMPLEMENTATION`，并做 `ros2 doctor --report` 检查
- [ ] 生成一份排障清单（Domain → 名称 → 类型 → QoS → 网络 → RMW）

### 路线 ③ 算法与调试

- [ ] 用 `rosbag2` 录制一段包含多个传感器话题的数据包
- [ ] 回放并用 `tf2` 做一次跨坐标系数据变换
- [ ] 用 RViz2 查看 TF 树与 Marker 可视化，并用 C++ 发布自定义 Marker 调试数据
- [ ] 开启 topic statistics，记录消息年龄与周期的均值/最大值
- [ ] 用日志 `_THROTTLE`/级别控制降低热点路径开销
- [ ] 用 RQt/`ros2 topic hz` 对比优化前后指标，写一份简短的性能分析

## 回到知识地图

- 想看概念依赖：打开 [知识拓扑图](/topology/)
- 想查官方原文：使用 [官方文档全景索引](/topology/official-index)
- 想抄模板：查看 [C++ 开发速查卡](/topology/cheatsheet)
- 遇到术语：查 [术语速查表](/topology/glossary)
