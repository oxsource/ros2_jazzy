---
title: 动作 Action
description: 动作是带目标、周期反馈、最终结果且可取消的长耗时调用；掌握 action 接口、C++ 服务端写法、CLI 调试与选型。
---

# 动作 Action

> **一句话理解**：动作是**长耗时、可反馈、可取消的远程调用**：客户端发送 Goal，服务端在执行过程中持续发布 Feedback，结束时返回 Result。

## 为什么需要它

导航到目标点、让机械臂运动到某个位姿、执行一次建图任务——这些操作可能持续几秒到几分钟：

- 用 [服务](/concepts/basics/services) 会一直阻塞等待响应；
- 用话题则要自己拼凑“目标、进度、结果、取消”四套通信与状态管理。

动作把这三类需求标准化为三段式接口：

```text
# action/Fibonacci.action
int32 order
---
int32[] sequence
---
int32[] sequence
```

| 段 | 名称 | 方向 | 作用 |
| --- | --- | --- | --- |
| 第一段 | Goal（目标） | 客户端 → 服务端 | 描述要完成的请求及参数 |
| 第二段 | Result（结果） | 服务端 → 客户端 | 任务结束时的最终结果 |
| 第三段 | Feedback（反馈） | 服务端 → 客户端 | 执行过程中的周期性进度 |

动作提供额外的控制能力：客户端可以**取消（cancel）**正在执行的目标，也可以发送新目标**抢占（preempt）**旧目标。在实现上，动作依赖话题与服务的组合来承载目标、反馈、结果与状态控制，因此有额外的连接与监控开销，**不适合很短的操作**。

## 核心机制

### 服务端与客户端

| 角色 | 职责 | 数量约束 |
| --- | --- | --- |
| **动作服务端（Action Server）** | 接收/拒绝目标，执行任务，发布反馈与结果，响应取消请求 | 同名动作**只应有一个**服务端 |
| **动作客户端（Action Client）** | 发送目标，监听反馈与结果，可请求取消 | 同一动作名可有多个客户端 |

### 一次动作的典型流程

```text
Client                                  Server
  │──── SendGoal(order) ───────────────▶│  接收目标（ACCEPT / REJECT）
  │◀─── GoalResponse(accepted) ─────────│
  │◀─── Feedback(sequence) ─────────────│  执行中周期性反馈
  │◀─── Feedback(sequence) ─────────────│
  │──── CancelGoal() ──────────────────▶│  可选：请求取消
  │◀─── ResultCanceled / ResultSucceeded│  最终结果
```

- 服务端应尽早检查是否收到取消请求，并在合理位置停止、清理并返回取消结果。
- 反馈不是“每一步都必须发”；频率由服务端业务决定，但过于频繁会增加序列化与通信负担。

## C++ 最小示例：Fibonacci 动作服务端

```cpp
#include <functional>
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "rclcpp_action/rclcpp_action.hpp"
#include "example_interfaces/action/fibonacci.hpp"

using Fibonacci = example_interfaces::action::Fibonacci;
using GoalHandleFibonacci = rclcpp_action::ServerGoalHandle<Fibonacci>;

class FibonacciServer : public rclcpp::Node
{
public:
  FibonacciServer() : Node("fibonacci_server")
  {
    server_ = rclcpp_action::create_server<Fibonacci>(
      this,
      "fibonacci",
      // 收到目标：决定接受还是拒绝
      [](const rclcpp_action::GoalUUID&,
         std::shared_ptr<const Fibonacci::Goal> goal) {
        if (goal->order <= 0) {
          return rclcpp_action::GoalResponse::REJECT;
        }
        return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
      },
      // 收到取消请求
      [](const std::shared_ptr<GoalHandleFibonacci>) {
        return rclcpp_action::CancelResponse::ACCEPT;
      },
      // 目标被接受后：开始执行
      [this](const std::shared_ptr<GoalHandleFibonacci> goal_handle) {
        execute(goal_handle);
      });
  }

private:
  void execute(const std::shared_ptr<GoalHandleFibonacci> goal_handle)
  {
    auto feedback = std::make_shared<Fibonacci::Feedback>();
    auto result = std::make_shared<Fibonacci::Result>();

    const int order = goal_handle->get_goal()->order;
    feedback->sequence = {0, 1};

    for (int i = 2; i < order; ++i) {
      if (goal_handle->is_canceling()) {
        goal_handle->canceled(result);
        RCLCPP_INFO(get_logger(), "goal canceled");
        return;
      }
      feedback->sequence.push_back(
        feedback->sequence[i - 1] + feedback->sequence[i - 2]);
      goal_handle->publish_feedback(feedback);
    }

    result->sequence = feedback->sequence;
    goal_handle->succeed(result);
    RCLCPP_INFO(get_logger(), "goal succeeded");
  }

  rclcpp_action::Server<Fibonacci>::SharedPtr server_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<FibonacciServer>());
  rclcpp::shutdown();
  return 0;
}
```

> 真实的长耗时任务通常使用定时器、独立线程或阶段状态机推进，而不是像上面这样在一个回调里同步跑完整个循环；否则会阻塞 Executor 线程。这里的写法只是为了展示动作回调结构。

客户端使用 `rclcpp_action::create_client<Fibonacci>(this, "fibonacci")` 创建，然后通过：

- `async_send_goal(goal, options)` 发送目标，并设置 `goal_response_callback`；
- `options.feedback_callback` 接收进度；
- `options.result_callback` 接收最终结果；
- `async_cancel_goal(goal_handle)` 请求取消。

## 用 CLI 调试动作

```bash
# 列出当前动作及类型
ros2 action list -t

# 查看动作的服务端、客户端与类型
ros2 action info /fibonacci

# 发送目标并实时打印反馈
ros2 action send_goal /fibonacci example_interfaces/action/Fibonacci \
  "{order: 5}" --feedback
```

## 常见误区

::: warning 动作使用中的高频坑
- **短操作也用动作**：动作的建立、状态机与监控开销比服务高；快速查询或单次计算优先用服务。
- **在动作服务端“接受回调”里直接执行任务**：`handle_accepted` 转回的函数应尽快返回或交给工作线程/定时器；长时间阻塞会拖住执行器。
- **忽略取消请求**：客户端请求取消后，服务端若不检查 `is_canceling()` 就继续执行，客户端会一直等不到取消结果。
- **反馈发布过频**：每个控制周期都发反馈可能造成通信瓶颈；按 UI 或监控需要的频率节流。
- **同名多个动作服务端**：行为未定义；用命名空间隔离不同机器人或实例。
- **误以为反馈一定能收到**：反馈可能因 QoS 或网络丢失（默认适合动作的 QoS 应结合场景确认），不要把反馈当成严格可靠的状态机依据。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [接口与消息 Interfaces](/concepts/basics/interfaces) · [话题 Topic](/concepts/basics/topics) · [服务 Service](/concepts/basics/services)
- **深入**：[执行器与回调组](/concepts/runtime/executors) · [QoS](/concepts/runtime/qos) · [生命周期节点](/concepts/runtime/lifecycle)
- **选型**：[通信架构](/architecture/communication) 中的三类接口对比

## 官方文档

- [About Actions](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Actions.html)
- [Understanding ROS 2 Actions](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Actions/Understanding-ROS2-Actions.html)
- [Creating an Action](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Creating-an-Action.html)
- [Writing an Action Server and Client (C++)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Writing-an-Action-Server-Client/Cpp.html)
