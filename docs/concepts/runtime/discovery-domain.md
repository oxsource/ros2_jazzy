---
title: 发现与 Domain ID
description: ROS 2 通过 DDS 自动发现同域节点；理解发现流程、ROS_DOMAIN_ID 的端口计算、隔离与 daemon 缓存。
---

# 发现与 Domain ID

> **一句话理解**：ROS 2 没有中心 master，节点依靠 DDS 自动发现同一 `ROS_DOMAIN_ID` 域中的伙伴；**Domain ID 负责在同一物理网络上做逻辑隔离**。

## 为什么需要它

ROS 1 依赖 `roscore` / master 维护全局节点注册表，一旦 master 挂了或跨网络就会很麻烦。ROS 2 选择去中心化发现：

- 节点启动后自动加入计算图，无需手动注册；
- 节点可以随时上线、下线，其它节点会感知；
- 同一局域网里可以运行多个互不干扰的 ROS 2 系统（不同 Domain ID、不同团队/实验）。

## 核心机制

### 发现流程

官方文档把发现概括为三步：

1. **上线通告**：节点启动后向同一 Domain 内的其它节点通告自身存在；已在线节点回复自身信息，以便建立连接。
2. **周期通告**：节点周期性重复通告，让后来上线的节点也能被发现。
3. **离线通告**：节点关闭时发出通告，其它节点据此拆除连接。

**只有在 QoS 设置兼容时，节点之间才会真正建立连接**。名称不匹配、类型不同或 QoS 不兼容时，即使发现了彼此也不会通信。

发现由底层 DDS 实现：常见方式是组播/单播交换参与者（participant）与端点信息，跨机器时需要网络允许相应流量。

### Domain ID：逻辑隔离

`ROS_DOMAIN_ID` 环境变量决定节点加入哪个域，默认值是 `0`。同一域中的节点可以自由发现和通信，不同域之间不能。它会被编码进 DDS 使用的 UDP 端口：

```text
发现组播端口 = 7400 + 250 × DOMAIN_ID
用户组播端口 = 7400 + 250 × DOMAIN_ID + 1
发现单播端口 = 7400 + 250 × DOMAIN_ID + 10 + 2 × PARTICIPANT_ID
用户单播端口 = 7400 + 250 × DOMAIN_ID + 11 + 2 × PARTICIPANT_ID
```

选择 Domain ID 的经验规则：

| 约束 | 说明 |
| --- | --- |
| 推荐范围 | **0 – 101**（Linux 默认临时端口范围是 32768–60999，0–101 与 215–232 可安全避开；为兼容性统一推荐 0–101） |
| 最大值 | 232（受 16 位 UDP 端口上限限制） |
| 每进程端口 | 每个 ROS 2 进程对应一个 DDS participant，占用 2 个单播端口 |
| 进程数多时 | 120 个进程会占用连续端口段，可能与相邻 Domain 或临时端口冲突 |
| 跨平台差异 | macOS / Windows 默认临时端口范围更大，0–166 可安全使用 |

实际使用时，给每个项目或实验分配一个固定 ID 并写入启动脚本：

```bash
export ROS_DOMAIN_ID=42
ros2 run demo_nodes_cpp talker
```

另一个终端也必须使用相同的 `ROS_DOMAIN_ID` 才能发现它：

```bash
export ROS_DOMAIN_ID=42
ros2 topic echo /chatter
```

### ROS 2 daemon：CLI 的发现缓存

`ros2 node list`、`ros2 topic list` 等命令不会每次重新扫描整个网络，而是查询本地后台 **ROS 2 daemon** 维护的计算图缓存：

- 第一次使用 CLI 时 daemon 会自动启动；
- daemon 通过本机回环地址（127.0.0.1）通信，并用 `ROS_DOMAIN_ID` 偏移端口，因此**每个域有独立的 daemon 实例**；
- 切换 `ROS_DOMAIN_ID` 后如果 CLI 仍显示旧图，执行：

```bash
ros2 daemon stop
ros2 daemon start
# 或查看状态
ros2 daemon status
```

调试发现问题时还可以在前台运行 daemon 观察发现活动：

```bash
_ros2_daemon --ros-domain-id 0 --rmw-implementation rmw_fastrtps_cpp
```

## 常见问题排查

::: warning 发现相关的高频坑
- **两端 Domain ID 不同**：这是“节点都在运行但互相看不到”的最常见原因，先对比两端 `echo $ROS_DOMAIN_ID`。
- **daemon 缓存了旧域**：切换 Domain 后先 `ros2 daemon stop` 再查。
- **防火墙 / 容器网络**：Docker 默认 bridge 网络、主机防火墙或 VPN 可能阻断 DDS 组播/单播；跨机通信优先测试主机网络、放行 UDP 端口，或用 `ros2 multicast send` / `ros2 multicast receive` 验证组播。
- **同域但 QoS 不兼容**：能互相发现、`ros2 topic info` 能看到彼此，但消息就是不通；检查 Reliability / Durability。
- **Domain ID 冲突**：同一网络多组实验使用同一默认值 0 会互相干扰；为每组分配不同 ID。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes)
- **后续**：[QoS](/concepts/runtime/qos) · [RMW 与 DDS](/concepts/engineering/rmw-dds) · [SROS2 安全](/concepts/engineering/security)
- **工具**：[ros2 CLI 工具链](/concepts/tools/cli)（daemon、`ros2 multicast`）
- **架构**：[通信架构](/architecture/communication)

## 官方文档

- [About Discovery](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Discovery.html)
- [The ROS_DOMAIN_ID](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Domain-ID.html)
- [ROS 2 Daemon / About Command-Line Tools](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Command-Line-Tools.html)
