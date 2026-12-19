---
title: tf2 坐标变换
description: tf2 维护随时间变化的坐标系树，支持广播、监听与任意时刻的坐标变换查询；理解 frame、buffer、静态/动态变换、MessageFilter 与四元数排错。
---

# tf2 坐标变换

> **一句话理解**：tf2 是 ROS 2 的坐标变换库：它把机器人各坐标系（`map`、`odom`、`base_link`、`laser`、`camera`...）之间的关系按时间缓存成一棵树，让你可以在任意时刻把点、向量、位姿从一个坐标系变换到另一个坐标系。

## 为什么需要它

机器人上几乎所有数据都带坐标系：

- 激光雷达点云在 `laser` 坐标系；
- 相机图像对应 `camera_link`；
- 轮式里程计给出 `odom → base_link` 的位姿；
- 规划器在 `map` 坐标系下工作。

当雷达检测到一个障碍物，控制节点需要知道它在 `base_link` 或 `map` 下的位置；机械臂抓取时，要把相机看到的目标位姿转换到夹爪坐标系。如果每个节点都自己推算坐标系关系，代码会重复且难以保持一致。

tf2 提供分布式、带时间戳的变换公共库：

- **广播者（Broadcaster）** 发布坐标系之间的变换；
- **监听者（Listener）** 维护带时间缓冲的变换树并查询任意两帧之间的变换；
- 所有 ROS 2 组件共享同一套坐标语义。

## 核心机制

### 坐标系树（Frame Tree）

- 每个坐标系是一个 **frame**；通常约定 `map` → `odom` → `base_link` → 各传感器/执行器 frame。
- 变换以**树**的形式组织：除根节点外，每个 frame 有一个父 frame；树必须连通才能查询任意两帧之间的变换。
- 每个变换都有时间戳；tf2 在缓冲中保存一段时间的历史（Buffer 的 cache duration 可配置），支持“5 秒前雷达到世界的位置”这类**时间旅行**查询。

### 广播者与监听者

| 角色 | 作用 | 常用类 / 工具 |
| --- | --- | --- |
| 动态广播者 | 持续发布随时间变化的变换（odom→base、关节状态） | `tf2_ros::TransformBroadcaster`、`robot_state_publisher` |
| 静态广播者 | 发布一次、假定永不变化的变换（传感器安装位置） | `tf2_ros::StaticTransformBroadcaster`、`static_transform_publisher` |
| 监听者 | 订阅 `/tf`、`/tf_static`，维护缓存并执行查询 | `tf2_ros::Buffer` + `tf2_ros::TransformListener` |

静态变换与动态变换使用不同话题（`/tf_static` 是 latched QoS 的 transient-local 话题），发布一次即可，节省带宽与查找开销。

### 查询变换

tf2 的查询 API 以 `lookupTransform(target_frame, source_frame, time)` 为核心：

- 返回“把数据从 `source_frame` 变换到 `target_frame`”的变换；
- `tf2::TimePointZero` 表示取当前可用的最新变换；
- 也可以传入具体时间戳，查询历史时刻的变换；
- 对带 `header.frame_id` 的 `Stamped` 消息，推荐使用 `buffer.transform(msg, target_frame)`，由 tf2 自动读取源 frame 并在结果中写入目标 frame。

> 注意方向：**发布的 `TransformStamped` 表示父 frame 到子 frame 的变换**（`header.frame_id` 为父，`child_frame_id` 为子），与“变换数据”的方向互为逆；调试变换方向时务必画图确认。

## C++ 最小示例

### 广播动态变换

```cpp
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/transform_stamped.hpp"
#include "tf2_ros/transform_broadcaster.h"

class LaserTfBroadcaster : public rclcpp::Node
{
public:
  LaserTfBroadcaster() : Node("laser_tf_broadcaster")
  {
    broadcaster_ = std::make_shared<tf2_ros::TransformBroadcaster>(this);

    timer_ = create_wall_timer(
      std::chrono::milliseconds(50),
      [this]() {
        geometry_msgs::msg::TransformStamped t;
        t.header.stamp = now();
        t.header.frame_id = "base_link";
        t.child_frame_id = "laser";

        // 雷达安装在 base_link 前方 0.25m、上方 0.1m（固定安装也可以改用 StaticTransformBroadcaster）
        t.transform.translation.x = 0.25;
        t.transform.translation.y = 0.0;
        t.transform.translation.z = 0.1;
        t.transform.rotation.w = 1.0;  // 无旋转（四元数）

        broadcaster_->sendTransform(t);
      });
  }

private:
  std::shared_ptr<tf2_ros::TransformBroadcaster> broadcaster_;
  rclcpp::TimerBase::SharedPtr timer_;
};
```

### 监听并查询变换

```cpp
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "tf2/exceptions.h"
#include "tf2_ros/buffer.h"
#include "tf2_ros/transform_listener.h"

class TfListenerNode : public rclcpp::Node
{
public:
  TfListenerNode() : Node("tf_listener_node")
  {
    buffer_ = std::make_unique<tf2_ros::Buffer>(get_clock());
    listener_ = std::make_shared<tf2_ros::TransformListener>(*buffer_);

    timer_ = create_wall_timer(
      std::chrono::seconds(1),
      [this]() {
        try {
          // 把 laser 坐标系下的数据变换到 base_link
          auto t = buffer_->lookupTransform("base_link", "laser", tf2::TimePointZero);
          RCLCPP_INFO(
            get_logger(), "laser -> base_link: x=%.2f y=%.2f z=%.2f",
            t.transform.translation.x, t.transform.translation.y,
            t.transform.translation.z);
        } catch (const tf2::TransformException& ex) {
          RCLCPP_WARN(get_logger(), "tf lookup failed: %s", ex.what());
        }
      });
  }

private:
  std::unique_ptr<tf2_ros::Buffer> buffer_;
  std::shared_ptr<tf2_ros::TransformListener> listener_;
  rclcpp::TimerBase::SharedPtr timer_;
};
```

使用静态变换时，把广播者换成 `tf2_ros::StaticTransformBroadcaster` 并只发送一次即可；`robot_state_publisher` 会根据 URDF 与关节状态自动发布机器人各连杆之间的变换。

常用 CLI：

```bash
# 手动发布一个静态变换（具体参数以 ros2 run tf2_ros static_transform_publisher --help 为准）
ros2 run tf2_ros static_transform_publisher --x 0.25 --y 0 --z 0.1 \
  --frame-id base_link --child-frame-id laser
```

## 进阶用法

### 时间戳与时间旅行

`lookupTransform(target_frame, source_frame, time)` 的第三个参数是**查询时刻**：

- `tf2::TimePointZero` / `tf2::TimePoint()` 表示“最新可用变换”；
- 传入具体时间（如 `this->now() - rclcpp::Duration::from_seconds(5.0)`）可以查询历史时刻的变换，只要该时间仍在 Buffer 缓存窗口内；
- 若需要把过去某个时刻的源 frame 与当前时刻的目标 frame 通过一个固定世界帧关联，可使用六参数高级 API：

```cpp
rclcpp::Time now = this->get_clock()->now();
rclcpp::Time when = now - rclcpp::Duration(5, 0);
try {
  auto t = tf_buffer_->lookupTransform(
    to_frame, now,      // 目标 frame 与目标时刻
    from_frame, when,   // 源 frame 与源时刻
    "world",            // 两个时刻之间保持不变的中间 frame
    50ms);
} catch (const tf2::TransformException & ex) {
  // 超出缓存历史或 TF 尚未就绪
}
```

时间旅行常见用途：让跟随者跟随“目标 5 秒前的位置”、对齐不同延迟的传感器数据。请求超出 Buffer 历史长度的时间会抛 `ExtrapolationException`；解决方式通常是增大 Buffer 缓存时长或修正时间源（`use_sim_time`）。

### `tf2_ros::MessageFilter`：等待变换就绪再处理消息

带时间戳的传感器/检测消息（如 `PointStamped`）到达时，对应的 TF 可能还没到。`tf2_ros::MessageFilter` 会先缓存订阅消息，等 `target_frame` 的变换可用后再调用回调，避免在回调里自己重试：

```cpp
#include <chrono>
#include <memory>
#include <string>

#include "geometry_msgs/msg/point_stamped.hpp"
#include "message_filters/subscriber.hpp"
#include "rclcpp/rclcpp.hpp"
#include "tf2_geometry_msgs/tf2_geometry_msgs.hpp"
#include "tf2_ros/buffer.hpp"
#include "tf2_ros/create_timer_ros.hpp"
#include "tf2_ros/message_filter.hpp"
#include "tf2_ros/transform_listener.hpp"

class PoseDrawer : public rclcpp::Node
{
public:
  PoseDrawer() : Node("pose_drawer")
  {
    target_frame_ = declare_parameter<std::string>("target_frame", "map");
    buffer_ = std::make_shared<tf2_ros::Buffer>(get_clock());

    // 在 waitForTransform 之前先设置 timer 接口，否则会抛 CreateTimerInterfaceException
    auto timer_interface = std::make_shared<tf2_ros::CreateTimerROS>(
      get_node_base_interface(), get_node_timers_interface());
    buffer_->setCreateTimerInterface(timer_interface);
    listener_ = std::make_shared<tf2_ros::TransformListener>(*buffer_);

    point_sub_.subscribe(this, "/detected_point");
    filter_ = std::make_shared<tf2_ros::MessageFilter<geometry_msgs::msg::PointStamped>>(
      point_sub_, *buffer_, target_frame_, 100,
      get_node_logging_interface(), get_node_clock_interface(),
      std::chrono::duration<int>(1));
    filter_->registerCallback(&PoseDrawer::on_point, this);
  }

private:
  void on_point(const geometry_msgs::msg::PointStamped::SharedPtr in)
  {
    try {
      geometry_msgs::msg::PointStamped out;
      buffer_->transform(*in, out, target_frame_);
      // 在 target_frame 下使用 out.point
    } catch (const tf2::TransformException & ex) {
      RCLCPP_WARN(get_logger(), "Transform failed: %s", ex.what());
    }
  }

  std::string target_frame_;
  std::shared_ptr<tf2_ros::Buffer> buffer_;
  std::shared_ptr<tf2_ros::TransformListener> listener_;
  message_filters::Subscriber<geometry_msgs::msg::PointStamped> point_sub_;
  std::shared_ptr<tf2_ros::MessageFilter<geometry_msgs::msg::PointStamped>> filter_;
};
```

要点：`MessageFilter` 模板参数是消息类型；构造参数关键是订阅对象、Buffer、目标 frame、队列长度以及日志/时钟接口；构建依赖需要 `tf2_ros`、`tf2_geometry_msgs`、`message_filters` 与消息包。

### 四元数基础

ROS 2 用四元数表示旋转：

- 四元数分量为 `(x, y, z, w)`，单位四元数 `(0, 0, 0, 1)` 表示无旋转；`w` 在 ROS 2 消息中位于最后；
- `tf2::Quaternion` 与 `geometry_msgs::msg::Quaternion` 之间用 `tf2_geometry_msgs` 转换：

```cpp
#include <tf2/LinearMath/Quaternion.h>
#include <tf2_geometry_msgs/tf2_geometry_msgs.hpp>

tf2::Quaternion q;
q.setRPY(0.0, 0.0, 0.0);              // roll, pitch, yaw（弧度）
q.normalize();                         // 数值误差导致模长不为 1 时归一化

geometry_msgs::msg::Quaternion msg_q = tf2::toMsg(q);
tf2::Quaternion q_from_msg;
tf2::fromMsg(msg_q, q_from_msg);       // 也可用 tf2::convert(msg_q, q_from_msg)

// 在已有姿态上叠加旋转：注意乘法顺序（左乘表示在世界/固定轴下叠加）
tf2::Quaternion q_orig, q_rot, q_new;
q_orig.setRPY(0.0, 0.0, 0.0);
q_rot.setRPY(3.14159, 0.0, 0.0);
q_new = q_rot * q_orig;
q_new.normalize();
```

- RPY 使用**固定轴（static/fixed frame）**约定：依次绕原始固定 X/Y/Z 轴旋转，不是绕旋转后的轴；
- 四元数求逆：对单位四元数，取 `x, y, z` 的相反数、保持 `w` 不变（不要全部取反）。

### tf2 官方调试工具

| 工具 | 用途 |
| --- | --- |
| `ros2 run tf2_ros tf2_echo <source_frame> <target_frame>` | 实时打印两个 frame 之间的变换；报错会直接指出 frame 不存在或外推问题 |
| `ros2 run tf2_ros tf2_monitor <source_frame> <target_frame>` | 查看变换链延迟与发布频率 |
| `ros2 run tf2_tools view_frames` | 生成坐标系树图（PDF）并保存 |

典型调试顺序：先用 `tf2_echo` 确认 frame 是否存在 → 用 `view_frames` 检查 TF 树拓扑 → 用 `tf2_monitor` 量测延迟 → 再决定是改 frame 名、补广播者，还是调整查询时刻/超时。

## 常见排错

::: warning tf2 常见错误
- **`Lookup would require extrapolation into the future/past`**：请求的时间超出了缓冲范围。常见原因：时间戳没填（为 0）、使用了不同时间源（仿真时间 vs 系统时间）、发布者延迟或缓冲时长不足。确认消息已在回调中赋上 `now()` 时间戳，并检查 `use_sim_time`。
- **`frame "xxx" does not exist`**：坐标系树断开或 frame 名拼写不一致（如 `base_link` vs `base_footprint`、带前导斜杠、大小写/下划线差异）。用 `ros2 run tf2_tools view_frames` 生成坐标系树排查（如已安装该工具）。
- **静态/动态混淆**：传感器安装位置通常用静态广播；轮子/关节相对运动必须用动态广播。给静态变换持续发动态消息会浪费带宽，但反过来把动态变换当静态发会导致数据永远停在旧位姿。
- **重复广播同一个 child frame**：同一个子 frame 只应有一个父节点；多个节点同时发布会产生冲突。
- **把 `lookupTransform` 方向弄反**：记住参数顺序是 `(target_frame, source_frame)`；如果结果符号相反，先检查方向与坐标系树箭头。
- **在回调里同步等待 tf**：`lookupTransform` 可能抛出异常或短暂等待；不要在实时关键回调里无保护地阻塞等待，使用 try/catch 或 `canTransform` 预检查。
:::

## 与周边概念的关系

- **前置**：[话题](/concepts/basics/topics) · [接口与消息](/concepts/basics/interfaces)（`geometry_msgs/msg/TransformStamped`）
- **相关**：[rosbag2](/concepts/tools/rosbag)（回放包含 `/tf`、`/tf_static` 才能完整复现） · [调试与可视化](/concepts/tools/debugging)（RViz2 显示坐标轴与 TF） · [ros2 CLI 工具链](/concepts/tools/cli)
- **生态**：URDF / `robot_state_publisher`、RViz2、Nav2 等均依赖 tf2。

## 官方文档

- [About tf2](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Tf2.html)
- [tf2 Tutorials (Main)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Tf2-Main.html)
- [Introduction to tf2](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Introduction-To-Tf2.html)
- [Time travel with tf2 (C++)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Time-Travel-With-Tf2-Cpp.html)
- [Using stamped datatypes with tf2_ros::MessageFilter](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Using-Stamped-Datatypes-With-Tf2-Ros-MessageFilter.html)
- [Quaternion fundamentals](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Quaternion-Fundamentals.html)
- [Debugging tf2 problems](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Debugging-Tf2-Problems.html)
