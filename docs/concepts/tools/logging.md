---
title: 日志系统
description: ROS 2 日志分级输出到控制台、磁盘与 /rosout；掌握 rclcpp 日志宏、logger 层次、环境变量与节点级配置。
---

# 日志系统

> **一句话理解**：ROS 2 日志系统把带级别的日志同时送到**控制台、磁盘文件与 `/rosout` 话题**；每个节点有层级化的 logger，可用环境变量、节点选项与命令行灵活控制输出级别与目标。

## 为什么需要它

C++ 里当然可以直接 `std::cout` / `printf`，但 ROS 2 日志系统解决的是系统级问题：

- **级别**：DEBUG / INFO / WARN / ERROR / FATAL，可按模块与运行环境过滤；
- **多目标**：终端实时查看、磁盘保留历史、`/rosout` 供网络中的监控工具（如 `rqt_console`）订阅；
- **logger 层次**：节点 logger 自动带命名空间与节点名，可单独调高某个模块的日志级别；
- **线程安全与统一格式**：与 ROS 2 工具链一致，不污染 stdout 数据输出。

## 核心机制

### 级别与 logger 层次

日志级别从低到高依次为：

`DEBUG` → `INFO` → `WARN` → `ERROR` → `FATAL`

每个 logger 有一个阈值级别：只有**大于等于**该级别的日志才会被处理输出。

- 每个节点自动拥有一个 logger，名称包含节点的命名空间与名称（外部重映射节点名后，logger 名也会反映变化）；
- logger 名称构成层级：例如 `abc`、`abc.def`、`abc.ghi.jkl`。如果 `abc.def` 没有单独设置级别，就继承父级 `abc` 的级别；改变 `abc` 的级别会影响所有未显式设置的后代；
- 可以创建非节点 logger 来给特定模块命名。

### 三类输出目标

默认情况下，节点日志会同时输出到：

1. **控制台**（默认 stderr，可用环境变量改为 stdout）；
2. **磁盘日志文件**（默认 `~/.ros/log` 下，由 `rcl_logging_spdlog` 写入）；
3. **`/rosout` 话题**（通过网络供其它节点与工具订阅）。

每个目标都可以按节点单独禁用（通过节点选项或命令行）：

| 节点选项 / 命令行参数 | 作用 |
| --- | --- |
| `--log-level talker:=DEBUG` | 设置特定 logger（如节点 `talker`）的日志级别 |
| `--disable-stdout-logs` | 关闭控制台输出（注意：在 ROS 2 日志语境里 stdout 泛指控制台输出目标） |
| `--disable-rosout-logs` | 关闭向 `/rosout` 发布日志，可节省网络带宽 |
| `--disable-external-lib-logs` | 关闭外部日志库（磁盘文件）输出 |
| `--log-config-file <file>` | 使用外部日志配置文件（格式取决于后端） |

### 常用环境变量

环境变量是**进程级**的，会影响该进程中的所有节点：

| 变量 | 作用 |
| --- | --- |
| `ROS_LOG_DIR` | 磁盘日志目录；非空时直接使用该目录 |
| `ROS_HOME` | ROS 主目录；未设置 `ROS_LOG_DIR` 时使用 `$ROS_HOME/.log` |
| `RCUTILS_LOGGING_USE_STDOUT` | 1 输出到 stdout，0/未设置输出到 stderr |
| `RCUTILS_LOGGING_BUFFERED_STREAM` | 0 强制无缓冲，1 强制行缓冲 |
| `RCUTILS_COLORIZED_OUTPUT` | 0 禁用颜色，1 强制启用颜色 |
| `RCUTILS_CONSOLE_OUTPUT_FORMAT` | 自定义输出字段：`{severity}`、`{name}`、`{message}`、`{function_name}`、`{file_name}`、`{time}`、`{date_time_with_ms}`、`{line_number}` 等 |

### 日志子系统分层

官方架构图中日志子系统由五部分组成：

| 层 | 职责 |
| --- | --- |
| `rcutils` | 格式化日志并按格式输出到控制台（进程级） |
| `rcl_logging_spdlog` | 实现外部日志接口，把日志写入磁盘文件（基于 spdlog） |
| `rcl` | 决定日志发往哪些目标（控制台 / 磁盘 / 通过 RMW 发到 `/rosout`） |
| `rclcpp` | 提供 `RCLCPP_*` 宏；检查级别并按配置输出（内部有全局锁） |
| `rclpy` | Python 侧对应接口（本手册不展开） |

## C++ 最小示例

```cpp
#include <chrono>
#include <memory>
#include <string>

#include "rclcpp/rclcpp.hpp"

class LoggingNode : public rclcpp::Node
{
public:
  LoggingNode() : Node("logging_node")
  {
    RCLCPP_INFO(get_logger(), "node started");
    RCLCPP_DEBUG(get_logger(), "debug message is hidden by default");

    RCLCPP_WARN_STREAM(get_logger(), "stream style: value = " << 42);
    RCLCPP_ERROR(get_logger(), "formatted error: %s", std::string("bad config").c_str());

    timer_ = create_wall_timer(
      std::chrono::milliseconds(200),
      [this]() {
        // 每 1000 毫秒最多输出一次，避免刷屏
        RCLCPP_INFO_THROTTLE(
          get_logger(), *get_clock(), 1000, "throttled heartbeat");
      });
  }

private:
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<LoggingNode>());
  rclcpp::shutdown();
  return 0;
}
```

常用 `rclcpp` 日志宏家族：

- `RCLCPP_{DEBUG,INFO,WARN,ERROR,FATAL}`：printf 风格；
- `RCLCPP_*_STREAM`：C++ 流风格（`<<`）；
- `RCLCPP_*_ONCE`：同一次运行只输出一次；
- `RCLCPP_*_THROTTLE(logger, clock, duration_ms, fmt...)`：限流输出；
- `RCLCPP_*_SKIPFIRST`、`RCLCPP_*_EXPRESSION`、`RCLCPP_*_FUNCTION`：跳过首次、表达式/函数条件控制。

要点：

- 首个参数是 `rclcpp::Logger`，通常用节点成员函数 `get_logger()` 获取；它会自动带节点名与命名空间。
- printf 风格格式化时，`std::string` 要传 `.c_str()`；C++ 流风格更安全，推荐优先使用 `_STREAM`。

## 用 CLI 控制与观察日志

```bash
# 运行时把 talker 的日志级别调到 DEBUG
ros2 run demo_nodes_cpp talker --ros-args --log-level talker:=DEBUG

# 关闭控制台日志（只保留磁盘与 /rosout）
ros2 run demo_nodes_cpp talker --ros-args --disable-stdout-logs

# 关闭 /rosout 日志以节省网络带宽
ros2 run demo_nodes_cpp talker --ros-args --disable-rosout-logs

# 通过网络查看所有节点的 /rosout 日志
ros2 topic echo /rosout

# 图形界面查看与过滤（需安装 rqt_console）
ros2 run rqt_console rqt_console
```

## 常见误区

::: warning 日志使用中的高频坑
- **用 `std::cout` 打印 ROS 日志**：不会进入 `/rosout`，没有级别与时间，也无法被 `rqt_console` 或 `--log-level` 管理；节点代码统一用 `RCLCPP_*`。
- **认为 DEBUG 默认会输出**：默认级别通常是 INFO，DEBUG 日志会被过滤；需要显式设置 `--log-level node:=DEBUG`。
- **`--log-level` 名字写错**：参数是 logger 名（通常是节点名或带命名空间的完整 logger 名）；重映射节点名后以实际 logger 名为准。
- **高频循环里无节流打印**：日志有格式化与全局锁开销，高频日志会严重拖慢实时回调；使用 `_THROTTLE` / `_ONCE` 或降低级别。
- **在实时关键路径里打日志**：文件 IO 与锁可能造成抖动；实时回调里避免同步日志，或关闭外部日志库输出。
- **忽略 `/rosout` 带宽**：大量节点高频日志会占用网络；必要时 `--disable-rosout-logs`。
- **环境变量改了却没生效**：环境变量是进程级，修改后需要重启节点；节点级选项（如日志级别）与进程级环境变量要分清。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [ros2 CLI 工具链](/concepts/tools/cli)
- **相关**：[调试与可视化](/concepts/tools/debugging)（`rqt_console`） · [rosbag2](/concepts/tools/rosbag)
- **架构**：[安全、可观测性与实时性](/architecture/security-realtime)

## 官方文档

- [About Logging](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Logging.html)
- [Logging and Logger Configuration Demo](https://docs.ros.org/en/jazzy/Tutorials/Demos/Logging-and-logger-configuration.html)
- [Using rqt_console](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Using-Rqt-Console/Using-Rqt-Console.html)
