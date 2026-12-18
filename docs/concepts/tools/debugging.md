---
title: 调试与可视化
description: 使用 RQt、RViz2、topic statistics 与 ros2 doctor 等工具观察、诊断与可视化 ROS 2 系统。
---

# 调试与可视化

> **一句话理解**：调试 ROS 2 系统的核心不是猜，而是**观察**：用 `ros2` CLI 看计算图，用 RQt 看日志/参数/关系，用 topic statistics 看时延，用 RViz2 看空间数据，用 `ros2 doctor` 看环境健康。

## 为什么需要它

分布式系统的故障往往不在单行代码里，而在“连接与时机”：

- 节点都在跑，但话题没有连上；
- 连上了，但延迟高、频率低、消息丢失；
- 参数被改了但节点没生效；
- 坐标变换断了导致 RViz2 显示异常。

这些问题的共同点是：**需要从系统层面观测**。ROS 2 提供了一套互补的调试与可视化工具。

## 核心机制与工具地图

### RQt：插件式 GUI 调试框架

RQt 是一个基于 Qt 的 GUI 框架，所有工具以**可停靠插件**的形式存在，既可以运行在 `rqt` 主窗口里，也可以单独启动。官方文档说明其两个元包：

- `rqt`：核心基础设施；
- `rqt_common_plugins`：常用调试插件集合。

```bash
rqt                                  # 打开主窗口，从菜单选择任意插件
ros2 pkg list | grep rqt_            # 查看本机已安装的 rqt 插件包
ros2 run rqt_console rqt_console     # 单独运行日志控制台
```

常见调试插件（以本机已安装的 `rqt_*` 包为准）：

| 插件 | 用途 |
| --- | --- |
| `rqt_console` | 实时查看、过滤、按级别筛选日志 |
| `rqt_graph` | 可视化计算图：节点、话题以及发布/订阅关系 |
| `rqt_plot` | 绘制数值话题随时间变化的曲线 |
| `rqt_image_view` | 查看图像话题 |
| `rqt_bag` | 图形化查看与回放 rosbag |
| 其他 `rqt_*` 包 | 通过 `ros2 pkg list \| grep rqt_` 查看；也可用 Python 或 C++ 编写自己的插件 |

RQt 的优势在于统一的窗口管理、插件复用与生命周期钩子；对于 C++ 开发者，主要价值是“开箱即用的调试面板”，而不是必须自己写插件。

### Topic Statistics：量化消息流健康度

ROS 2 内置了订阅端的 topic statistics：

- 可测量的指标：
  - **Received message age**：消息从发布到被订阅者收到的延迟（需要 header 中有时间戳，单位毫秒）；
  - **Received message period**：相邻消息到达订阅者的时间间隔（单位毫秒）。
- 每项统计提供：平均值、最大值、最小值、标准差、样本数；在移动窗口内用常数时间与常数内存计算（`libstatistics_collector`，标准差用 Welford 在线算法）。
- 启用后，数据以 `statistics_msgs/msg/MetricsMessage` 发布到统计话题（默认 `/statistics`），发布周期默认 **1 秒**，该周期同时是样本收集窗口。
- **默认未启用**；需要针对某个订阅在订阅配置选项中开启（`rclcpp::SubscriptionOptions` 的 `topic_stats_options`）。
- 若消息没有 header 时间戳，相关统计值以 `NaN` 发布——这是有意设计，避免“没有信号”被误认为“没有问题”。

典型用法：怀疑某个感知话题延迟高或频率不稳定时，开启该订阅的 topic statistics，观察 `/statistics` 上的均值与标准差；也可先用 `ros2 topic hz /topic`、`ros2 topic bw /topic` 做快速对比。

> 在 Jazzy 中使用时，请确认所用订阅 API 与 `statistics_msgs` 相关依赖；不同客户端库与版本的支持程度以官方文档为准。

### RViz2：三维空间数据可视化

RViz2 是 ROS 2 生态中最常用的 3D 可视化工具（属于相关项目，而非 `ros2` 核心仓库），常用于：

- 显示机器人模型（URDF）与 TF 坐标系；
- 点云、激光扫描、图像、路径、代价地图、Marker 等；
- 检查 `Fixed Frame`、时间同步与传感器外参是否正确。

常见用法：

```bash
rviz2
ros2 run rviz2 rviz2 -d my_config.rviz
```

调试空间数据时，先把 `Fixed Frame` 设为正确的根坐标系（如 `map` 或 `odom`），确认 TF 树连通，再逐层添加 Display。

### ros2 doctor：环境与配置诊断

```bash
ros2 doctor                  # 检查平台、网络、RMW、环境变量等
ros2 doctor --report         # 输出完整诊断报告
ros2 wtf                     # doctor 的别名
```

`ros2 doctor` 可以快速发现：

- 缺少依赖或环境变量异常；
- 网络接口/组播问题；
- 多个 RMW 实现或配置冲突；
- 发行版与平台信息。

它检查的是通用环境与配置，不能替代对业务逻辑、QoS 与数据的分析。

### 其他常用手段

| 问题类型 | 首选工具 |
| --- | --- |
| 节点/话题/服务是否存在 | `ros2 node list`、`ros2 topic list -t`、`ros2 service list -t` |
| 通信为什么连不上 | `ros2 topic info <topic> --verbose`、[QoS](/concepts/runtime/qos) 兼容性检查 |
| 消息内容不对 | `ros2 topic echo`、`ros2 interface show`、`ros2 bag record` 复现 |
| 频率/带宽异常 | `ros2 topic hz`、`ros2 topic bw`、topic statistics |
| 日志刷屏/报错 | `rqt_console`、`--log-level`、[日志系统](/concepts/tools/logging) |
| 坐标变换异常 | `tf2_echo`、`view_frames`（`tf2_tools`）、RViz2 TF Display |
| 参数是否生效 | `ros2 param get`、`rqt` 参数插件、节点 post-set 回调日志 |
| 环境配置问题 | `ros2 doctor --report`、`ros2 daemon stop/start`、`ros2 multicast` |

## 常见误区

::: warning 调试工具使用中的高频坑
- **RQt 插件找不到**：插件在单独的 `rqt_*` 包中，需要安装对应包（如 `ros-jazzy-rqt-graph`）；先用 `ros2 pkg list | grep rqt_` 确认。
- **RViz2 显示异常就改代码**：先查 `Fixed Frame`、TF 树与时间戳（`use_sim_time`），很多“可视化 bug”是坐标或时间问题。
- **低估 topic statistics 的启用成本**：需在订阅端显式启用并依赖消息 header 时间戳；没有时间戳会得到 `NaN`。
- **用 `ros2 doctor` 代替应用级排查**：它只检查通用环境，不检查你的 QoS 配置是否与对端匹配。
- **只在一个终端里排查**：分布式问题往往源于是两个终端的环境（Domain、RMW、namespace）不一致，记得对比两端环境变量。
- **依赖可视化工具做实时判断**：RQt/RViz2 本身会带来负载，实时性分析要结合 topic statistics 与 tracing/日志数据。
:::

## 与周边概念的关系

- **前置**：[ros2 CLI 工具链](/concepts/tools/cli) · [QoS](/concepts/runtime/qos)
- **相关**：[日志系统](/concepts/tools/logging) · [rosbag2](/concepts/tools/rosbag) · [tf2 坐标变换](/concepts/tools/tf2)
- **架构**：[安全、可观测性与实时性](/architecture/security-realtime)

## 官方文档

- [About RQt](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-RQt.html)
- [About Topic Statistics](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Topic-Statistics.html)
- [Getting Started with ros2doctor](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Getting-Started-With-Ros2doctor.html)
- [RViz User Guide](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-User-Guide/RViz-User-Guide.html)
