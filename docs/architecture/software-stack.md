---
title: 分层软件栈
description: 深入 rclcpp → rcl → rmw → DDS 的调用链，以及 rosidl 接口代码生成与中间件可替换性。
---

# 分层软件栈：从 rclcpp 到 DDS

<p class="lead">当你写下 <code>create_publisher&lt;std_msgs::msg::String&gt;("chatter", 10)</code> 时，这条调用最终会落到 DDS 的发布端点上。理解中间经过的层，能帮你判断问题该在哪一层排查：是消息类型没生成？是 QoS 不兼容？还是 RMW 实现选错了？</p>

<ArchStack />

## 一条完整的 C++ 调用链

```text
你的 C++ 节点代码
  rclcpp::Node / create_publisher<Msg>() / executor.spin()
        │
        ▼
rclcpp（C++ 客户端库）
  提供 C++ 惯用 API、Executor、回调组、参数与日志宏
        │
        ▼
rcl（ROS Client Library，C API）
  与语言无关的 ROS 逻辑：名称/命名空间、时间、图事件、参数、日志路由
        │                    ┌──────────────────────────────┐
        ├───────────────────▶│ rosidl 生成的代码与类型支持    │
        ▼                    │ 消息结构体、序列化、类型元数据  │
rmw（ROS Middleware Interface，C API）
  发现、发布者/订阅者、服务、QoS、等待集等最小中间件能力
        │
        ▼
RMW 实现：rmw_fastrtps_cpp（默认）/ rmw_cyclonedds_cpp / rmw_connextdds ...
        │
        ▼
DDS/RTPS：发现、序列化、UDP/共享内存传输、QoS 执行
```

## 每层各自负责什么

| 层 | 代表组件 | 负责 | 不负责 |
| --- | --- | --- | --- |
| 客户端库 | `rclcpp`（C++）、`rclpy`（Python）等 | 语言惯用 API、Executor 与线程模型、回调组 | 跨语言共享的核心逻辑 |
| 公共核心 | `rcl`、`rcutils` | 命名、时间、参数、日志、图事件等公共逻辑；错误处理与工具 | 线程调度 |
| 接口与代码生成 | `rosidl` 及各类 generator | 解析 `.msg/.srv/.action`，生成各语言数据结构与类型支持 | 具体传输实现 |
| 中间件抽象 | `rmw` | 定义 ROS 所需的最小中间件接口（C ABI） | 发现、传输、序列化实现 |
| 中间件实现 | `rmw_fastrtps_cpp` 等 | 把 `rmw` 映射到某个 DDS/RTPS 实现 | 上层 ROS 语义 |
| 通信底层 | Fast DDS、Cyclone DDS 等 | 分布式发现、序列化、QoS、UDP/共享内存传输 | ROS 接口与参数等概念 |

> **关键直觉**：越往上越贴近 C++ 开发者，越往下越贴近网络与中间件。排查问题时先确定问题属于哪一层，避免在业务代码里修 QoS 或 DDS 的问题。

## rosidl：接口如何变成 C++ 类型

在 C++ 中使用某个消息时，你包含的头文件并不是手写的，而是构建时由 `rosidl` 生成的：

```cpp
#include "geometry_msgs/msg/twist.hpp"
#include "rclcpp/rclcpp.hpp"

auto msg = geometry_msgs::msg::Twist();
msg.linear.x = 0.2;
msg.angular.z = 0.5;
```

生成链路可以概括为：

1. 包里的 `msg/Twist.msg`、`srv/AddTwoInts.srv`、`action/Fibonacci.action` 是接口的唯一事实来源。
2. `rosidl` 解析接口，生成语言无关的描述与各语言代码；C++ 侧通常由 `rosidl_generator_cpp` 生成 `geometry_msgs/msg/twist.hpp` 等文件，命名空间为 `geometry_msgs::msg`。
3. 同时生成 **类型支持（type support）**：告诉中间件如何序列化/反序列化该类型、字段名称与类型是什么，以及如何发布该类型的消息。
4. 类型支持分两条路线：
   - **静态类型支持**：针对具体消息和 RMW 实现生成专用代码（例如 Fast DDS 的 `rosidl_typesupport_fastrtps_cpp`），性能更好，但代码更多、编译更慢。
   - **动态类型支持（introspection）**：通过运行时反射消息元数据来序列化，代码与中间件无关、生成代码更少，但通常更慢，且需要中间件支持类似 DDS-XTypes 的能力。

这也解释了两个常见现象：

- 修改 `.msg` 文件后，依赖它的 C++ 包必须重新构建，否则会出现类型不一致或找不到成员。
- 接口包（如 `my_interfaces`）必须被正确声明依赖，下游包才能在 CMake 中拿到生成的头文件与类型支持库。

## rcl 与 rmw 的边界

`rcl` 是 C 接口，它把“与语言无关的 ROS 逻辑”集中在一处：

- 名称、命名空间、重映射规则
- 参数存储与参数服务
- 时间源（系统时钟 / ROS 时钟）
- 日志路由
- 图事件与等待集封装

`rmw` 是更薄的一层，只暴露构建 ROS 所需的最小中间件原语：

- 初始化与关闭
- 节点与图缓存
- 发布者 / 订阅者 / 服务端 / 客户端
- QoS 设置与兼容性事件
- 等待集（wait set）与消息收发
- 序列化（通过 rosidl 类型支持）

**执行模型不在 `rcl` 里**。线程如何创建、回调如何调度，由各客户端库用本语言惯用方式实现：C++ 用 `rclcpp::Executor` 与 `std::thread`，Python 用线程与 GIL 友好的实现。这就是为什么 `rclcpp` 和 `rclpy` 的行为在概念上一致，但线程细节不同。

## 中间件实现与可替换性

Jazzy 支持多种 RMW 实现，二进制发行版通常已打包支持（Connext / GurumDDS 需另行安装对应 DDS）：

| 中间件 | 商业/开源 | RMW 实现包 | Jazzy 支持情况 |
| --- | --- | --- | --- |
| eProsima Fast DDS | Apache 2.0 | `rmw_fastrtps_cpp` | 完全支持，**默认 RMW** |
| Eclipse Cyclone DDS | EPL v2.0 | `rmw_cyclonedds_cpp` | 完全支持 |
| RTI Connext DDS | 商业 / 研究许可 | `rmw_connextdds` | 完全支持 |
| GurumNetworks GurumDDS | 商业 | `rmw_gurumdds_cpp` | 社区支持 |

切换实现通常只需在运行前设置环境变量：

```bash
export RMW_IMPLEMENTATION=rmw_cyclonedds_cpp
ros2 run demo_nodes_cpp talker
```

注意：

- 同一个分布式系统内，建议所有节点使用相同的 ROS 版本和相同的 RMW 实现；不同厂商之间即使能互通，也有限制（例如 `WString` 在部分组合中不兼容）。
- 更换 RMW 不会自动修复 QoS 配置错误；QoS 兼容性规则对上层是统一的。
- 如果某个 RMW 实现没有安装，`ros2 doctor` 或启动报错通常会给出明确提示。

## 常见误解

::: warning 几个容易混淆的点
- **“rclcpp 是纯头文件或简单封装”**：不是。`rclcpp` 承担了 C++ 惯用 API、Executor、回调组、参数回调等大量逻辑，只是公共部分下沉到了 `rcl`。
- **“换 DDS 就能解决所有通信问题”**：换 RMW 只改变中间件实现与部分默认行为，名称、类型、QoS 兼容性等 ROS 层面规则不变。
- **“动态类型支持一定更快/更新”**：动态类型支持减少生成代码与编译时间，但运行时通常比静态类型支持慢；默认路径是静态类型支持。
- **“`rcl` 会自己开线程跑回调”**：不会。线程模型与回调调度由客户端库的 Executor 决定。
:::

## 关联阅读

- 架构定位：[架构总览](/architecture/) · [通信架构](/architecture/communication) · [执行模型](/architecture/execution)
- 概念详解：[客户端库分层](/concepts/engineering/client-libraries) · [RMW 与 DDS](/concepts/engineering/rmw-dds) · [接口与消息](/concepts/basics/interfaces) · [构建系统](/concepts/engineering/build-system)

## 官方文档

- [About Internal ROS 2 Interfaces](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Internal-Interfaces.html)
- [About Middleware Implementations](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Middleware-Implementations.html)
- [About Client Libraries](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Client-Libraries.html)
- [About Different Middleware Vendors](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Different-Middleware-Vendors.html)
