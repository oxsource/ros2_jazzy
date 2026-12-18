---
title: 节点 Node
description: 节点是 ROS 2 计算图的基本参与者与计算单元，理解节点名称、实体组合、从属节点与 C++ 写法。
---

# 节点 Node

> **一句话理解**：节点是 ROS 2 计算图的基本参与者，也是承载发布者、订阅者、服务、动作、参数与回调的计算单元；每个节点通常只做一件逻辑上的事。

## 为什么需要它

机器人系统由感知、定位、规划、控制、驱动等部分组成。如果所有代码都揉在一个进程里：任何模块崩溃都会拖垮全系统，不同团队也难以独立开发与调试。

节点把系统拆成**逻辑边界清晰的小单元**：

- 一个节点可以只负责驱动激光雷达，另一个节点只负责路径规划；
- 节点可以运行在不同进程，甚至不同机器上，彼此通过话题、服务、动作通信；
- 调试与监控工具（`ros2 node list`、RQt）可以按节点观察系统。

节点不是“进程”的同义词：一个进程里可以有多个节点（尤其在使用组件化部署时），一个节点也可以是一个独立进程。

## 核心机制

### 节点里有什么

一个节点通常同时组合了多种实体：

| 实体 | 作用 | 对应概念 |
| --- | --- | --- |
| Publisher / Subscription | 发布 / 订阅话题 | [话题 Topic](/concepts/basics/topics) |
| Service Server / Client | 提供 / 调用服务 | [服务 Service](/concepts/basics/services) |
| Action Server / Client | 提供 / 调用长耗时动作 | [动作 Action](/concepts/basics/actions) |
| Parameter | 保存运行时配置 | [参数 Parameter](/concepts/basics/parameters) |
| Timer | 周期或延时触发回调 | 本文示例 |

这些实体之间通过**分布式发现**自动与其它节点的实体建立连接，不需要手动指定对端地址。

### 名称与命名空间

节点身份由 **命名空间 + 节点名** 决定：

```text
/robot1/navigation/nav_node
└─ 命名空间：/robot1/navigation
   └─ 节点名：nav_node
```

- 名称以 `/` 开头的是**绝对名称**，否则相对于节点所在命名空间解析。
- 可以通过命令行重映射节点名或命名空间，无需修改源码：

```bash
ros2 run my_pkg my_node --ros-args -r __ns:=/robot1 -r __node:=my_talker
```

- 同一域、同一命名空间下应避免重名节点；否则日志与 `ros2 node info` 输出会难以区分。

### 从属节点（Sub-node）

在 C++ 中，节点可以通过 `create_sub_node("sensors")` 创建从属节点。它共享父节点的上下文（context）、节点接口（日志、参数、定时器、时钟）和 ROS 图身份，只额外指定一个相对的**子命名空间**。

适用场景：大型 C++ 节点内部需要模块化拆分，把子系统发布/订阅挂在 `/robot/sensors/...`、`/robot/control/...` 这样的作用域下，但不想引入额外节点带来的发现开销与多节点执行管理。

```cpp
auto sensor_node = create_sub_node("sensors");
// 若父节点为 /robot，则 sensor_node 的命名空间为 /robot/sensors
```

它和“真正独立的节点”仍然不同：图身份与父节点共享，生命周期与资源也随父节点管理。

## C++ 最小示例

下面的节点同时创建发布者与定时器，每 500ms 发布一条字符串：

```cpp
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class TalkerNode : public rclcpp::Node
{
public:
  TalkerNode() : Node("talker")
  {
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    timer_ = create_wall_timer(
      std::chrono::milliseconds(500),
      [this]() {
        std_msgs::msg::String msg;
        msg.data = "hello from talker";
        pub_->publish(msg);
        RCLCPP_INFO(get_logger(), "published: %s", msg.data.c_str());
      });
  }

private:
  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<TalkerNode>());
  rclcpp::shutdown();
  return 0;
}
```

要点：

- `rclcpp::Node` 的构造函数接收节点名；在 `main` 中先 `rclcpp::init`，最后 `rclcpp::shutdown`。
- `rclcpp::spin(node)` 会阻塞主线程，用默认的单线程执行器处理回调；多个节点时改用显式 Executor（见 [执行器与回调组](/concepts/runtime/executors)）。
- 不要在构造函数里做长时间阻塞或调用 `spin`，否则执行器尚未就绪就会卡住。

### 用 CLI 观察节点

```bash
ros2 node list                     # 列出当前域中节点
ros2 node info /talker             # 查看节点的话题、服务、动作、参数
ros2 run my_pkg my_node --ros-args -r __ns:=/robot1   # 放入命名空间
```

`ros2 node list` 依赖本地后台 daemon 的发现缓存；刚启动的节点如果没出现，可以稍等或执行 `ros2 daemon stop` 后重试。

## 常见误区

::: warning 容易混淆的点
- **“节点就是进程”**：不是。节点是逻辑计算单元；一个进程可以有多个节点（组件容器），一个节点也可能只是可执行文件的一部分。
- **“节点必须有 main”**：不一定。组件（Component）编译为共享库，加载到容器进程里运行，没有自己的 `main`。
- **“重名节点没关系”**：同一范围的重名节点会让日志、参数服务与调试工具产生歧义，应通过命名空间或重映射保证唯一。
- **“从属节点是独立节点”**：从属节点共享父节点上下文与图身份，适合模块化命名空间划分，不是独立参与者。
:::

## 与周边概念的关系

- **后续（基础）**：[接口与消息](/concepts/basics/interfaces) → [话题](/concepts/basics/topics) / [服务](/concepts/basics/services) / [动作](/concepts/basics/actions) / [参数](/concepts/basics/parameters)
- **运行机制**：[发现与 Domain ID](/concepts/runtime/discovery-domain) · [执行器与回调组](/concepts/runtime/executors) · [生命周期节点](/concepts/runtime/lifecycle) · [组合与组件](/concepts/runtime/composition)
- **工程**：[功能包与工作空间](/concepts/engineering/packages-workspace) · [客户端库分层](/concepts/engineering/client-libraries)

## 官方文档

- [About Nodes](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Nodes.html)
- [Understanding ROS 2 Nodes](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Nodes/Understanding-ROS2-Nodes.html)
- [Using Sub-Nodes](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Using-Sub-Nodes.html)
