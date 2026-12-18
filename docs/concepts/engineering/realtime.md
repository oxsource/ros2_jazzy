---
title: 实时性与确定性
description: 实时性关注可预测的截止时间而非单纯变快；理解 ROS 2 通用执行器与中间件的实时瓶颈、WaitSet/rclc 改进方向与端到端调优思路。
---

# 实时性与确定性

> **一句话理解**：实时（real-time）不是“跑得快”，而是**在可预测的截止时间内完成**；ROS 2 可以用于实时系统，但需要从架构、QoS、执行器、内存与操作系统多个层面做针对性设计，不能依赖默认配置。

## 为什么需要它

考虑一个 1 kHz 的电机控制回路：每 1 ms 必须根据最新传感器状态计算并下发控制指令。如果某次回调因为锁竞争、内存分配或日志 IO 被延迟了 5 ms，轻则控制性能下降，重则系统失稳。

实时系统关心的指标：

- **最坏情况执行时间（WCET）**：不是平均值快，而是最坏情况下也能按时；
- **抖动（jitter）**：周期任务每次执行间隔的波动；
- **端到端延迟**：从传感器采样到执行器输出的总时间；
- **优先级与可抢占性**：关键任务不能被低优先级任务无限阻塞。

普通 ROS 2 应用（导航、任务编排、可视化）通常只需要软实时或不需要实时；**硬实时回路**往往只占系统一小部分，却决定了整体架构。

## 核心机制

### 延迟从哪里来

```text
传感器驱动 → DDS 传输/队列 → Executor 调度 → 回调执行 → 算法 → 控制发布 → DDS → 执行器
            ① QoS/网络        ② 线程/回调组    ③ 内存/锁     ④ ...
```

| 阶段 | 常见不确定性来源 |
| --- | --- |
| 中间件与网络 | UDP 丢包重传、队列积压、QoS 选择不当（Reliable 重试）、序列化/反序列化 |
| Executor 调度 | wait set 只报告“就绪”不报告数量；多队列轮询顺序；回调组配置不当；优先级反转 |
| 回调实现 | 动态内存分配（`std::string`、`std::vector`、`make_shared`）、锁竞争、日志打印、阻塞调用 |
| 操作系统 | 普通 Linux 内核调度延迟、CPU 频率调节、缺页、中断干扰 |

### 通用 Executor 的局限

官方文档明确指出通用 Executor 在实时应用中的问题：

1. **调度语义复杂且混合**：等待集只告知某话题是否有消息，不告知有多少条；回调长时会在多个就绪队列间轮询，难以做形式化时序分析；
2. **优先级反转**：高优先级回调可能被低优先级回调阻塞；
3. **缺乏显式执行顺序控制**：无法声明“先处理 A 再处理 B”；
4. **缺少按话题的触发控制**；
5. **CPU/内存开销较大**：`StaticSingleThreadedExecutor` 能降低扫描开销，但仍不足以满足所有实时需求。

### 改进工具箱

| 层次 | 手段 | 说明 |
| --- | --- | --- |
| **执行器** | 回调组隔离 + 独立 Executor | 把实时控制回调放在专门的回调组，并通过 `add_callback_group()` 分配到独立 Executor/线程，配合线程优先级 |
| **执行器** | `rclcpp::WaitSet` | 直接等待指定订阅/定时器/服务端，按用户定义的确定性顺序处理，可一次处理多个实体 |
| **执行器** | `rclc` Executor / 自定义 Executor | 面向 micro-ROS 或自定义调度，支持细粒度回调顺序、触发条件与 LET 语义 |
| **内存** | 预分配与自定义分配器 | 避免回调中动态分配；可使用 `rclcpp` 的 allocator 模板与内存池；消息池化 |
| **通信** | 合理 QoS 与进程内通信 | 实时链路考虑 Best Effort/小队列或按需可靠；同进程组件可启用进程内通信与零拷贝 |
| **操作系统** | RT-Preempt 内核、`SCHED_FIFO`、CPU 亲和性 | 给关键线程实时调度策略、隔离 CPU 核、锁定内存、减少系统干扰 |
| **测量** | `ros2 trace`（LTTng）、topic statistics、计时打点 | 用数据定位抖动来源，而不是凭感觉调参数 |

一个典型的隔离思路：

```text
普通线程 / Executor：导航、日志、参数、可视化（低优先级）
实时线程 / WaitSet 或专用 Executor：传感器读取 → 控制计算 → 指令发布（高优先级，无锁、无分配、无日志）
```

操作系统层示意（需要相应权限与实时内核）：

```bash
# 查看内核是否启用抢占式/RT 支持
uname -a

# 以实时调度策略运行节点（需要 CAP_SYS_NICE 或 root 配置）
chrt -f 80 ./my_rt_node
```

## 设计检查清单

::: tip 硬实时链路的自查清单
- 关键路径上是否还有**动态内存分配**？`std::string` 拼接、`std::vector` 扩容、`make_shared` 都应提前分配或使用固定容量容器。
- 是否在实时回调里**打日志、写文件、访问数据库**？应移除或关闭对应日志目标。
- 是否使用了**可能阻塞的互斥锁**？考虑无锁队列、双缓冲、原子变量，避免优先级反转。
- 回调组与 Executor 是否隔离了关键任务？关键任务是否被非关键回调占满线程池？
- 是否使用了 `Reliable` + 大队列导致延迟累积？实时传感器流通常更适合 `Best Effort` + 小深度。
- 是否在**同一进程**里混合了实时与非实时组件？必要时拆进程或用 `component_container_isolated` 并分配不同优先级。
- 是否测量过**端到端**最坏延迟与抖动，而不仅是平均执行时间？
- Linux 层是否做了 RT 内核、CPU 亲和性、频率调节与内存锁定等配置？
:::

## 常见误区

::: warning 实时性认识中的高频坑
- **“ROS 2 默认就是实时的”**：不是。默认 Executor 与通用 Linux 环境用于通用机器人应用；硬实时需要专门设计与配置。
- **“多线程 Executor 线程越多越实时”**：线程多会引入上下文切换与锁竞争；关键是隔离与优先级设计，而不是堆线程。
- **“用了可靠 QoS 就更稳”**：Reliable 在丢包时会重传，可能增加延迟与队列积压；实时链路要按语义选 QoS。
- **“平均延迟 1ms 就满足 1ms 周期”**：实时看最坏情况与抖动；平均值漂亮掩盖不了偶发超时。
- **在回调里用 `RCLCPP_INFO` 打日志**：日志格式化、全局锁与磁盘 IO 是典型的实时杀手。
- **所有节点都改造成生命周期/实时**：只对真正需要的回路做实时设计；过度复杂化会降低系统可维护性。
- **只看单节点性能**：端到端延迟由传感器、通信、调度、算法、执行器共同决定，要端到端测量。
:::

## 与周边概念的关系

- **前置**：[执行器与回调组](/concepts/runtime/executors) · [QoS](/concepts/runtime/qos) · [RMW 与 DDS](/concepts/engineering/rmw-dds)
- **相关**：[组合与组件](/concepts/runtime/composition)（进程内通信） · [日志系统](/concepts/tools/logging)（实时路径禁用） · [调试与可视化](/concepts/tools/debugging)（topic statistics）
- **架构**：[执行模型](/architecture/execution) · [安全、可观测性与实时性](/architecture/security-realtime)

## 官方文档

- [Real-Time Programming (Demo)](https://docs.ros.org/en/jazzy/Tutorials/Demos/Real-Time-Programming.html)
- [About Executors (Outlook / RT issues)](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Executors.html)
- [ROS 2 Tracing](https://docs.ros.org/en/jazzy/Tutorials/Advanced/ROS2-Tracing-Trace-and-Analyze.html)
