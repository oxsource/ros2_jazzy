---
title: 组合与组件 Composition
description: Component 是可运行时加载的节点共享库；Composition 把多个组件装进同一进程容器，降低开销并支持进程内通信、零拷贝与 RMW loaned messages。
---

# 组合与组件 Composition

> **一句话理解**：Component 是编译成共享库、可在运行时加载进容器进程的节点形态；Composition 则是在**部署期**决定把多个节点放进同一个进程，从而降低开销并支持进程内通信（甚至零拷贝）。

## 为什么需要它

ROS 1 有两种节点形态：普通 node 编译为可执行文件；nodelet 编译为共享库，运行时加载进容器进程。它们使用两套 API，带来维护与选择成本。

ROS 2 统一为 **Component**：同一份节点代码既可以独立进程运行，也可以作为共享库加载进容器：

- **独立进程**：进程/故障隔离好，单节点调试方便，但进程、线程与发现开销更大，跨进程通信需要序列化。
- **同进程组合**：减少进程与发现开销，同一容器中的发布者/订阅者可以走**进程内通信**，避免网络协议栈与序列化复制。
- **部署期决策**：代码不用改，运行时/launch 决定进程布局。

典型适用场景：图像处理流水线（相机 → 去畸变 → 检测 → 可视化）、多传感器融合、高频大消息传输（图像、点云）。

## 核心机制

### Component 是什么

- 编译为**共享库**（`SHARED` library），没有自己的 `main` 函数。
- 通常继承 `rclcpp::Node`，构造函数接收 `const rclcpp::NodeOptions&`，以便容器传入节点选项。
- 通过宏注册为组件，让容器与工具能够发现并加载它。
- **构造函数中不能做长时间阻塞或耗时任务**：组件不控制线程，应当用定时器等回调推进工作。

### Component Container

容器是承载组件的宿主进程。ROS 2 提供几种通用容器：

| 容器可执行文件 | 执行器 | 特点 |
| --- | --- | --- |
| `component_container` | `SingleThreadedExecutor` | 最通用；容器内所有组件回调串行执行 |
| `component_container_mt` | `MultiThreadedExecutor` | 多个组件/回调组的回调可并行 |
| `component_container_isolated` | 每个组件一个独立 Executor（默认单线程，可配置多线程） | 组件间隔离更好，避免一个组件的慢回调拖住其它组件 |

容器自身也是一个节点（默认名 `/ComponentManager`），提供 `load_node` 等服务用于运行时加载组件。

### 三种使用方式

1. **运行时动态加载**：启动通用容器进程，再用 `ros2 component load` 调用容器的 `load_node` 服务把组件装进去。
2. **编译期手动组合**：自己写一个包含 `main` 的可执行文件，在代码里显式实例化多个节点，并把它们加入 Executor；需要组件头文件。
3. **Launch 自动编排**：在 launch 文件中声明容器与要加载的组件列表，启动时自动完成加载（常见于真实项目）。

## C++ 最小示例

### 1. 编写并注册 Component

```cpp
// src/talker_component.cpp
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_components/register_node_macro.hpp"
#include "std_msgs/msg/string.hpp"

namespace composition
{
class Talker : public rclcpp::Node
{
public:
  explicit Talker(const rclcpp::NodeOptions& options)
  : Node("talker", options)
  {
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    timer_ = create_wall_timer(
      std::chrono::milliseconds(500),
      [this]() {
        std_msgs::msg::String msg;
        msg.data = "hello from component";
        pub_->publish(msg);
      });
  }

private:
  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::TimerBase::SharedPtr timer_;
};
}  // namespace composition

RCLCPP_COMPONENTS_REGISTER_NODE(composition::Talker)
```

### 2. CMake 注册组件

```cmake
find_package(rclcpp REQUIRED)
find_package(rclcpp_components REQUIRED)
find_package(std_msgs REQUIRED)

add_library(talker_component SHARED src/talker_component.cpp)
target_link_libraries(talker_component
  PUBLIC rclcpp::rclcpp rclcpp_components::component)
ament_target_dependencies(talker_component std_msgs)

# 只注册为组件（不生成独立可执行文件）
rclcpp_components_register_nodes(talker_component "composition::Talker")

install(TARGETS talker_component
  ARCHIVE DESTINATION lib
  LIBRARY DESTINATION lib
  RUNTIME DESTINATION bin)
```

如果想要**既能独立运行又能作为组件加载**，把 `rclcpp_components_register_nodes(...)` 换成：

```cmake
rclcpp_components_register_node(talker_component
  PLUGIN "composition::Talker"
  EXECUTABLE talker)
```

### 3. 运行时加载

```bash
# 终端 1：启动通用容器
ros2 run rclcpp_components component_container

# 终端 2：确认容器与可用组件
ros2 component list
ros2 component types | grep composition

# 把组件加载进容器进程
ros2 component load /ComponentManager composition composition::Talker

# 卸载组件
ros2 component unload /ComponentManager 1
```

容器与源码工作空间必须在同一环境中（记得 `source install/setup.bash`），否则容器可能找不到组件共享库。

### 4. 进程内通信与零拷贝（选读）

当发布者与订阅者位于同一进程容器内时，可以开启进程内通信（Intra-process Communication）：

```cpp
rclcpp::NodeOptions options;
options.use_intra_process_comms(true);
auto node = std::make_shared<MyNode>(options);

// 发布时传 unique_ptr，订阅回调接收 UniquePtr，可避免拷贝
auto msg = std::make_unique<std_msgs::msg::String>();
msg->data = "zero-copy candidate";
pub_->publish(std::move(msg));
```

- 发布者与订阅者需要在同一进程；跨进程订阅存在时消息仍会被序列化发送。
- 零拷贝的收益在**大消息**（图像、点云）上最明显；小消息需要权衡实现复杂度。
- 不是所有 QoS/中间件组合都支持零拷贝；可参考官方 Intra-Process Communication 与零拷贝相关 How-To 指南。

### 5. RMW Loaned Messages（进阶）

除了 `unique_ptr` 进程内零拷贝，RMW 还提供 **loaned messages**：由中间件分配并管理消息内存，发布者从中间件“借用”消息缓冲区，发布时把所有权交还给中间件，进一步减少内存分配与拷贝。官方支持情况（Jazzy 文档）：

| RMW 实现 | Loaned Messages 支持 |
| --- | --- |
| `rmw_fastrtps`（默认 Fast DDS） | 支持 |
| `rmw_connextdds` | 不支持 |
| `rmw_cyclonedds` | 不支持 |

C++ 用法（发布者一侧）：

```cpp
// 假设 pub_ 为 rclcpp::Publisher<std_msgs::msg::Float64>::SharedPtr
auto loaned = pub_->borrow_loaned_message();
loaned.get().data = 1.0;
pub_->publish(std::move(loaned));  // 发布后 loaned 不再有效
```

要点：

- 支持 loaned messages 的 RMW 默认在发布端尝试借用；不支持时自动退回到普通分配器，不会导致失败；
- 对 `rmw_fastrtps`，可借用内存的通常是 **POD（Plain Old Data）类型**；非 POD 类型（如 `std_msgs/msg/String`）会退回到堆分配；
- 可用 `export ROS_DISABLE_LOANED_MESSAGES=1` 禁用发布端借用，退回到普通发布行为；
- 官方文档目前指出订阅端 loaned messages 默认被禁用（出于安全性）；需要显式设置 `ROS_DISABLE_LOANED_MESSAGES=0` 才启用，除非确认中间件与使用场景，否则优先使用上面的 `unique_ptr` 进程内通信方式。

## 常见误区

::: warning 组合与组件使用中的高频坑
- **组件构造函数里阻塞**：组件由容器 Executor 加载，构造函数卡住会阻塞整个容器启动。
- **默认用 `component_container` 却期待并行**：它使用单线程执行器；需要并行时选 `component_container_mt` 或在组件内用多线程 Executor，或者按组件隔离用 `_isolated`。
- **一个组件崩溃拖垮整个容器**：同容器共享进程地址空间；对隔离要求高的模块应独立进程或使用 `component_container_isolated` 并评估。
- **容器找不到组件**：没有 source 工作空间、共享库安装路径不对或未注册组件宏；检查 `ros2 component types` 与安装目录。
- **以为组合会自动零拷贝**：零拷贝需要进程内通信开启、同进程、合适的消息发布方式（`unique_ptr`）与订阅者数量等条件。
- **把组件当成插件系统**：Component 是节点加载机制；通用 C++ 插件扩展点是 `pluginlib`，两者解决不同问题。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [执行器与回调组](/concepts/runtime/executors) · [Launch 启动系统](/concepts/runtime/launch)
- **工程**：[构建系统](/concepts/engineering/build-system) · [客户端库分层](/concepts/engineering/client-libraries) · [插件 Pluginlib](/concepts/engineering/pluginlib)
- **架构**：[执行模型](/architecture/execution)

## 官方文档

- [About Composition](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Composition.html)
- [Writing a Composable Node](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Writing-a-Composable-Node.html)
- [Composition Tutorial](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Composition.html)
- [Intra-Process Communication](https://docs.ros.org/en/jazzy/Tutorials/Demos/Intra-Process-Communication.html)
- [Configure Zero Copy Loaned Messages](https://docs.ros.org/en/jazzy/How-To-Guides/Configure-ZeroCopy-loaned-messages.html)
