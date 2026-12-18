---
title: 执行器与回调组
description: Executor 负责调度节点回调；理解单线程/多线程执行器、回调组并发语义、死锁场景与 WaitSet 替代方案。
---

# 执行器与回调组

> **一句话理解**：Executor 负责把中间件里就绪的事件变成对回调函数的调用；**回调组**决定哪些回调可以并行执行、哪些必须串行。

## 为什么需要它

一个节点往往同时有多个订阅、定时器、服务端与动作端。它们什么时候执行、能不能并行？答案由两件事决定：

1. **Executor**：用一个还是多个线程，从等待集（wait set）里取出就绪事件并调用回调。
2. **回调组（Callback Group）**：把回调分组，约束组内与组间是否可以并行。

理解这两者，才能解释“为什么我的定时器被一个慢订阅卡住”“为什么会死锁”“多线程执行器为什么没变快”。

<ExecPipeline />

## 核心机制

### Executor 如何工作

`rclcpp::spin(node)` 会自动创建 `SingleThreadedExecutor`，添加节点并开始循环：

```cpp
rclcpp::executors::SingleThreadedExecutor executor;
executor.add_node(node);
executor.spin();
```

- Executor 借助 **wait set** 等待事件：订阅队列有数据、定时器到期、服务请求到达等。
- 与 ROS 1 不同，**消息不会在客户端库层再排队**；回调执行时才从中间件取走消息，因此中间件队列语义与 QoS 直接生效。
- 调度语义：当回调普遍较短时基本按 FIFO；当某些回调处理较慢、消息在底层堆积时，wait set 只告知“该队列就绪”而不知有多少条，Executor 会按轮询方式在各队列间取回调，而不是严格 FIFO。因此不要依赖跨话题的精确回调顺序。

### 三种 Executor

| Executor | 线程模型 | 特点 | 适用场景 |
| --- | --- | --- | --- |
| `SingleThreadedExecutor` | 1 线程 | 所有回调串行 | 简单节点、工具、无并发需求 |
| `MultiThreadedExecutor` | 线程池（可指定线程数，默认取硬件线程数） | 按回调组约束并行 | 有阻塞或耗时回调、需要并发处理多话题 |
| `StaticSingleThreadedExecutor` | 1 线程 | 只在 `add_node` 时扫描一次实体结构，运行时开销低 | 初始化完成后不再动态增删订阅/定时器的节点 |

三者都支持多个节点：对每个节点调用 `add_node()` 即可让一个 Executor 服务多个节点。组件容器默认使用哪种 Executor 取决于容器类型（见 [组合与组件](/concepts/runtime/composition)）。

### 回调组语义

| 回调组类型 | 组内回调 | 说明 |
| --- | --- | --- |
| `MutuallyExclusive` | **不允许并行**，一个执行完才执行下一个 | 未指定回调组的订阅/定时器等会自动进入节点的 **default 回调组**，它也是互斥组 |
| `Reentrant` | **允许并行**，同一回调也可能被多个线程同时调用 | 回调需要自己保证线程安全（锁、原子变量等） |

- **不同回调组之间**的回调总是可以并行（有可用线程时）。
- `MultiThreadedExecutor` 的线程数只是上限；实际并发度由回调组决定——如果所有回调都在默认互斥组中，线程再多也只能串行。
- 通过 `Executor::add_callback_group()` 可以把不同回调组分配给不同 Executor，配合操作系统线程优先级实现差异化调度（例如让控制循环的组运行在更高优先级线程上）。

## C++ 最小示例

### 多线程执行器 + 两个回调组

```cpp
#include <chrono>
#include <memory>
#include <string>
#include <thread>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class ParallelNode : public rclcpp::Node
{
public:
  ParallelNode() : Node("parallel_node")
  {
    slow_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
    timer_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);

    rclcpp::SubscriptionOptions sub_options;
    sub_options.callback_group = slow_group_;

    sub_ = create_subscription<std_msgs::msg::String>(
      "slow_task", 10,
      [this](const std_msgs::msg::String& msg) {
        RCLCPP_INFO(get_logger(), "slow callback start: %s", msg.data.c_str());
        std::this_thread::sleep_for(std::chrono::milliseconds(500)); // 模拟耗时
        RCLCPP_INFO(get_logger(), "slow callback done");
      },
      sub_options);

    timer_ = create_wall_timer(
      std::chrono::milliseconds(100),
      [this]() { RCLCPP_INFO_THROTTLE(get_logger(), *get_clock(), 1000, "timer tick"); },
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
  return 0;
}
```

由于慢订阅和定时器位于不同回调组，4 线程执行器可以在慢回调阻塞时继续触发定时器。如果它们都在默认互斥组里，定时器会被慢回调延迟。

> 使用 `Reentrant` 时，同一订阅回调可能同时处理两条消息。共享成员变量需要 `std::mutex` 或原子类型保护，否则会产生数据竞争。

## 常见死锁场景

::: warning 典型死锁：在回调里同步等服务响应
假设节点使用单线程执行器（或客户端与服务端在同一个互斥组中）：

```cpp
auto future = client->async_send_request(request);
rclcpp::spin_until_future_complete(node, future); // 阻塞当前回调/线程
```

此时服务响应也需要同一个 Executor 来调度客户端回调，但线程正阻塞在等待上 → 互相等待，表现为请求超时或永远卡住。

**解决方式**：

- 使用 `MultiThreadedExecutor`，并把客户端/订阅放在不同回调组；
- 使用异步回调风格（`async_send_request(request, callback)` 或 `future.then(...)`），不在回调内阻塞；
- 不要在订阅/定时器回调里调用 `spin` 或 `spin_some`。
:::

## 什么时候考虑 WaitSet？

`rclcpp::WaitSet` 允许直接等待指定的订阅、定时器、服务端等实体，绕过通用 Executor，自行决定先处理谁、一次处理多少条：

```cpp
rclcpp::WaitSet wait_set;
wait_set.add_subscription(sub_);
// 等待并手动检查每个实体是否就绪，再按自定义顺序执行
```

适合需要确定性执行顺序或实时性分析的场景；代价是要自己管理等待与分发逻辑。更多讨论见 [实时性与确定性](/concepts/engineering/realtime)。

## 常见误区

::: warning 执行器相关的高频坑
- **“多线程执行器就一定会并行”**：所有回调默认都在互斥的 default 组中，仍然串行；必须合理划分回调组。
- **在回调里阻塞（sleep、同步等待服务、重计算）**：会占住执行器线程；耗时工作放到独立线程或异步化。
- **为省事把所有回调设成 Reentrant**：数据竞争与生命周期问题会显著增加；优先用不同互斥组隔离。
- **`StaticSingleThreadedExecutor` 运行中动态加订阅**：它只在 `add_node` 时扫描一次实体结构，运行中新增实体不会被处理。
- **在节点构造函数里调用 `rclcpp::spin`**：节点构造尚未完成就进入阻塞循环，且执行器可能无法添加该节点。
- **多个线程共享 Executor 却没管理 stop**：`spin()` 是阻塞调用；退出用 `rclcpp::shutdown()` 或 `executor.cancel()`。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [动作 Action](/concepts/basics/actions)
- **同层**：[组合与组件](/concepts/runtime/composition)（容器 Executor 类型） · [生命周期节点](/concepts/runtime/lifecycle)
- **进阶**：[实时性与确定性](/concepts/engineering/realtime) · [架构：执行模型](/architecture/execution)

## 官方文档

- [About Executors](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Executors.html)
- [Using Callback Groups](https://docs.ros.org/en/jazzy/How-To-Guides/Using-callback-groups.html)
- [Sync vs Async](https://docs.ros.org/en/jazzy/How-To-Guides/Sync-Vs-Async.html)
