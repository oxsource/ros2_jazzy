---
title: rosbag2
description: rosbag2 录制与回放话题及服务数据，用于复现现场问题与离线调试；理解命令、MCAP/SQLite3 存储、QoS 覆盖、时钟与 C++ Writer/Reader API。
---

# rosbag2

> **一句话理解**：`rosbag2` 是 ROS 2 的数据录制与回放系统：把话题消息（以及 Jazzy 中支持的服务数据）录制成包文件，之后可以按原始或调整后的速度回放，用于复现问题、离线调试与回归测试。

## 为什么需要它

机器人现场问题往往难以复现：

- 传感器数据只在特定路段出现异常；
- 算法偶发失败，但重现需要真实硬件；
- 回放旧数据验证新算法是否真的更好。

`rosbag2` 像一台“ROS 数据录像机”：

- 录制时它只是普通订阅者（以及服务端/客户端角色），不会打断原有数据流；
- 回放时它变成发布者，把消息重新注入计算图；
- 录制文件在 Jazzy 默认使用 **MCAP** 格式（仍可选 SQLite3）。

## 核心机制

### 录制与存储

`ros2 bag record` 为每个指定的话题创建一个订阅者，把收到的消息与时间戳写入存储文件，并生成 `metadata.yaml`：

```bash
# 录制指定话题，输出到目录 lidar_run
ros2 bag record -o lidar_run /scan /odom /tf /tf_static

# 录制所有话题
ros2 bag record -a -o all_topics

# 指定存储插件（Jazzy 默认是 mcap，可选 sqlite3）
ros2 bag record --storage sqlite3 -o old_format /scan

# 录制服务数据（Jazzy 支持）
ros2 bag record --service /add_two_ints -o srv_run
ros2 bag record --all-services -o all_services_run
```

常用录制选项：

| 选项 | 作用 |
| --- | --- |
| `-o, --output` | 指定输出目录名（目录内包含存储文件与 `metadata.yaml`） |
| `-a, --all` | 录制所有话题 |
| `-b, --max-bag-size` | 按大小分割（字节） |
| `-d, --max-bag-duration` | 按时间分割（秒） |
| `--storage` | 选择存储插件（`mcap` / `sqlite3`） |
| `--compression-mode` / `--compression-format` | 压缩（如 `file` + `zstd`） |
| `--qos-profile-overrides-path` | 按话题覆盖 QoS 配置 |

> 录制话题时 rosbag2 会尽量自适应发布者的 QoS，但遇到 Transient Local 等特殊 Durability 时可能仍需手动覆盖，否则录制不到数据。

### 查看与回放

```bash
# 查看包信息：话题、类型、消息数量、时长、大小、存储格式
ros2 bag info lidar_run

# 以原速回放
ros2 bag play lidar_run

# 半速回放、循环回放
ros2 bag play lidar_run --rate 0.5
ros2 bag play lidar_run --loop

# 只回放某些话题，排除某些话题
ros2 bag play lidar_run --topics /scan /tf
ros2 bag play lidar_run --exclude-topics /tf_static

# 回放服务请求（让服务端重新处理录制时的请求）
ros2 bag play --publish-service-requests srv_run
```

回放时的时钟与频率：

- `--rate` 调整发布频率（2.0 更快，0.5 更慢）；
- `--clock`（如 `--clock 40`）在回放期间以固定频率发布 `/clock`，配合节点参数 `use_sim_time:=true` 可以模拟时间推进；
- `--loop` 循环回放，适合长时间演示或重复测试。

### QoS 覆盖

录制/回放本质上是发布者/订阅者，必须满足 QoS 兼容性。官方 How-To 给出的覆盖文件 schema 是按话题名配置策略，例如录制一个 `Transient Local` 的话题或与 `Best Effort` 订阅者对接：

```yaml
# qos_override.yaml
/talker:
  reliability: best_effort
  history: keep_all

/static_map:
  durability: transient_local
  history: keep_all
```

```bash
ros2 bag record -a -o my_bag --qos-profile-overrides-path qos_override.yaml
ros2 bag play my_bag --qos-profile-overrides-path qos_override.yaml
```

如果回放时节点收不到消息，优先检查：

1. 节点是否设置了与回放 QoS 兼容的配置；
2. 是否需要 `--qos-profile-overrides-path` 调整回放端的 Reliability / Durability；
3. 回放时是否改变了话题名（可用重映射 `-m` / `--remap`）。

### C++ API：在节点内录制与读取

除 CLI 外，rosbag2 还提供 C++ API：可以在业务节点内直接录制，也可以读取 bag 做回放、转换或测试数据源。

**在节点内录制（`rosbag2_cpp::Writer`）**

关键做法：订阅回调直接接收 `rclcpp::SerializedMessage`，避免“反序列化再序列化”的开销，并用 `Writer::write()` 写入指定话题与时间戳。最小示例（基于官方教程）：

```cpp
#include <memory>
#include <rclcpp/rclcpp.hpp>
#include <std_msgs/msg/string.hpp>
#include <rosbag2_cpp/writer.hpp>

class SimpleBagRecorder : public rclcpp::Node
{
public:
  SimpleBagRecorder() : Node("simple_bag_recorder")
  {
    writer_ = std::make_unique<rosbag2_cpp::Writer>();
    writer_->open("my_bag");  // 默认生成 MCAP 格式

    subscription_ = create_subscription<std_msgs::msg::String>(
      "chatter", 10,
      [this](std::shared_ptr<const rclcpp::SerializedMessage> msg) {
        writer_->write(msg, "chatter", "std_msgs/msg/String", this->now());
      });
  }

private:
  rclcpp::Subscription<std_msgs::msg::String>::SharedPtr subscription_;
  std::unique_ptr<rosbag2_cpp::Writer> writer_;
};

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<SimpleBagRecorder>());
  rclcpp::shutdown();
  return 0;
}
```

- `writer_->open("my_bag")` 使用默认存储选项（Jazzy 为 MCAP）与默认转换选项（不转换序列化格式）；目标目录已存在时需要先删除或换路径。
- 时间戳由调用方提供：常用“接收时刻”`this->now()`，也可用数据自身的 header 时间。
- 构建依赖：`rclcpp`、`rosbag2_cpp`、`std_msgs`，在 CMake 中 `ament_target_dependencies(... rclcpp rosbag2_cpp std_msgs)`。

**读取 bag 并发布/转换（`rosbag2_transport::ReaderWriterFactory` + `rclcpp::Serialization`）**

读取时可通过 `ReaderWriterFactory::make_reader(storage_options)` 创建 reader，循环 `has_next()` / `read_next()` 获取序列化消息，再用 `rclcpp::Serialization<T>` 反序列化并按需发布：

```cpp
#include <chrono>
#include <memory>
#include <string>
#include "rclcpp/rclcpp.hpp"
#include "rclcpp/serialization.hpp"
#include "rosbag2_transport/reader_writer_factory.hpp"
#include "std_msgs/msg/string.hpp"

class BagPlayback : public rclcpp::Node
{
public:
  explicit BagPlayback(const std::string & bag_path) : Node("bag_playback")
  {
    publisher_ = create_publisher<std_msgs::msg::String>("chatter", 10);

    rosbag2_storage::StorageOptions storage_options;
    storage_options.uri = bag_path;
    reader_ = rosbag2_transport::ReaderWriterFactory::make_reader(storage_options);
    reader_->open(storage_options);

    timer_ = create_wall_timer(
      std::chrono::milliseconds(100),
      [this]() { publish_next(); });
  }

private:
  void publish_next()
  {
    while (reader_->has_next()) {
      auto msg = reader_->read_next();
      if (msg->topic_name != "chatter") {
        continue;
      }
      rclcpp::SerializedMessage serialized(*msg->serialized_data);
      auto out = std::make_shared<std_msgs::msg::String>();
      serialization_.deserialize_message(&serialized, out.get());
      publisher_->publish(*out);
      break;
    }
  }

  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr publisher_;
  std::unique_ptr<rosbag2_cpp::Reader> reader_;
  rclcpp::Serialization<std_msgs::msg::String> serialization_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char ** argv)
{
  if (argc != 2) {
    return 1;
  }
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<BagPlayback>(argv[1]));
  rclcpp::shutdown();
  return 0;
}
```

- 读取流程：`StorageOptions.uri` 指定 bag → `make_reader()` → `open()` → `has_next()`/`read_next()`；`msg->topic_name` 与 `msg->serialized_data` 是核心元数据与负载。
- 反序列化需要匹配消息类型；CMake 中依赖 `rclcpp` 与 `rosbag2_transport`（以及对应消息包）。
- 若只是播放/检查整个 bag，直接用 `ros2 bag play`、`ros2 bag info` 更简单；需要自定义过滤、转话题或接入其他节点逻辑时再用 C++ API。

## 典型调试工作流

```text
现场 / 仿真                          离线开发机
┌──────────────────────┐            ┌─────────────────────────────┐
│ ros2 bag record -a   │  ──复制──▶ │ ros2 bag info               │
│ 复现一次异常行为      │            │ ros2 bag play --rate 0.5    │
└──────────────────────┘            │ 启动新算法节点 + rqt_graph   │
                                    │ ros2 topic echo /scan 对比  │
                                    └─────────────────────────────┘
```

## 常见误区

::: warning rosbag2 使用中的高频坑
- **以为录了全量话题但实际漏录**：`-a` 也只能录到录制启动后出现的、被发现的话题；录制前确认 `ros2 bag info` 中的话题列表与数量。
- **QoS 不兼容导致空包**：录制/回放端与业务节点的 QoS 不匹配时收不到数据；必要时用覆盖 YAML。
- **大包撑爆磁盘**：高频图像/点云录包体积增长很快；使用 `-b` / `-d` 分割、压缩，或只录需要的 topics。
- **回放时 `use_sim_time` 没配好**：需要仿真时间的节点不会自动使用 `/clock`；要设 `use_sim_time:=true` 并加 `--clock`。
- **以为回放会重放服务端计算**：录制服务数据保存的是请求与响应内容；`--publish-service-requests` 是把请求重新发给在线服务端，需要有服务端存在。
- **直接编辑/重命名包目录里的文件**：`metadata.yaml` 与存储文件需要保持一致；需要裁剪/合并可用 rosbag2 工具或重新录制。
:::

## 与周边概念的关系

- **前置**：[话题](/concepts/basics/topics) · [服务](/concepts/basics/services) · [ros2 CLI 工具链](/concepts/tools/cli)
- **相关**：[QoS](/concepts/runtime/qos) · [调试与可视化](/concepts/tools/debugging) · [日志系统](/concepts/tools/logging)
- **架构**：[安全、可观测性与实时性](/architecture/security-realtime)

## 官方文档

- [Recording and Playing Back Data](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html)
- [Recording a Bag from a Node (C++)](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Recording-A-Bag-From-Your-Own-Node-CPP.html)
- [Reading from a Bag File (C++)](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Reading-From-A-Bag-File-CPP.html)
- [Overriding QoS Policies for Recording and Playback](https://docs.ros.org/en/jazzy/How-To-Guides/Overriding-QoS-Policies-For-Recording-And-Playback.html)
- [rosbag2 README (Jazzy)](https://github.com/ros2/rosbag2/tree/jazzy)
