---
title: 执行模型
description: 回调如何被 Executor 调度、回调组如何控制并发，以及组合部署与生命周期节点的执行语义。
---

# 执行模型：回调、Executor 与部署形态

<p class="lead">一个常见误解是“每个节点有自己的线程”。更准确的说法是：<strong>节点是回调的容器，回调只有在 Executor 调度它时才会运行</strong>。理解这一点，才能解释为什么回调会互相阻塞、为什么多线程执行器不一定并行、以及组件化部署到底改变了什么。</p>

<ExecPipeline />

## `spin` 背后发生了什么

最简单的写法：

```cpp
#include "rclcpp/rclcpp.hpp"

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<rclcpp::Node>("demo_node");
  rclcpp::spin(node);          // 等价于 SingleThreadedExecutor + add_node + spin
  rclcpp::shutdown();
  return 0;
}
```

`rclcpp::spin(node)` 基本等价于：

```cpp
rclcpp::executors::SingleThreadedExecutor executor;
executor.add_node(node);
executor.spin();
```

Executor 的主循环向 `rcl` 与中间件查询就绪事件：

1. 等待集（wait set）获知哪个订阅队列、定时器、服务或动作有事件；
2. 取出就绪的实体并调用对应回调；
3. 回调执行完成后，继续下一轮。

一个关键细节：**消息不会在客户端库层再排一次队**。消息保留在中间件队列中（队列深度与行为由 QoS 决定），Executor 只在回调执行时把它取走；这与 ROS 1 的客户端库队列语义不同。

## 三种 Executor

| Executor | 线程 | 特点 | 适用场景 |
| --- | --- | --- | --- |
| `SingleThreadedExecutor` | 1 | 所有回调串行执行 | 简单节点、无并发需求的工具 |
| `MultiThreadedExecutor` | 可配置线程数（默认取硬件线程数） | 线程池并发执行不同回调组中可并行的回调 | 需要并行处理多个话题或阻塞操作 |
| `StaticSingleThreadedExecutor` | 1 | 只在 `add_node` 时扫描一次实体结构，运行时开销更低 | 所有订阅/定时器/服务都在初始化阶段创建完成后不再变化 |

三者都可以通过 `add_node()` 同时管理多个节点。多线程的实际并行度**不取决于线程数本身，而取决于回调组**。

## 回调组与并发语义

C++ 中用 `create_callback_group` 创建回调组，然后在创建订阅、定时器、服务等时传入 `callback_group` 选项：

| 回调组类型 | 组内语义 | 说明 |
| --- | --- | --- |
| `MutuallyExclusive` | **组内回调绝不并行** | 创建订阅/定时器时未指定回调组，默认进入节点的 default 组，也是互斥组 |
| `Reentrant` | 组内回调**可以并行** | 同一回调也可能被多个线程并发调用，回调需要自己保证线程安全 |

- **不同回调组之间**的回调总是可以并行（前提是有可用线程）。
- `MultiThreadedExecutor` 把线程当作池子，按上述约束尽可能多地并发执行回调。
- rclcpp 还支持 `add_callback_group()` 把不同回调组分配给不同 Executor，配合操作系统线程优先级实现控制循环优先等策略。

一个最小示例：订阅和定时器放进不同回调组，用多线程执行器并行：

```cpp
#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class ParallelNode : public rclcpp::Node
{
public:
  ParallelNode() : Node("parallel_node")
  {
    // 慢订阅与高频定时器放在不同回调组，避免互相阻塞
    slow_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
    timer_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);

    rclcpp::SubscriptionOptions sub_options;
    sub_options.callback_group = slow_group_;
    sub_ = create_subscription<std_msgs::msg::String>(
      "slow_task", 10,
      [this](const std_msgs::msg::String& msg) {
        // 模拟耗时处理：只阻塞 slow_group_ 中的回调
        RCLCPP_INFO(get_logger(), "handle: %s", msg.data.c_str());
      },
      sub_options);

    timer_ = create_wall_timer(
      std::chrono::milliseconds(100),
      [this]() { /* 控制/心跳回调 */ },
      timer_group_);
  }

private:
  rclcpp::CallbackGroup::SharedPtr slow_group_;
  rclcpp::CallbackGroup::SharedPtr timer_group_;
  rclcpp::Subscription<std_msgs::msg::String>::SharedPtr sub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<ParallelNode>();
  rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), 4);
  executor.add_node(node);
  executor.spin();
  rclcpp::shutdown();
}
```

> 若把 `slow_task` 回调放到 **Reentrant** 组，多个消息可能同时进入回调；共享数据需要互斥保护。不要为了“更快”盲目使用 Reentrant。

## 常见阻塞与死锁场景

::: warning 两个经典陷阱
1. **同步等待服务响应**：如果客户端回调在某个互斥组中阻塞等待 `spin_until_future_complete`，而服务端响应也需要同一 Executor/同一组来调度，就会互相等待。解决方式：把客户端放在独立回调组并使用多线程 Executor，或改用异步回调（`async_send_request` + future 回调）。
2. **在回调里 sleep 或做重计算**：会占住当前线程；如果所有可用线程都被耗时回调占满，其它组（甚至定时器）也会延迟。把耗时工作移到独立线程池或使用异步设计。
:::

另外，`StaticSingleThreadedExecutor` 只适合实体结构在初始化后不再变化的节点；运行中动态创建/销毁订阅或定时器时，它无法感知新实体。

## 部署形态：独立进程还是组合容器

同一份节点代码，部署时有两种形态：

| 形态 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| 独立进程 | 每个节点编译成可执行文件，`ros2 run` 或 launch 分别启动 | 进程隔离、故障隔离、单节点调试方便 | 进程与发现开销更大；跨进程通信需要序列化 |
| 组合（Composition） | 节点实现为 `Component`（共享库），运行时加载进 `ComponentContainer` | 减少进程/线程开销；同容器组件可走进程内通信 | 一个组件崩溃可能影响同容器其它组件；组件构造函数不能阻塞 |

常用的容器类型：

- `component_container`：单线程 Executor。
- `component_container_mt`：多线程 Executor，适合需要并行回调的组件。
- `component_container_isolated`：每个组件拥有独立 Executor（默认单线程，可配置），隔离性更好。

进程内通信的收益：当发布者与订阅者位于同一容器进程且都支持进程内通信时，消息可以直接传递，`unique_ptr` 消息甚至可以实现零拷贝。详细做法见 [组合与组件](/concepts/runtime/composition)。

## 生命周期节点：执行的有序化

对于相机、激光雷达、电机驱动这类需要“按顺序初始化硬件、激活后才处理数据”的节点，可以使用受管生命周期节点。它把节点行为划分为四个主状态与若干转换状态：

<LifecycleStates />

核心思想：

- `Unconfigured → Inactive`：`on_configure` 只做一次性的资源与发布/订阅创建；
- `Inactive → Active`：`on_activate` 才真正开始处理数据与占用硬件；
- `Active → Inactive → Unconfigured`：按序停用与清理；
- 任意转换失败进入 `ErrorProcessing`，可恢复到 `Unconfigured` 或进入 `Finalized`。

外部监督进程通过生命周期服务（如 `change_state`）触发转换，并通过生命周期事件获知结果；`ros2 lifecycle` 命令可用于手动操作和观察。详见 [生命周期节点](/concepts/runtime/lifecycle)。

## 实时性边界

通用 Executor 适合绝大多数应用，但它不是硬实时调度器，主要问题包括：

- 调度语义复杂（等待集只告知“就绪”，不告知队列长度），难以做严格的响应时间分析；
- 回调之间可能存在优先级反转；
- 没有显式的执行顺序与触发条件控制；
- 动态内存分配、锁竞争与 Executor 自身开销。

改进方向：`rclcpp::WaitSet` 允许直接等待指定实体并实现确定性的用户态顺序；`rclc` Executor 面向微控制器与细粒度控制；实时应用还会配合实时内核、CPU 亲和性与线程优先级。详见 [实时性与确定性](/concepts/engineering/realtime)。

## 关联阅读

- 深入概念：[执行器与回调组](/concepts/runtime/executors) · [组合与组件](/concepts/runtime/composition) · [生命周期节点](/concepts/runtime/lifecycle) · [实时性与确定性](/concepts/engineering/realtime)
- 架构其他篇：[通信架构](/architecture/communication) · [工程与构建架构](/architecture/engineering)

## 官方文档

- [About Executors](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Executors.html)
- [About Composition](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Composition.html)
- [Intra-Process Communication](https://docs.ros.org/en/jazzy/Tutorials/Demos/Intra-Process-Communication.html)
- [Managed Nodes](https://docs.ros.org/en/jazzy/Tutorials/Demos/Managed-Nodes.html)
