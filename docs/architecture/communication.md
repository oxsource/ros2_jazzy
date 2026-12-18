---
title: 通信架构
description: 从计算图、发现、QoS、Domain ID 与接口定义四个角度理解 ROS 2 节点如何通信。
---

# 通信架构：计算图、发现与 QoS

<p class="lead">ROS 2 没有中心化的 master。每个节点启动后自行加入一个分布式计算图：靠 <strong>DDS 发现</strong> 找到同域伙伴，靠 <strong>名称、类型与 QoS 兼容性</strong> 决定是否建立连接。理解这张图，是排查“为什么收不到消息”的前提。</p>

<CommCompare />

## 计算图：节点与边

| 计算图实体 | 参与者 | 交互方式 | 典型用途 |
| --- | --- | --- | --- |
| [话题 Topic](/concepts/basics/topics) | 发布者 Publisher、订阅者 Subscription | 异步、单向、可多对多 | 传感器、里程计、状态、事件流 |
| [服务 Service](/concepts/basics/services) | 服务端 Server、客户端 Client | 同步请求 / 响应 | 查询配置、触发短计算 |
| [动作 Action](/concepts/basics/actions) | 动作服务端、动作客户端 | 目标 / 反馈 / 结果，可取消 | 导航、机械臂运动、长任务 |
| [参数 Parameter](/concepts/basics/parameters) | 节点自身 + 参数服务 | 服务式读写 | 节点运行时配置 |

节点内部可以同时拥有多个发布者、订阅者、服务端、客户端与动作实体；**连接是实体之间的事，不是进程之间的事**。同一个进程里的两个节点、不同机器上的两个节点，只要在同一个 Domain 且匹配，就能通信。

## 通信是如何建立的

以 C++ talker 发布 `/chatter`、另一个进程的 listener 订阅同一话题为例：

1. **启动并通告**：节点启动后通过中间件向网络通告自身及其实体（话题名、类型、QoS 等）。
2. **发现伙伴**：处于同一 `ROS_DOMAIN_ID` 的其他节点收到通告，并回复自身信息；发现过程由 DDS 自动完成，无需中心节点。
3. **匹配检查**：只有 **话题名（含命名空间）一致、消息类型一致、QoS 兼容** 时，发布者与订阅者才会建立连接。
4. **建立传输**：DDS 在匹配的端点之间传输数据；可靠传输通过重传保证，尽力而为则可能丢样。
5. **周期与离线通告**：节点周期性通告自身以发现后来者；下线时也会通告，连接随之拆除。

> `ros2 node list`、`ros2 topic list` 等 CLI 命令并不是直接扫描网络，而是查询本地后台 **ROS 2 daemon** 的计算图缓存。因此发现刚启动的节点可能需要一点时间，也可以用 `ros2 daemon stop` 后重试。

## 名称、命名空间与重映射

ROS 2 中的名称是分层的：

```text
/robot1/chassis/scan        ── 完整名称（FQN）
└─ 命名空间 /robot1/chassis
   └─ 节点名 /robot1/chassis/lidar_driver
```

- **命名空间（namespace）** 用来避免多机器人或多实例之间的名称冲突。
- **重映射（remap）** 可以在启动时把一个名称映射到另一个名称，而不改代码：

```bash
ros2 run my_pkg my_node --ros-args -r /scan:=/robot1/scan
```

- **通配符重映射** 可以重映射一个命名空间下的所有相对名称，例如 `-r __ns:=/robot1` 可把节点放入指定命名空间，具体形式以 `ros2 run --ros-args --remap` 的官方说明为准。

参数、服务、动作也遵循同样的名称规则；话题名与服务名处于不同的命名空间体系，因此同名话题与服务不会冲突。

## 接口：强类型契约

每个话题、服务、动作都必须有明确的接口类型，通常写成：

- 话题：`geometry_msgs/msg/Twist`
- 服务：`example_interfaces/srv/AddTwoInts`
- 动作：`example_interfaces/action/Fibonacci`

C++ 代码中对应的类型大致是 `geometry_msgs::msg::Twist`、`example_interfaces::srv::AddTwoInts`、`example_interfaces::action::Fibonacci`。字段类型在编译期与运行时都会被检查；发布者与订阅者的消息类型不一致时不会建立连接，只会在 `ros2 topic info` 等工具中看到类型描述不同。

接口语法、字段与 rosidl 生成流程见 [接口与消息](/concepts/basics/interfaces)。

## QoS：决定“能否连上”的隐藏条件

ROS 2 将通信质量抽象为一组 QoS 策略：

| 策略 | 常见取值 | 含义 |
| --- | --- | --- |
| Reliability | Reliable / Best Effort | 是否保证送达并重试 |
| Durability | Volatile / Transient Local | 是否为迟到订阅者保留历史样本 |
| History / Depth | Keep Last(N) / Keep All | 保留最近 N 条还是全部 |
| Deadline | Duration | 相邻消息的期望最大间隔 |
| Lifespan | Duration | 消息从发布到被接收的最大有效期 |
| Liveliness / Lease Duration | Automatic / Manual by topic | 发布者存活判定方式与租约 |

关键规则是 **Request vs Offered**：

- **订阅者请求** 的是它能接受的最低质量；
- **发布者提供** 的是它能给出的最高质量；
- 只有订阅者请求的每一项都不比发布者提供的更严格时，连接才会建立。

两个最常用的兼容性结论：

| 发布者提供 | 订阅者请求 | 结果 |
| --- | --- | --- |
| Reliable | Reliable / Best Effort | 可连接 |
| Best Effort | Reliable | **不能连接** |
| Transient Local | Transient Local | 可连接，迟到订阅者也能收到历史样本 |
| Transient Local | Volatile | 可连接，仅收到新消息 |
| Volatile | Transient Local | **不能连接** |

Jazzy 的默认 profile 是 `KeepLast(10) + Reliable + Volatile`。传感器数据常用 `Best Effort`；需要“锁存”最后一条状态（如静态地图、机器人描述）时，发布者和订阅者就要同时使用 `Transient Local`。完整规则与事件机制见 [QoS](/concepts/runtime/qos)。

## Domain ID 与网络隔离

`ROS_DOMAIN_ID` 决定节点加入哪个 DDS 逻辑域，默认是 `0`。不同域之间不会互相发现，也不会交换消息，因此同一局域网里的多个团队、多个实验可以各自使用不同 Domain ID 隔离。

- 推荐取值范围：**0 – 101**（Linux 默认临时端口范围之外）。
- DDS 端口计算公式（默认，从 7400 开始，每个域偏移 250）：
  - 发现组播：`7400 + 250 * domain`
  - 用户组播：`7400 + 250 * domain + 1`
  - 发现单播：`7400 + 250 * domain + 10 + 2 * participant`
  - 用户单播：`7400 + 250 * domain + 11 + 2 * participant`
- 每个 ROS 2 进程对应一个 DDS participant，占用 2 个单播端口；同一机器上进程数很多时要注意端口重叠。
- 跨机器通信还需要网络允许 DDS 的组播/单播流量；`ros2 multicast send/receive` 可辅助验证。

详细约束见 [发现与 Domain ID](/concepts/runtime/discovery-domain)。

## 排障：收不到消息时按顺序检查

1. **同一个域吗？** 对比两端的 `echo $ROS_DOMAIN_ID`。
2. **名称一致吗？** 注意命名空间、前导斜杠与重映射：`ros2 topic list` 里是否真的出现同一话题。
3. **类型一致吗？** `ros2 topic info /chatter -v` 查看发布者与订阅者的类型与 QoS。
4. **QoS 兼容吗？** 重点检查 Reliability 与 Durability，不兼容时不会报错，只是连不上。
5. **节点发现了彼此吗？** `ros2 node list`；发现慢时可尝试 `ros2 daemon stop` 后重查。
6. **网络与 RMW 一致吗？** 跨机检查防火墙、组播与两端 `RMW_IMPLEMENTATION`；`ros2 doctor --report` 可给出环境诊断。

## 关联阅读

- 深入概念：[话题](/concepts/basics/topics) · [服务](/concepts/basics/services) · [动作](/concepts/basics/actions) · [QoS](/concepts/runtime/qos) · [发现与 Domain ID](/concepts/runtime/discovery-domain)
- 底层实现：[分层软件栈](/architecture/software-stack) · [RMW 与 DDS](/concepts/engineering/rmw-dds)

## 官方文档

- [Interfaces (topics, services, actions)](https://docs.ros.org/en/jazzy/Concepts/Basic/Interfaces-Topics-Services-Actions.html)
- [About Discovery](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Discovery.html)
- [Quality of Service settings](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html)
- [The ROS_DOMAIN_ID](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Domain-ID.html)
