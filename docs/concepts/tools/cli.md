---
title: ros2 CLI 工具链
description: ros2 命令行是观察、运行与调试 ROS 2 系统的统一入口；掌握节点、话题、服务、动作、参数、包与 daemon 的常用命令。
---

# ros2 CLI 工具链

> **一句话理解**：`ros2` 命令行是 ROS 2 的内省与操作入口：不写一行代码，就能看到计算图、检查 QoS、手动发布消息、调用服务、读写参数、录制数据与诊断环境。

## 为什么需要它

开发 ROS 2 时，大量时间花在回答这些具体问题上：

- “我的节点启动了吗？它在订阅什么？”
- “为什么发布者在发，订阅者收不到？”
- “服务的请求类型是什么？我手动调用一下试试。”
- “参数现在是什么值？改一下会怎样？”
- “环境里 RMW 和 Domain ID 配置对吗？”

`ros2` CLI 用一个统一入口回答这些问题。它本身是一个可扩展框架：已安装的包（如 `sros2`、`rosbag2`、`ros2component`）会自动注册子命令。

## 核心机制

### 常用子命令地图

| 子命令 | 作用 | 常用示例 |
| --- | --- | --- |
| `node` | 内省节点 | `ros2 node list`、`ros2 node info /talker` |
| `topic` | 内省/发布话题 | `ros2 topic list -t`、`info --verbose`、`echo`、`pub`、`hz`、`bw` |
| `service` | 内省/调用服务 | `ros2 service list -t`、`type`、`find`、`call` |
| `action` | 内省/发送动作目标 | `ros2 action list -t`、`info`、`send_goal --feedback` |
| `param` | 读写参数 | `ros2 param list`、`get`、`set`、`dump`、`load`、`describe` |
| `interface` | 查看接口定义 | `ros2 interface list`、`ros2 interface show std_msgs/msg/String` |
| `pkg` | 包与可执行文件 | `ros2 pkg list`、`executables my_pkg`、`prefix my_pkg` |
| `run` | 运行单个可执行文件 | `ros2 run demo_nodes_cpp talker` |
| `launch` | 运行 launch 文件 | `ros2 launch my_pkg demo.launch.py` |
| `bag` | 录制/回放/查看数据 | `ros2 bag record`、`play`、`info` |
| `component` | 组件容器管理 | `ros2 component list`、`types`、`load`、`unload` |
| `lifecycle` | 生命周期节点管理 | `ros2 lifecycle nodes`、`list`、`get`、`set` |
| `doctor` | 环境与配置诊断 | `ros2 doctor`、`ros2 doctor --report`（`wtf` 是别名） |
| `daemon` | 管理发现缓存守护进程 | `ros2 daemon status`、`stop`、`start` |
| `multicast` | 测试组播连通性 | `ros2 multicast send` / `receive` |
| `security` | SROS2 密钥与权限管理 | `ros2 security create_keystore`、`create_enclave`、`create_permission` |
| `trace` | 执行跟踪（仅 Linux，需 tracing 支持） | `ros2 trace` |

查看完整列表与帮助：

```bash
ros2 --help
ros2 topic --help
ros2 topic pub --help
```

### 一次典型的内省排障流程

假设你启动了 talker 和 listener，但 listener 没收到消息：

```bash
# 1. 节点是否在线？处于哪个 Domain？（先确认两端 ROS_DOMAIN_ID 相同）
ros2 node list
ros2 node info /talker

# 2. 话题是否存在，类型是什么？
ros2 topic list -t

# 3. 发布者/订阅者数量、类型与 QoS 是否匹配？（关键一步）
ros2 topic info /chatter --verbose

# 4. 能否看到消息？发布频率是多少？
ros2 topic echo /chatter
ros2 topic hz /chatter

# 5. 手动发布一条相同类型的消息，判断问题在发布端还是订阅端
ros2 topic pub /chatter std_msgs/msg/String "{data: 'hello'}" --once

# 6. 环境是否正常？
ros2 doctor --report
```

### CLI 与 daemon 缓存

`ros2 node list`、`ros2 topic list` 等内省命令查询的是本地后台 **ROS 2 daemon** 维护的计算图缓存，而不是每次都重新扫描网络：

- 首次运行内省命令时 daemon 自动启动；
- daemon 通过本机回环通信，使用 `ROS_DOMAIN_ID` 偏移端口，**每个域一个实例**；
- 切换 Domain 或发现结果明显滞后时：

```bash
ros2 daemon status
ros2 daemon stop
# 下次命令会自动拉起，或手动 ros2 daemon start
```

- 调试发现过程可在前台运行 `_ros2_daemon --ros-domain-id 0 --rmw-implementation rmw_fastrtps_cpp` 观察日志。

### 运行节点与参数传递

`ros2 run` 后接包名与可执行文件名；ROS 2 参数与重映射通过 `--ros-args` 传入：

```bash
ros2 run my_pkg my_node --ros-args \
  -r __ns:=/robot1 \
  -r /old_topic:=/robot1/new_topic \
  -p max_speed:=0.8
```

注意 `--ros-args` 及其参数必须放在可执行文件之后；`--` 可用来分隔普通程序参数与 ROS 参数。

## 常见误区

::: warning CLI 使用中的高频坑
- **没有 source 环境**：新终端忘记 `source /opt/ros/jazzy/setup.bash` 与 `source install/setup.bash`，会找不到 `ros2` 命令或自己的包。
- **把 CLI 输出当实时网络扫描**：daemon 有缓存延迟；确认 Domain 一致，必要时重启 daemon。
- **YAML/JSON 参数引号写错**：`ros2 topic pub`、`ros2 service call` 的消息内容按 YAML 解析，字段要写对（如 `"{data: 'hello'}"`），复杂嵌套可用 `-h` 查看示例。
- **以为 `ros2 topic echo` 一定收到消息**：CLI 默认 QoS 可能与话题不匹配（如 Transient Local / Best Effort）；可查看 `--help` 中的 QoS 覆盖选项。
- **误用 `ros2 node info` 判断 QoS**：它列出节点接口，但不展示每个端点的 QoS 细节；查 QoS 用 `ros2 topic info --verbose`。
- **在错误的域里排查**：`ROS_DOMAIN_ID` 不一致时，两个终端看到的是两个互不相干的世界。
:::

## 与周边概念的关系

- **前置**：[节点](/concepts/basics/nodes) · [话题](/concepts/basics/topics) · [服务](/concepts/basics/services) · [动作](/concepts/basics/actions) · [参数](/concepts/basics/parameters)
- **后续**：[rosbag2](/concepts/tools/rosbag) · [日志系统](/concepts/tools/logging) · [调试与可视化](/concepts/tools/debugging)
- **排障相关**：[发现与 Domain ID](/concepts/runtime/discovery-domain) · [QoS](/concepts/runtime/qos)

## 官方文档

- [About Command-Line Tools](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Command-Line-Tools.html)
- [Configuring ROS 2 Environment](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Configuring-ROS2-Environment.html)
- [Getting Started with ros2doctor](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Getting-Started-With-Ros2doctor.html)
