---
title: 安全、可观测性与实时性
description: 跨越各层的横切能力：SROS2 安全、日志与统计观测、rosbag2 与 tracing，以及实时性约束与改进方向。
---

# 安全、可观测性与实时性

<p class="lead">通信、执行与构建解决了“系统能跑起来”；而生产环境还要回答另外三个问题：<strong>通信是否可信？系统内部发生了什么？关键回调能否按时完成？</strong> 它们不是独立模块，而是贯穿各层的横切能力。</p>

## 安全：SROS2 与 DDS-Security

ROS 2 的安全能力由底层中间件提供（DDS Security 插件），无需额外安装软件即可启用，但需要为每个参与者配置证书与权限文件。核心目标有四个：

| 能力 | 作用 |
| --- | --- |
| 认证（Authentication） | 确认加入域中的参与者身份可信 |
| 加密（Encryption） | 保护传输中的数据不被窃听 |
| 完整性（Integrity） | 确保数据在传输中未被篡改 |
| 访问控制（Access Control） | 限制某个节点能发布/订阅/响应哪些话题与服务 |

### 安全 enclave 与六类文件

**安全 enclave** 是一组策略与身份文件的封装单元，可以映射到一个节点、一个进程或一台设备。每个 enclave 目录由六类文件组成：

| 类别 | 文件 | 作用 |
| --- | --- | --- |
| 身份 | `identity_ca.cert.pem` | 身份证书颁发机构（CA），作为信任锚 |
| 身份 | `cert.pem` | 该 enclave 的身份证书，由身份 CA 签发 |
| 身份 | `key.pem` | 身份证书对应的私钥，仅本地持有 |
| 权限 | `permissions_ca.cert.pem` | 权限证书颁发机构，用于验证策略文件 |
| 权限 | `governance.p7s` | 域级别的保护策略（哪些话题需要加密/认证等） |
| 权限 | `permissions.p7s` | 该 enclave 的具体访问权限 |

两个最常见的环境变量：

```bash
export ROS_SECURITY_ENABLE=true          # 安全总开关，默认关闭
export ROS_SECURITY_STRATEGY=Enforce     # 配置不合法时拒绝启动；默认策略更宽松
export ROS_SECURITY_KEYSTORE=~/keystore  # 密钥库根目录
```

一个最小工作流：

```bash
# 1. 创建密钥库
ros2 security create_keystore demo_keystore

# 2. 为节点创建 enclave（生成证书与默认权限）
ros2 security create_enclave demo_keystore /talker_listener/talker
ros2 security create_enclave demo_keystore /talker_listener/listener

# 3. 启用安全并运行节点
export ROS_SECURITY_KEYSTORE=$PWD/demo_keystore
export ROS_SECURITY_ENABLE=true
export ROS_SECURITY_STRATEGY=Enforce
ros2 run demo_nodes_cpp talker --ros-args --enclave /talker_listener/talker
```

> 安全默认关闭；只放文件但不设置 `ROS_SECURITY_ENABLE=true` 不会生效。生产部署时应结合 `Enforce` 策略并规划 enclave 的粒度与权限最小化。详细流程见 [SROS2 安全](/concepts/engineering/security)。

## 可观测性：日志、统计、录包与追踪

### 日志：三种输出目标

ROS 2 节点日志（`DEBUG / INFO / WARN / ERROR / FATAL`）默认同时输出到：

1. **控制台**（stderr，可通过环境变量改为 stdout）；
2. **磁盘日志文件**（默认 `~/.ros/log`，可用 `ROS_LOG_DIR` / `ROS_HOME` 修改）；
3. **`/rosout` 话题**（网络中的其它节点与工具可订阅）。

每个输出目标都可以按节点单独关闭（例如通过节点选项 `--disable-rosout-logs` 节省带宽）。日志配置是进程级环境变量 + 节点级选项的组合。C++ 中使用 `RCLCPP_INFO(get_logger(), ...)` 等宏，并支持 `_ONCE`、`_THROTTLE` 等变体。详见 [日志系统](/concepts/tools/logging)。

### Topic Statistics：判断消息流是否健康

当订阅启用 topic statistics 后，ROS 2 会按移动窗口统计两类指标并发布 `MetricsMessage`：

- **Message age（消息年龄）**：消息从发布到被接收的延迟（需要 header 中带时间戳）；
- **Message period（消息周期）**：相邻两条消息到达的时间间隔。

统计量包括平均值、最小值、最大值、标准差与样本数，计算使用常数时间与常数内存。默认发布周期为 1 秒，默认统计话题为 `/statistics`。当消息没有 header 时间戳时，统计值以 `NaN` 发布而不是静默不发布。

### rosbag2 与 tracing

- [rosbag2](/concepts/tools/rosbag)：录制与回放话题（以及 Jazzy 中支持的服务数据），用于复现现场问题、离线调试与回归测试；Jazzy 默认存储格式为 MCAP，可选 SQLite3。
- **ROS 2 tracing**：在 Linux 上可结合 LTTng 对节点执行与回调进行跟踪分析，定位延迟与调度问题。
- `ros2 doctor`、`rqt_graph`、`rqt_console` 等工具用于快速检查环境、计算图与日志。

## 实时性：目标与边界

“实时”不等于“快”，而是 **在可预测的截止时间内完成**。对机器人系统来说，控制回路、传感器融合或安全停机路径往往有明确的时延上限。ROS 2 可以在实时系统中使用，但需要理解并处理以下约束：

| 约束来源 | 现象 | 应对方向 |
| --- | --- | --- |
| 通用 Executor 调度语义 | 回调顺序不确定，难以做时序分析 | 使用回调组隔离关键路径；考虑 `rclcpp::WaitSet` 自行控制执行顺序 |
| 动态内存与锁 | 回调中分配/释放内存、共享数据加锁可能造成抖动 | 预分配或使用实时安全分配器；减少锁竞争 |
| 线程优先级反转 | 低优先级回调阻塞高优先级回调 | 线程池/Executor 隔离 + 操作系统优先级设置；参考 `rclcpp` WaitSet 与 `rclc` Executor |
| DDS/网络与 QoS | 不可靠网络、队列积压 | 调整 Reliability / History / Deadline / Liveliness 等 QoS；使用进程内通信 |
| 操作系统 | 普通 Linux 内核调度抖动 | RT-Preempt 内核、CPU 亲和性、内存锁定等系统级调优 |

**何时需要认真考虑实时性**：高频硬实时控制（如 >1 kHz 的电机/力控回路）、安全关键停机路径、严格延迟上限的感知链路。普通上层应用（导航、任务编排、可视化）通常不需要硬实时，优先保证架构清晰与可观测性。

更完整的执行器对比与实时改造方案见 [实时性与确定性](/concepts/engineering/realtime)。

## 关联阅读

- 安全：[SROS2 安全](/concepts/engineering/security)
- 观测：[日志系统](/concepts/tools/logging) · [调试与可视化](/concepts/tools/debugging) · [rosbag2](/concepts/tools/rosbag)
- 实时：[实时性与确定性](/concepts/engineering/realtime) · [执行模型](/architecture/execution)

## 官方文档

- [About Security](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Security.html)
- [About Logging](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Logging.html)
- [About Topic Statistics](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Topic-Statistics.html)
- [Real-Time Programming](https://docs.ros.org/en/jazzy/Tutorials/Demos/Real-Time-Programming.html)
- [ROS 2 Tracing](https://docs.ros.org/en/jazzy/Tutorials/Advanced/ROS2-Tracing-Trace-and-Analyze.html)
