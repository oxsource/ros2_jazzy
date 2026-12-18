---
title: RMW 与 DDS
description: DDS/RTPS 提供发现、序列化、传输与 QoS；rmw 隔离 ROS 2 与中间件实现，支持 Fast DDS、Cyclone DDS、Connext 与 GurumDDS。
---

# RMW 与 DDS

> **一句话理解**：DDS/RTPS 是 ROS 2 底层的分布式通信中间件，提供发现、序列化、传输与 QoS；**rmw**（ROS Middleware Interface）是 ROS 2 与不同中间件实现之间的最小抽象接口，让更换 DDS 厂商不必修改业务代码。

## 为什么需要它

ROS 2 需要一套能支撑多机、去中心化、可配置 QoS 的通信层。自研一套工业级中间件成本极高，因此 ROS 2 选择构建在 **DDS**（Data Distribution Service）标准之上：

- **DDS** 是 OMG 制定的数据分发中间件标准，定义 API 与 QoS 语义（发布/订阅、请求/响应、发现等）；
- **RTPS（DDSI-RTPS）** 是 DDS 的线协议，规定不同厂商实现如何在网络上互操作；
- 多个厂商提供 DDS 实现（Fast DDS、Cyclone DDS、Connext DDS、GurumDDS 等），各有许可证、性能与平台特点。

为了不被单一厂商绑定，ROS 2 在中间件之上定义了 **rmw** 接口：上层 `rcl`/`rclcpp` 只调用 `rmw`，由具体 RMW 实现对接各厂商 DDS。

## 核心机制

### DDS 提供了什么

| 能力 | 说明 |
| --- | --- |
| 分布式发现 | 参与者自动发现同域内的发布者/订阅者，无需中心 master |
| 发布/订阅与请求/响应 | 话题、服务、动作的底层通信原语 |
| QoS 策略执行 | Reliability、Durability、Deadline、Liveliness 等的协商与执行 |
| 序列化 | 按接口类型把消息编码为网络字节流 |
| 传输 | 通常基于 UDP（组播/单播），也可使用共享内存等厂商扩展 |

### RMW 接口与实现仓库

`rmw` 定义了一组 C ABI 接口，任何中间件只要实现它就能支撑整个 ROS 2 上层。一个 DDS 厂商的 RMW 实现通常包含几类包：

| 包 | 作用 |
| --- | --- |
| `<impl>_cmake_module` | 查找该 DDS 实现提供 CMake 模块与依赖（部分实现不需要额外 wrapper） |
| `rmw_<impl>_<lang>` | 实现 `rmw` C 接口（内部可用 C++ 编写，但必须暴露 C 符号），例如 `rmw_fastrtps_cpp` |
| `rosidl_typesupport_<impl>_<lang>` | 为该 DDS 实现生成静态类型支持代码（消息与 DDS 类型之间的转换、序列化库） |
| 公共 `rosidl_generator_dds_idl` | 把 `.msg/.srv/.action` 转换为 DDS `.idl` 文件，供厂商 IDL 代码生成器使用 |

此外，部分实现支持 **DDS-XTypes 动态数据**，从而可以通过 `rosidl_typesupport_introspection_*` 在运行时解释消息类型，而不是为每种消息生成厂商专用代码。

### 支持的 RMW 实现（Jazzy）

| 中间件 | 许可证 | RMW 实现包 | 支持情况 |
| --- | --- | --- | --- |
| eProsima **Fast DDS** | Apache 2.0 | `rmw_fastrtps_cpp` | 完全支持，**默认 RMW**，随二进制发行版打包 |
| Eclipse **Cyclone DDS** | Eclipse Public License v2.0 | `rmw_cyclonedds_cpp` | 完全支持，随二进制发行版打包 |
| RTI **Connext DDS** | 商业 / 研究许可 | `rmw_connextdds` | 完全支持；二进制包含支持但需单独安装 Connext |
| GurumNetworks **GurumDDS** | 商业 | `rmw_gurumdds_cpp` | 社区支持；需单独安装 GurumDDS |

Jazzy 发布说明中 Fast DDS、Cyclone DDS 与 Connext 为 Tier 1 中间件支持（具体平台/架构可用性以发行说明为准），GurumDDS 为 Tier 3。Jazzy 默认 RMW 是 Fast DDS（`rmw_fastrtps_cpp`）。

### 选择与切换 RMW

二进制安装通常已经包含多个 RMW 实现，只需在运行前设置环境变量：

```bash
export RMW_IMPLEMENTATION=rmw_cyclonedds_cpp
ros2 run demo_nodes_cpp talker
```

检查当前环境使用的 RMW、可用实现列表：

```bash
ros2 doctor --report
# 或在 C++ 中查看初始化后的 rmw 标识
```

如果安装了多个 RMW 且未设置 `RMW_IMPLEMENTATION`，Fast DDS 可用时优先选择 Fast DDS；否则按 RMW 实现标识的字母顺序选择第一个。生产部署建议在启动脚本中**显式固定** `RMW_IMPLEMENTATION`。

### 跨厂商互通

不同 RMW 实现之间“多数情况下能互通”，但**不保证**所有场景都兼容。官方文档列出的已知不支持配置包括：

- Fast DDS ↔ Connext：Fast DDS 发布的 `WString` 在 macOS 上不能被 Connext 正确接收；
- Connext ↔ Cyclone DDS：不支持 `WString` 的发布/订阅通信。

因此建议：**同一分布式系统中所有节点使用相同的 ROS 2 版本与相同的 RMW 实现**。若必须混用，要针对消息类型与平台做测试验证。

### 厂商特定配置

RMW 实现允许通过厂商配置调整 DDS 行为（如线程池、缓冲区、发现范围、共享内存传输）。这些配置通常是中间件特定的（例如 Fast DDS 的 XML profiles，Cyclone DDS 的 XML 配置）。调优前先确认瓶颈与目标，配置注入方式与可调参数见对应厂商文档与官方 DDS tuning 指南。

## 常见误区

::: warning RMW 与 DDS 的高频坑
- **混用 RMW 实现却不验证**：小型 demo 可能恰好能通，但复杂消息或平台差异可能失败；统一 RMW 是最省心的做法。
- **以为换 RMW 会自动优化性能**：不同 DDS 的默认配置差异很大；性能问题往往需要结合 QoS、网络、线程与厂商配置调优。
- **把 RMW 当成直接可用的 DDS API**：业务代码应通过 rclcpp 使用 ROS 概念；需要访问厂商特定对象时，应把相关代码隔离在独立包中。
- **仅在某台机器上切换了 RMW**：跨机通信两端 RMW 不一致可能产生隐蔽问题；启动脚本中固定并检查。
- **忽略许可证**：Connext 与 GurumDDS 是商业许可，用于产品前要确认授权；Fast DDS 与 Cyclone DDS 是开源许可。
- **把发现失败归咎于 DDS**：Domain ID、防火墙、组播、QoS 兼容性同样会导致收不到数据，逐层排查。
:::

## 与周边概念的关系

- **前置**：[发现与 Domain ID](/concepts/runtime/discovery-domain) · [客户端库分层](/concepts/engineering/client-libraries) · [QoS](/concepts/runtime/qos)
- **相关**：[SROS2 安全](/concepts/engineering/security)（基于 DDS-Security） · [实时性与确定性](/concepts/engineering/realtime) · [架构：分层软件栈](/architecture/software-stack)
- **排查**：[ros2 CLI 工具链](/concepts/tools/cli)（`ros2 doctor`、`ros2 multicast`）

## 官方文档

- [About Different Middleware Vendors](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Different-Middleware-Vendors.html)
- [About Middleware Implementations](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Middleware-Implementations.html)
- [Working with Multiple RMW Implementations](https://docs.ros.org/en/jazzy/How-To-Guides/Working-with-multiple-RMW-implementations.html)
- [Fast DDS Configuration](https://docs.ros.org/en/jazzy/Tutorials/Advanced/FastDDS-Configuration.html)
