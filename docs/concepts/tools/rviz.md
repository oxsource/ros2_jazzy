---
title: RViz 可视化
description: 使用 RViz2 查看机器人模型、TF、点云与传感器数据，通过 Fixed Frame 与 Display 组织三维视图，并用 C++ 发布 visualization_msgs Marker。
---

# RViz 可视化

> **一句话理解**：RViz2 是 ROS 2 的 3D 可视化工具：它订阅话题与 TF，把机器人模型、点云、外部传感器数据、路径和 Marker 绘制到同一个三维场景中，用来看清系统在空间里发生了什么。

## 为什么需要它

机器人系统的很多问题无法只看日志判断：

- 机器人模型是否随 TF 正确运动；
- 点云、激光扫描、图像与坐标系的空间关系是否正确；
- 路径、位姿、代价地图与自定义检测结果是否画在了正确位置；
- `Fixed Frame`、传感器外参或时间同步是否配错。

RViz2 是可视化前端，不负责算法计算；它通过普通话题、TF 和 Marker 消息读取系统数据。对 C++ 开发者来说，掌握它的基本界面、坐标系设置和 Marker 发布方式，能显著缩短空间数据相关问题的定位时间。

## 核心机制

### 启动与基本界面

先 source ROS 2 环境，再启动 RViz2：

```bash
source /opt/ros/jazzy/setup.bash
ros2 run rviz2 rviz2
ros2 run rviz2 rviz2 -d my_config.rviz
```

已加载环境且 `rviz2` 在 `PATH` 中时，也可以直接运行 `rviz2`。

| 界面区域 | 作用 |
| --- | --- |
| **Displays** | 添加与管理各个 Display；每个 Display 负责订阅一类数据并在 3D 视图中绘制 |
| **Display Status** | 显示该 Display 的状态：`OK`、`Warning`、`Error` 或 `Disabled`，展开 `Status` 可查看具体原因 |
| **Views** | 相机控制与视角：Orbital、FPS、Top-Down Orthographic、XYOrbit 等；可保存命名视图（按用户保存） |
| **Time** | 观察 ROS Time 与 Wall Clock 的差异，适合仿真场景；也可重置内部时间状态与 TF 缓存 |
| **Tools** | Interact、Move Camera、Select、Focus Camera、Measure、2D Pose Estimate、Publish Point 等工具 |

RViz 配置可以保存为 `.rviz` 文件，内容包含 Displays 及其属性、工具属性和 3D 视角设置，之后用 `-d` 加载。

### 坐标系：Fixed Frame 与 Target Frame

RViz 使用 tf2 把数据从它到达时的坐标系变换到全局参考坐标系，有两个关键 frame：

- **Fixed Frame**：整个 3D 场景的世界参考坐标系，通常设为 `map`、`odom` 或 `world`。它应当相对世界静止，不要设成 `base_link` 等随机器人移动的坐标系，否则所有物体看起来都会以奇怪的方式相对移动。
- **Target Frame**：相机观察的中心坐标系。设为 `map` 时可以看到机器人在地图中移动；设为 `base_link` 时机器人保持在画面中，周围环境相对移动。

调试空间数据时，建议按顺序检查：**Fixed Frame 是否正确 → TF 树是否连通 → 消息时间戳与时间源是否一致 → 再逐层添加 Display**。

### 常用 Display 与数据来源

Display 决定 RViz 绘制什么数据。几种常见类型：

| Display | 显示内容 | 数据来源 |
| --- | --- | --- |
| `RobotModel` | 机器人模型及其按 TF 计算出的姿态 | URDF / `robot_state_publisher` + TF |
| `TF` | 坐标系变换树 | tf2 的 `/tf`、`/tf_static` |
| `LaserScan` / `PointCloud2` | 激光扫描、点云 | `sensor_msgs` |
| `Image` / `Camera` | 图像与相机数据 | `sensor_msgs` |
| `Map` / `Path` / `Odometry` / `Pose` | 栅格地图、路径、里程计与位姿 | `nav_msgs` / `geometry_msgs` |
| `Marker` / `MarkerArray` | 由程序发布的任意基础图元、点线、文字与网格 | `visualization_msgs` |

完整 Display 列表与属性说明见官方 RViz User Guide。

### Marker：用 C++ 发布自定义可视化对象

有些数据没有现成的 Display 插件，例如自定义检测结果、目标点、轨迹或调试形状。`Marker` Display 允许节点通过 `visualization_msgs/msg/Marker` 发布基础图元，RViz 不需要提前理解业务数据的含义即可渲染。

一个 `Marker` 的关键字段：

| 字段 | 作用 |
| --- | --- |
| `header.frame_id` / `header.stamp` | 位姿相对于哪个坐标系、在什么时间 |
| `ns` + `id` | 唯一标识一个 Marker；相同 namespace 和 id 的新消息会替换旧 Marker |
| `type` | 图元类型，见下表 |
| `action` | `ADD`（创建或修改）、`DELETE`、`DELETEALL` |
| `pose` | 6 自由度位姿，相对于 `header.frame_id` |
| `scale` | 尺寸；基础形状中 `1.0` 表示约 1 米，线/点类型的缩放含义不同 |
| `color` | RGBA，范围 `[0, 1]`；**忘记设置 alpha 可能导致不可见** |
| `lifetime` | 自动删除前的存活时间；零时长表示不自动删除 |

常用 Marker 类型（`visualization_msgs/msg/Marker` 常量）：

| 类型 | 说明 |
| --- | --- |
| `ARROW`、`CUBE`、`SPHERE`、`CYLINDER` | 基础形状 |
| `LINE_STRIP`、`LINE_LIST` | 连续折线与成对直线，使用 `points` 字段 |
| `CUBE_LIST`、`SPHERE_LIST`、`POINTS` | 批量方块、球体与点，使用 `points` 字段 |
| `TEXT_VIEW_FACING` | 始终朝向相机的文字，`scale.z` 控制字高 |
| `MESH_RESOURCE` | 外部网格资源，配合 `mesh_resource` 字段 |
| `TRIANGLE_LIST` | 以每三个点为一组的三角形列表 |

## C++ 最小示例：发布一个方块 Marker

下面的节点每秒在 `visualization_marker` 话题上发布一个蓝色方块：

```cpp
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "visualization_msgs/msg/marker.hpp"

class MarkerPublisher : public rclcpp::Node
{
public:
  MarkerPublisher() : Node("marker_publisher")
  {
    publisher_ = create_publisher<visualization_msgs::msg::Marker>(
      "visualization_marker", 10);
    timer_ = create_wall_timer(
      std::chrono::seconds(1),
      [this]() { publish_marker(); });
  }

private:
  void publish_marker()
  {
    visualization_msgs::msg::Marker marker;
    marker.header.frame_id = "map";
    marker.header.stamp = rclcpp::Clock().now();

    marker.ns = "demo";
    marker.id = 0;
    marker.type = visualization_msgs::msg::Marker::CUBE;
    marker.action = visualization_msgs::msg::Marker::ADD;

    marker.pose.position.x = 1.0;
    marker.pose.position.y = 0.0;
    marker.pose.position.z = 0.5;
    marker.pose.orientation.w = 1.0;

    marker.scale.x = 0.5;
    marker.scale.y = 0.5;
    marker.scale.z = 0.5;

    marker.color.r = 0.0f;
    marker.color.g = 0.7f;
    marker.color.b = 1.0f;
    marker.color.a = 1.0f;

    marker.lifetime = rclcpp::Duration::from_nanoseconds(0);  // 不自动删除

    publisher_->publish(marker);
  }

  rclcpp::Publisher<visualization_msgs::msg::Marker>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<MarkerPublisher>());
  rclcpp::shutdown();
  return 0;
}
```

构建依赖需要 `rclcpp` 与 `visualization_msgs`：

```xml
<!-- package.xml -->
<depend>rclcpp</depend>
<depend>visualization_msgs</depend>
```

```cmake
# CMakeLists.txt（节选）
find_package(rclcpp REQUIRED)
find_package(visualization_msgs REQUIRED)

add_executable(marker_publisher src/marker_publisher.cpp)
ament_target_dependencies(marker_publisher rclcpp visualization_msgs)

install(TARGETS marker_publisher
  DESTINATION lib/${PROJECT_NAME})
```

运行节点并查看：

```bash
colcon build --packages-select my_marker_pkg
source install/setup.bash
ros2 run my_marker_pkg marker_publisher
ros2 run rviz2 rviz2
```

在 RViz 中把 **Fixed Frame** 设为 `map`（或与 `header.frame_id` 一致），点击 **Add → Marker**，确认 Topic 为 `visualization_marker`，即可看到方块。

> 扩展：`POINTS` 使用 `points` 字段画点；`LINE_STRIP` 依次连接相邻点，`LINE_LIST` 每两个点画一条线，三者都可用 `scale` 控制点宽或线宽。更多字段与类型细节见官方 Marker 教程。

### 自定义 Display 与 Panel（进阶）

已有的 Display 或 Marker 无法满足需求时，官方还提供两类插件教程：

- **Custom Display**：继承 `rviz_common` 的显示基类（如 `MessageFilterDisplay`），为自定义消息编写 RViz 显示插件；
- **Custom Panel**：继承 `rviz_common::Panel`，在 RViz 中创建 Qt 面板并订阅/发布话题。

这类插件通常结合 Qt、pluginlib 与 `rviz_common` 开发，属于较少用到的进阶能力；日常可视化优先使用现有 Display 或 Marker。

## 常见误区

::: warning RViz2 使用中的高频坑
- **Fixed Frame 设成机器人自身坐标系**：例如把 Fixed Frame 设为 `base_link`，机器人看似不动而环境逆向移动；通常应使用 `map`、`odom` 或 `world`。
- **frame 不一致或不连通**：Marker 的 `header.frame_id`、传感器 frame 与 Fixed Frame 之间没有 TF 通路时，Display 会停留在 `Warning` / `Error`；先看 Display Status 再改代码。
- **忘记设置 alpha 或 scale**：`color.a` 为 0 或 `scale` 为 0 会让 Marker 不可见；颜色各分量范围是 `[0, 1]`。
- **重复 ns + id 导致被覆盖**：同一 `ns` 与 `id` 的新 Marker 会替换旧 Marker；需要多个对象时使用不同 id 或 `MarkerArray`。
- **`lifetime` 设为 0**：表示永不自动删除；临时调试标记应设置合理的存活时间，或使用 `DELETE` / `DELETEALL` 清理。
- **时间源不一致**：仿真时对照 Time 面板检查 ROS Time 与 Wall Clock；必要时重置内部时间状态与 TF 缓存。
:::

## 与周边概念的关系

- **前置**：[话题 Topic](/concepts/basics/topics) · [tf2 坐标变换](/concepts/tools/tf2)
- **相关**：[接口与消息](/concepts/basics/interfaces)（`visualization_msgs`） · [调试与可视化](/concepts/tools/debugging) · [ros2 CLI 工具链](/concepts/tools/cli)
- **架构**：[安全、可观测性与实时性](/architecture/security-realtime)

## 官方文档

- [RViz](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-Main.html)
- [RViz User Guide](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-User-Guide/RViz-User-Guide.html)
- [Marker: Sending Basic Shapes (C++)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/Marker-Sending-Basic-Shapes/Marker-Sending-Basic-Shapes.html)
- [Marker: Points and Lines (C++)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/Marker-Points-and-Lines/Marker-Points-and-Lines.html)
- [Marker: Display types](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/Marker-Display-types/Marker-Display-types.html)
- [Building a Custom RViz Display](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-Custom-Display/RViz-Custom-Display.html)
- [Building a Custom RViz Panel](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/RViz/RViz-Custom-Panel/RViz-Custom-Panel.html)
