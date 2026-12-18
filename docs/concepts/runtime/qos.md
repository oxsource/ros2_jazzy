---
title: QoS 服务质量
description: QoS 是决定 ROS 2 通信可靠性与时机的策略组合；掌握核心策略、Request vs Offered 兼容矩阵与常见 profile。
---

# QoS 服务质量

> **一句话理解**：QoS 是一组通信策略的组合（可靠性、持久性、历史深度、时限等）；发布者“提供”的能力必须不弱于订阅者“请求”的要求，连接才能建立。

## 为什么需要它

ROS 1 的传输主要是 TCPROS，几乎所有场景都是“可靠传输”。但机器人场景差异很大：

- 摄像头、激光雷达数据：宁可丢一两帧，也要拿到**最新**数据，不想因重传造成延迟；
- 控制指令、地图、配置：必须**可靠送达**，不能丢；
- 新订阅者上线时想立刻拿到最后一条静态地图：需要**历史样本保留**（类似 ROS 1 的 latched topic）；
- 实时系统需要监控消息是否在 **deadline** 内到达、发布者是否存活。

ROS 2 把这些需求抽象成 QoS 策略，让你按场景在可靠性与时延之间做权衡。

## 核心机制

### 核心策略

| 策略 | 取值 | 含义 |
| --- | --- | --- |
| **History** | Keep last / Keep all | 历史样本保存方式：只保留最近 N 条，或全部保留（受中间件资源限制） |
| **Depth** | 队列大小 N | 仅当 History 为 Keep last 时生效：保留最近 N 条样本 |
| **Reliability** | Best effort / Reliable | 尽力发送可能丢样；Reliable 保证送达并在需要时重试 |
| **Durability** | Volatile / Transient local | Volatile 不为迟到订阅者保留样本；Transient local 由发布者保留样本供后加入的订阅者获取 |
| **Deadline** | Duration | 期望相邻两条消息之间的最大间隔 |
| **Lifespan** | Duration | 消息从发布到被接收的最大有效时间，过期消息被丢弃 |
| **Liveliness** | Automatic / Manual by topic | Automatic：任一发布者发消息即续期；Manual：发布者需显式声明存活 |
| **Lease Duration** | Duration | 发布者必须证明存活的租约时长，超时视为失去活跃性 |

> 对于非时长策略，可以设为 `system default`（使用底层中间件默认值）；对于时长类策略，`default` 通常被中间件解释为无限长。

### 预定义 profile

ROS 2 提供了几组常用组合，避免每次都逐项配置：

| Profile | History / Depth | Reliability | Durability | 说明 |
| --- | --- | --- | --- | --- |
| **默认**（发布者/订阅者） | Keep last 10 | Reliable | Volatile | 行为接近 ROS 1 默认；一般节点默认使用 |
| **Sensor data**（`rclcpp::SensorDataQoS()`） | Keep last 5 | Best effort | Volatile | 追求及时拿到最新样本，允许丢样 |
| **Services** | Keep last 10 | Reliable | Volatile | 服务需要可靠；Volatile 避免服务端重启后处理过期请求 |
| **Parameters** | Keep last 1000 | Reliable | Volatile | 大深度避免参数请求丢失 |
| **System default** | 由 RMW 实现决定 | 由 RMW 决定 | 由 RMW 决定 | 不同中间件可能不同 |

### Request vs Offered 兼容性

连接是否建立按 **订阅者请求（Request） vs 发布者提供（Offered）** 判定：订阅者请求的是它能接受的**最低质量**，发布者提供的是它能给出的**最高质量**；只有请求的每一项都不比提供的更严格，连接才建立。多个订阅者可以以不同 QoS 连接同一个发布者。

**Reliability 兼容性：**

| 发布者提供 | 订阅者请求 | 是否兼容 |
| --- | --- | --- |
| Best effort | Best effort | ✅ |
| Best effort | Reliable | ❌ |
| Reliable | Best effort | ✅ |
| Reliable | Reliable | ✅ |

**Durability 兼容性：**

| 发布者提供 | 订阅者请求 | 是否兼容 | 结果 |
| --- | --- | --- | --- |
| Volatile | Volatile | ✅ | 只收到新消息 |
| Volatile | Transient local | ❌ | 不通信 |
| Transient local | Volatile | ✅ | 只收到新消息 |
| Transient local | Transient local | ✅ | 新消息 + 保留的历史消息 |

其他策略（Deadline、Liveliness、Lease Duration）也遵循“请求不得比提供更严格”的原则，并且**所有影响兼容性的策略必须全部兼容**，任何一项不满足都不会建立连接。要实现类似 latched 的效果，发布者与订阅者必须**同时**使用 `Transient local`。

### QoS 事件与匹配事件

除了兼容性表，部分 QoS 还支持事件回调，让节点感知异常：

- **发布者侧**：Offered deadline missed、Liveliness lost、Offered incompatible QoS（发现有订阅者 QoS 不兼容）。
- **订阅者侧**：Requested deadline missed、Liveliness changed、Requested incompatible QoS。
- **匹配事件（matched events）**：发布者或订阅者发现/断开一个兼容对端时触发，可用于诊断连接状态。

## C++ 中设置 QoS

```cpp
#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"
#include "sensor_msgs/msg/laser_scan.hpp"

// 1) 自定义 QoS：KeepLast(1) + Reliable + Transient local（类似 latched）
rclcpp::QoS latched_qos(rclcpp::KeepLast(1));
latched_qos.reliable().transient_local();
auto map_pub = node->create_publisher<std_msgs::msg::String>("map_info", latched_qos);
auto map_sub = node->create_subscription<std_msgs::msg::String>(
  "map_info", latched_qos,
  [](const std_msgs::msg::String::SharedPtr msg) { /* ... */ });

// 2) 传感器数据：Best effort + KeepLast(5) + Volatile
auto scan_sub = node->create_subscription<sensor_msgs::msg::LaserScan>(
  "scan", rclcpp::SensorDataQoS(),
  [](const sensor_msgs::msg::LaserScan::SharedPtr scan) { /* ... */ });

// 3) 显式逐项配置
rclcpp::QoS custom_qos(rclcpp::KeepLast(10));
custom_qos.best_effort().durability_volatile();
auto cmd_pub = node->create_publisher<std_msgs::msg::String>("cmd", custom_qos);
```

要点：

- `create_publisher<T>("topic", 10)` 的 `10` 本质上是 `KeepLast(10)` + 默认 Reliability/ Durability（Reliable / Volatile）。
- 发布者与订阅者要针对场景选择匹配的 QoS；订阅读传感器数据时如果还用默认 Reliable，而发布者用 `SensorDataQoS()`（Best Effort），就会**连不上**。
- `rosbag2` 录制/回放时默认使用自己的 QoS，可能无法匹配 Best Effort 话题；可用 `--qos-profile-overrides-path` 覆盖（见 [rosbag2](/concepts/tools/rosbag)）。

## 用 CLI 检查 QoS

```bash
# 查看某话题上每个发布者/订阅者的 QoS 配置与兼容性
ros2 topic info /chatter --verbose
```

输出会列出每个端点的 Reliability、Durability、History 等取值；当看到发布者与订阅者配置不同且数目不匹配时，优先怀疑 QoS 不兼容。

## 常见误区

::: warning QoS 使用中的高频坑
- **“QoS 不兼容会报错”**：默认不会。节点照常运行，消息就是收不到；必须用 `ros2 topic info --verbose` 或 QoS 事件排查。
- **只改一边的 Durability**：想让迟到订阅者拿到历史数据，必须收发双方都设为 `Transient local`，且发布者要有合适的历史深度。
- **对传感器数据用默认 Reliable**：在丢包网络下会造成重传与延迟；若发布者用 SensorData 风格的 Best Effort，也会直接连不上。
- **把 Queue size 当成无限缓冲**：队列写满时按 KeepLast 丢弃最旧样本；处理不及时会丢数据。
- **忽略中间件差异**：不同 DDS 厂商对 Deadline / Liveliness 等策略的支持细节可能不同；跨厂商部署要验证。
- **以为 `Reliable` 就绝不会丢消息**：Reliable 是在 QoS 与资源限制内重传；历史深度、内存资源与超时仍会影响结果。
:::

## 与周边概念的关系

- **前置**：[话题 Topic](/concepts/basics/topics) · [服务 Service](/concepts/basics/services)
- **后续**：[调试与可视化](/concepts/tools/debugging)（topic statistics） · [rosbag2](/concepts/tools/rosbag)（QoS 覆盖） · [实时性与确定性](/concepts/engineering/realtime)
- **架构**：[通信架构](/architecture/communication)（发现与连接条件）

## 官方文档

- [Quality of Service settings](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html)
- [Quality of Service (Demo)](https://docs.ros.org/en/jazzy/Tutorials/Demos/Quality-of-Service.html)
- [rmw qos_profiles.h (Jazzy)](https://github.com/ros2/rmw/blob/jazzy/rmw/include/rmw/qos_profiles.h)
