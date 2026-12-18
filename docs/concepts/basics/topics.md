---
title: 话题 Topic
description: 话题是匿名、强类型、异步的发布/订阅通道，适合连续数据流；掌握 rclcpp 发布订阅、CLI 内省与常见坑。
---

# 话题 Topic

> **一句话理解**：话题是 ROS 2 中**匿名、强类型、异步的一对多/多对多发布/订阅通道**，适合传感器数据、里程计、机器人状态等连续数据流。

## 为什么需要它

机器人系统里大量数据是“持续产生、谁需要谁订阅”的：

- 激光雷达不断产生扫描数据；
- 里程计持续发布位姿；
- 诊断节点周期性广播系统状态。

如果每个消费者都直接连接每个生产者，系统会变成一张脆弱的点对点网络。话题用**一个名称**解耦生产者与消费者：

- 发布者只管往 `/scan` 发，不需要知道有没有订阅者；
- 订阅者只管订阅 `/scan`，不需要知道数据来自哪台设备；
- 新增一个录制节点（`ros2 bag record`）只是多一个订阅者，不影响现有链路。

## 核心机制

### 三个关键词

| 特性 | 含义 | 带来的结果 |
| --- | --- | --- |
| **发布/订阅** | 发布者与订阅者通过同一个话题名找到彼此 | 同一话题可有 0..N 个发布者与 0..N 个订阅者；发布一条消息，所有匹配订阅者都会收到 |
| **匿名** | 订阅者通常不知道（也不关心）消息来自哪个发布者 | 生产者可以被替换、增加或移除，而消费者无需修改；需要区分来源时可使用 topic key 或消息内标识 |
| **强类型** | 话题的消息类型由 `.msg` 定义并在各层校验 | 类型不一致的发布者与订阅者不会连接；字段语义（如角速度单位 rad/s）由接口约定保证 |

### 连接条件

两个实体能通过话题通信，需要同时满足：

1. 同一个 `ROS_DOMAIN_ID` 且网络可达；
2. 话题名称（含命名空间）一致；
3. 消息类型一致；
4. [QoS](/concepts/runtime/qos) 兼容（发布者提供的能力不弱于订阅者请求的要求）。

任何一条不满足时，发布者照常发布，但订阅者收不到——而且通常**不会报错**。

### 命名

话题使用分层名称，可以把节点放进命名空间来隔离多机器人或多实例：

```text
/robot1/scan          绝对名称
scan                  相对名称：相对于所属节点命名空间解析
```

运行时重映射可以在不改代码的情况下替换话题名：

```bash
ros2 run my_pkg lidar_node --ros-args -r /scan:=/robot1/scan
```

## C++ 最小示例

下面的节点在同一个进程里同时发布和订阅 `chatter` 话题：

```cpp
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class PubSubNode : public rclcpp::Node
{
public:
  PubSubNode() : Node("pubsub_node")
  {
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);

    sub_ = create_subscription<std_msgs::msg::String>(
      "chatter", 10,
      [this](const std_msgs::msg::String::SharedPtr msg) {
        RCLCPP_INFO(get_logger(), "heard: %s", msg->data.c_str());
      });

    timer_ = create_wall_timer(
      std::chrono::seconds(1),
      [this]() {
        std_msgs::msg::String msg;
        msg.data = "hello topic";
        pub_->publish(msg);
      });
  }

private:
  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::Subscription<std_msgs::msg::String>::SharedPtr sub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<PubSubNode>());
  rclcpp::shutdown();
  return 0;
}
```

要点：

- `create_publisher<MsgType>("topic_name", queue_size)` 中的 `10` 是历史深度（KeepLast），属于 QoS 的一部分。
- 订阅回调参数推荐用 `const MsgType::SharedPtr` 或 `const MsgType&`，避免不必要的拷贝。
- 发布者与订阅者类型必须完全一致（例如都用 `std_msgs::msg::String`）。

## 用 CLI 观察与调试话题

```bash
# 查看当前所有话题与类型
ros2 topic list -t

# 查看话题的发布者、订阅者、类型与 QoS（排障必用）
ros2 topic info /chatter --verbose

# 实时打印消息内容
ros2 topic echo /chatter

# 手动发布一条消息
ros2 topic pub /chatter std_msgs/msg/String "{data: 'hello'}" --once

# 查看发布频率
ros2 topic hz /chatter

# 查看带宽占用
ros2 topic bw /chatter
```

`ros2 topic pub` 默认使用较可靠的 QoS；如果订阅端是 Best Effort 且你手动发布时想确保兼容，可通过 `--qos-reliability best_effort` 等参数调整（具体参数可用 `ros2 topic pub -h` 查看）。

## 常见误区

::: warning 话题使用中的高频坑
- **“没有订阅者时发布者会阻塞”**：不会。发布者只负责把消息交给中间件；没人订阅时消息被丢弃或按 QoS 处理。
- **“队列深度 10 表示最多存 10 条历史消息”**：它表示在 KeepLast 策略下最多保留最近 10 条未处理样本；如果回调处理慢，新样本会挤掉旧样本，而不是无限排队。
- **“QoS 不兼容会有错误提示”**：默认没有运行时错误，只是连接不会建立。用 `ros2 topic info /xxx --verbose` 对比双方 QoS，或检查 `ros2 doctor`。
- **“话题适合请求-响应”**：话题没有返回值。需要结果请用 [服务](/concepts/basics/services)，需要过程反馈与取消请用 [动作](/concepts/basics/actions)。
- **“大消息也无所谓”**：高频大消息（点云、图像）要注意带宽、拷贝与序列化开销；可考虑进程内通信或零拷贝。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [接口与消息 Interfaces](/concepts/basics/interfaces)
- **同层**：[服务 Service](/concepts/basics/services) · [动作 Action](/concepts/basics/actions)
- **深入**：[QoS](/concepts/runtime/qos) · [发现与 Domain ID](/concepts/runtime/discovery-domain) · [执行器与回调组](/concepts/runtime/executors) · [rosbag2](/concepts/tools/rosbag)

## 官方文档

- [About Topics](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Topics.html)
- [Understanding ROS 2 Topics](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html)
- [Writing a Simple C++ Publisher and Subscriber](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Publisher-And-Subscriber.html)
