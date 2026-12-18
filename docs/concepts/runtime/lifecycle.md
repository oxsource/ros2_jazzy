---
title: 生命周期节点
description: 生命周期节点（受管节点）用状态机管理初始化、激活、停用与清理，适合硬件驱动与需要有序启停的系统。
---

# 生命周期节点 Lifecycle Node

> **一句话理解**：生命周期节点（也叫受管节点 Managed Node）是带有标准状态机的节点：外部监督进程可以通过服务触发 `configure → activate → deactivate → cleanup / shutdown` 等转换，确保资源被有序初始化与释放。

## 为什么需要它

普通节点一启动就立刻开始工作。但很多真实系统需要更精细的控制：

- 相机、激光雷达、电机驱动器要先初始化设备、加载标定、再开始发布数据；
- 系统启动时，先配置所有节点，等全部就绪后再统一激活；
- 传感器故障后，希望安全停用并重新配置，而不是直接崩溃；
- 调试工具需要知道节点当前处于哪个阶段、能做什么转换。

生命周期节点把这些“启动/停止/恢复”阶段标准化为一个所有工具都能理解的状态机。典型实现库是 `rclcpp_lifecycle`（C++）与 `lifecycle_msgs`（接口定义）。

## 核心机制

### 状态机

<LifecycleStates />

**四个主状态（Primary States）：**

| 主状态 | 含义 |
| --- | --- |
| `Unconfigured` | 节点刚创建，或错误处理后回到的初始状态；尚未持有运行资源 |
| `Inactive` | 已配置但不处理数据、不响应业务请求；可以做参数调整与资源准备 |
| `Active` | 正常工作：处理订阅数据、响应服务、执行动作、发布输出 |
| `Finalized` | 终态；节点等待销毁，仅用于调试与内省 |

**六个转换状态（Transition States）** 是转换过程中的中间状态：

`Configuring`、`CleaningUp`、`ShuttingDown`、`Activating`、`Deactivating`、`ErrorProcessing`

**可触发的转换：**

| 转换 | 起点 → 终点 | 触发的回调 |
| --- | --- | --- |
| `configure` | Unconfigured → Configuring → Inactive | `on_configure` |
| `activate` | Inactive → Activating → Active | `on_activate` |
| `deactivate` | Active → Deactivating → Inactive | `on_deactivate` |
| `cleanup` | Inactive → CleaningUp → Unconfigured | `on_cleanup` |
| `shutdown` | Unconfigured / Inactive / Active → ShuttingDown → Finalized | `on_shutdown` |
| `on_error`（错误处理） | ErrorProcessing → Unconfigured 或 Finalized | `on_error` |
| `create` / `destroy` | 创建 / 销毁节点实例 | 构造与析构 |

规则要点：

- 回调返回成功或失败；转换失败（或抛出异常）会进入 `ErrorProcessing`。
- `on_error` 成功时节点回到 `Unconfigured`（需清理之前状态的全部资源）；无法恢复时进入 `Finalized`。
- `Finalized` 是终止状态，唯一出路是销毁节点。
- 主状态之间的转换需要外部监督进程触发（比如 `ros2 lifecycle set` 或管理节点调用服务），节点自身不能随意跳转。

### 管理接口

生命周期节点会在自身命名空间下暴露一组标准服务，供外部管理：

| 服务 | 用途 |
| --- | --- |
| `<node>/change_state` | 请求执行某个转换（如 configure / activate） |
| `<node>/get_state` | 查询当前状态 |
| `<node>/get_available_states` | 查询所有可能状态 |
| `<node>/get_available_transitions` | 查询当前可执行的转换 |
| `<node>/get_transition_graph` | 查询完整状态转换图 |

节点还会发布生命周期事件话题（`transition_event`），状态变化时对外通告，方便监督节点与调试工具监听。

`ros2 lifecycle` 命令封装了这些接口：

```bash
ros2 lifecycle nodes                         # 列出生命周期节点
ros2 lifecycle list /managed_talker          # 列出当前可执行的转换
ros2 lifecycle get /managed_talker           # 查询当前状态
ros2 lifecycle set /managed_talker configure # 触发配置
ros2 lifecycle set /managed_talker activate  # 激活
ros2 lifecycle set /managed_talker deactivate
ros2 lifecycle set /managed_talker cleanup
ros2 lifecycle set /managed_talker shutdown
```

## C++ 最小示例

```cpp
#include <chrono>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_lifecycle/lifecycle_node.hpp"
#include "std_msgs/msg/string.hpp"

using CallbackReturn =
  rclcpp_lifecycle::node_interfaces::LifecycleNodeInterface::CallbackReturn;

class ManagedTalker : public rclcpp_lifecycle::LifecycleNode
{
public:
  ManagedTalker() : rclcpp_lifecycle::LifecycleNode("managed_talker") {}

  CallbackReturn on_configure(const rclcpp_lifecycle::State&) override
  {
    // 一次性资源创建：发布者、订阅者、内存缓冲等
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    RCLCPP_INFO(get_logger(), "configured");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_activate(const rclcpp_lifecycle::State& state) override
  {
    // 激活生命周期发布者（只有 Active 状态下才真正对外发布）
    rclcpp_lifecycle::LifecycleNode::on_activate(state);
    timer_ = create_wall_timer(
      std::chrono::seconds(1),
      [this]() {
        std_msgs::msg::String msg;
        msg.data = "active heartbeat";
        pub_->publish(msg);
      });
    RCLCPP_INFO(get_logger(), "activated");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_deactivate(const rclcpp_lifecycle::State& state) override
  {
    timer_.reset();
    rclcpp_lifecycle::LifecycleNode::on_deactivate(state);
    RCLCPP_INFO(get_logger(), "deactivated");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_cleanup(const rclcpp_lifecycle::State&) override
  {
    timer_.reset();
    pub_.reset();
    RCLCPP_INFO(get_logger(), "cleaned up");
    return CallbackReturn::SUCCESS;
  }

  CallbackReturn on_shutdown(const rclcpp_lifecycle::State&) override
  {
    timer_.reset();
    pub_.reset();
    RCLCPP_INFO(get_logger(), "shut down");
    return CallbackReturn::SUCCESS;
  }

private:
  rclcpp_lifecycle::LifecyclePublisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<ManagedTalker>();
  rclcpp::spin(node->get_node_base_interface());
  rclcpp::shutdown();
  return 0;
}
```

要点：

- 使用 `LifecycleNode` 与 `LifecyclePublisher`；发布者只有在节点处于 `Active` 且 publisher 被激活时才会真正对外发送。
- 不要在 `on_configure` 里启动业务定时器；把“开始工作”放在 `on_activate`，“停止工作”放在 `on_deactivate`，资源创建/销毁放在 configure/cleanup。
- 每个回调都应返回 `SUCCESS` 或 `FAILURE`；失败会进入 `ErrorProcessing`，可在 `on_error` 中尝试恢复或清理。
- 通常还需要一个普通节点或工具作为监督者调用 `change_state` 服务，按系统顺序批量启停多个受管节点（可结合 Launch 编排）。

## 常见误区

::: warning 生命周期节点使用中的高频坑
- **把所有节点都改成生命周期节点**：普通算法节点、可视化节点通常不需要；生命周期适合需要有序资源管理或硬件启停的节点。
- **在 `on_configure` 就对外发布数据**：生命周期发布者在非 Active 状态下不会发布；开始业务行为应该放在 `on_activate`。
- **`on_cleanup` 没释放全部资源**：`Unconfigured` 要求等价于刚创建的状态；残留的订阅/定时器/线程会导致后续重新 configure 出问题。
- **误以为节点会自动转换状态**：节点启动后停在 `Unconfigured`，必须由外部触发 configure 与 activate；只有错误恢复是由节点侧错误触发的。
- **`Finalized` 后还试图再次激活**：它是终态，只能销毁并重建节点。
- **异常被吞掉**：生命周期回调里未捕获的异常或返回 FAILURE 会改变状态机走向，调试时注意日志与 `ros2 lifecycle get` 输出。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [服务 Service](/concepts/basics/services)
- **相关**：[执行器与回调组](/concepts/runtime/executors) · [Launch 启动系统](/concepts/runtime/launch) · [参数 Parameter](/concepts/basics/parameters)（configure 阶段读取配置）
- **架构**：[执行模型](/architecture/execution)

## 官方文档

- [Managed Nodes (Demo)](https://docs.ros.org/en/jazzy/Tutorials/Demos/Managed-Nodes.html)
- [Managed nodes design (design.ros2.org)](https://design.ros2.org/articles/node_lifecycle.html)
- [lifecycle_msgs (package docs)](https://docs.ros.org/en/jazzy/p/lifecycle_msgs/)
