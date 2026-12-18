---
title: 客户端库分层
description: 客户端库是面向语言的 ROS API（如 rclcpp）；它们共享公共 rcl 核心，保证跨语言概念一致，同时保留语言惯用法。
---

# 客户端库与 rcl 分层

> **一句话理解**：客户端库（client library）是让你用某种语言编写 ROS 2 程序的 API；`rclcpp` 在 C++ 惯用接口之下复用公共 C 核心 `rcl`，从而与其它语言客户端库保持一致的 ROS 行为。

## 为什么需要它

同一套 ROS 概念（节点、话题、服务、参数、命名空间、时间、日志）需要在 C++、Python 等多种语言里使用。两种极端方案都不好：

- **每种语言各写一套**：行为不一致、bug 要在多处修、功能容易只存在于某一种语言（ROS 1 的痛点）；
- **只有一种语言实现**：其它语言只能用笨重接口或无法使用。

ROS 2 的方案是 **公共核心 + 语言薄封装**：

```text
rclcpp (C++ 惯用 API)      rclpy (Python 惯用 API)      社区客户端库 (Rust/Go/C...)
        │                           │                              │
        └───────────────┬───────────┴──────────────────────────────┘
                        ▼
             rcl（与语言无关的公共核心，C API）
             名称/命名空间、时间、参数、日志、图事件...
                        │
                        ▼
             rmw（中间件抽象接口）→ Fast DDS / Cyclone DDS ...
```

## 核心机制

### rclcpp、rcl 与 rmw 的职责分界

| 层 | 负责 | 例子 |
| --- | --- | --- |
| **rclcpp** | C++ 惯用 API、线程与执行模型、回调组、C++ 类型集成 | `rclcpp::Node`、`Executor`、`create_publisher`、`RCLCPP_INFO` |
| **rcl** | 与语言无关的 ROS 逻辑 | 名称解析、时间源、参数存储与参数服务、图事件、日志路由 |
| **rmw** | 最小中间件原语 | 发现、端点、QoS、等待集、收发与序列化 |
| **rosidl 生成代码** | 消息/服务/动作的语言级类型与类型支持 | `std_msgs::msg::String`、`my_pkg::srv::MyService` |

**线程模型不在 `rcl` 中**：`rclcpp` 用 `rclcpp::Executor` 和 `std::thread` 实现执行模型；每种语言的客户端库用本语言惯用方式处理并发。这也是为什么不同语言的节点能互通，但线程细节与 API 风格不同。

### 支持的客户端库

核心团队维护：

- **`rclcpp`**：C++（C++17），本手册的重点；
- **`rclpy`**：Python（本手册不展开）。

社区维护的客户端库（不一一列举，按需了解）：`rclc`（C，面向 micro-ROS / 嵌入式）、`rclgo`（Go）、`rclrs`（Rust）、`rclnodejs`（Node.js）、Java/Android、.NET/C#、Ada、Dart/Flutter 等。版本与维护状态以各自仓库为准。

### rclcpp 的典型生命周期

一个 C++ 程序通常遵循：

```cpp
#include "rclcpp/rclcpp.hpp"

int main(int argc, char** argv)
{
  // 1. 初始化上下文与全局资源
  rclcpp::init(argc, argv);

  // 2. 构造节点（可配置 NodeOptions：命名空间、参数、进程内通信等）
  rclcpp::NodeOptions options;
  options.arguments({"--ros-args", "-r", "__ns:=/robot1"});
  auto node = std::make_shared<rclcpp::Node>("my_node", options);

  // 3. 通过节点创建实体 / 注册回调
  auto logger = node->get_logger();
  auto timer = node->create_wall_timer(
    std::chrono::seconds(1),
    [logger]() { RCLCPP_INFO(logger, "tick"); });

  // 4. 交给 Executor 驱动回调
  rclcpp::spin(node);

  // 5. 关闭上下文
  rclcpp::shutdown();
  return 0;
}
```

`rclcpp::Node` 的关键能力可以通过成员函数或 `get_*_interface()` 访问：

- 创建发布者/订阅者/服务/动作客户端与服务端；
- 声明与读取参数（`declare_parameter`、`get_parameter`）；
- 获取 logger（`get_logger()`）与时钟（`get_clock()`）；
- 创建定时器与回调组；
- 配置 `NodeOptions`：命名空间、参数、`use_intra_process_comms`、`allow_undeclared_parameters` 等。

### 为什么跨语言节点能直接通信

因为两端对“消息长什么样、如何序列化、话题如何命名、QoS 如何匹配”的理解都来自同一套规范：

- 接口定义（`.msg/.srv/.action`）通过 `rosidl` 为每种语言生成数据结构与类型支持；
- 命名、参数、发现与 QoS 规则由 `rcl` 与 `rmw` 统一；
- 最终都落到同一个中间件发现的端点上，消息类型完全一致即可通信。

所以你用 C++ 写的节点、用其它语言写的 RViz/工具或测试脚本，只要接口与 QoS 匹配就能互通。

## 常见误区

::: warning rclcpp 使用中的高频坑
- **忘记 `rclcpp::init` / `rclcpp::shutdown`**：未初始化上下文时创建节点会抛异常或行为异常；退出前关闭以释放中间件资源。
- **用 `rclcpp::spin` 后还想手动做别的事**：`spin` 会阻塞当前线程；多节点或需要后台任务时使用显式 Executor 或独立线程。
- **回调捕获 `this` 导致悬空引用**：节点销毁后，仍在执行或排队的回调可能访问已释放对象；确保节点生命周期覆盖 Executor，必要时用 `std::weak_ptr` 或在退出前取消回调。
- **在构造函数里启动无限循环或长时间阻塞**：节点还没完全建立，Executor 也无法调度；改为定时器/回调或异步任务。
- **混用 `std::cout` 与 ROS 日志**：日志请使用 `RCLCPP_*` 宏（见 [日志系统](/concepts/tools/logging)）。
- **认为所有客户端库行为逐字节相同**：概念与语义一致，但线程模型、API 风格、某些高级功能支持程度由各客户端库决定。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [功能包与工作空间](/concepts/engineering/packages-workspace)
- **后续**：[RMW 与 DDS](/concepts/engineering/rmw-dds) · [构建系统](/concepts/engineering/build-system)
- **架构**：[分层软件栈](/architecture/software-stack) · [执行模型](/architecture/execution)

## 官方文档

- [About Client Libraries](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Client-Libraries.html)
- [About Internal ROS 2 Interfaces](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Internal-Interfaces.html)
- [rclcpp package docs](https://docs.ros.org/en/jazzy/p/rclcpp/)
