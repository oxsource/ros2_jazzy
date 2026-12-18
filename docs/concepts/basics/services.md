---
title: 服务 Service
description: 服务是同步的请求/响应远程过程调用，适合快速完成的一次性计算；理解服务端、客户端、rclcpp 写法与选型边界。
---

# 服务 Service

> **一句话理解**：服务是 ROS 2 中的**同步请求/响应远程过程调用（RPC）**：客户端发一个请求，服务端计算后返回一个响应；适合立即完成、需要明确结果的短操作。

## 为什么需要它

有些交互不是连续数据流，而是“我问你答”：

- “当前导航参数是多少？”
- “把地图保存到磁盘。”
- “给定两个整数，求和并返回结果。”

用话题模拟这种交互需要自己发明“请求话题 + 响应话题 + 关联 ID + 超时机制”。服务把这一模式标准化：

```text
# srv/AddTwoInts.srv
int64 a
int64 b
---
int64 sum
```

客户端发出 `a`、`b`，服务端返回 `sum`。ROS 2 会处理请求与响应的关联、序列化与 QoS。

## 核心机制

### 服务端与客户端

| 角色 | 职责 | 数量约束 |
| --- | --- | --- |
| **服务端（Service Server）** | 收到请求、执行计算、返回响应 | 同名服务**只应有一个**服务端；多个时由哪个接收请求是未定义的 |
| **客户端（Service Client）** | 发出请求并等待响应 | 同一服务名可以有任意多个客户端 |

服务名与话题名类似，处于各自独立的命名空间，支持命名空间与重映射。

### 生命周期与耗时

- 服务端回调应当**尽快返回**；客户端通常会等待响应。
- 不要在服务回调里做需要数秒/数分钟的任务，也不要做可能被抢占的长计算；这类需求应使用 [动作 Action](/concepts/basics/actions)。
- 客户端调用前应确认服务可用（`wait_for_service`），并在设计上处理超时与失败，而不是无限等待。

### 底层关系

服务在 ROS 2 中同样是强类型接口（`.srv`），由 rosidl 生成 C++ 类型。底层由 RMW/DDS 的请求-响应机制承载，可靠性与持久性 QoS 通常使用适合请求-响应的配置（Reliable + Volatile）。

## C++ 最小示例

### 服务端

```cpp
#include <memory>

#include "rclcpp/rclcpp.hpp"
#include "example_interfaces/srv/add_two_ints.hpp"

class AddTwoIntsServer : public rclcpp::Node
{
public:
  AddTwoIntsServer() : Node("add_two_ints_server")
  {
    using ServiceT = example_interfaces::srv::AddTwoInts;
    server_ = create_service<ServiceT>(
      "add_two_ints",
      [this](
        const std::shared_ptr<ServiceT::Request> request,
        std::shared_ptr<ServiceT::Response> response) {
        response->sum = request->a + request->b;
        RCLCPP_INFO(
          get_logger(), "request: %ld + %ld = %ld",
          request->a, request->b, response->sum);
      });
  }

private:
  rclcpp::Service<example_interfaces::srv::AddTwoInts>::SharedPtr server_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<AddTwoIntsServer>());
  rclcpp::shutdown();
  return 0;
}
```

### 客户端（异步回调写法）

```cpp
class AddTwoIntsClient : public rclcpp::Node
{
public:
  AddTwoIntsClient() : Node("add_two_ints_client")
  {
    using ServiceT = example_interfaces::srv::AddTwoInts;
    client_ = create_client<ServiceT>("add_two_ints");

    if (!client_->wait_for_service(std::chrono::seconds(2))) {
      RCLCPP_ERROR(get_logger(), "service /add_two_ints not available");
      return;
    }

    auto request = std::make_shared<ServiceT::Request>();
    request->a = 2;
    request->b = 3;

    client_->async_send_request(
      request,
      [this](rclcpp::Client<ServiceT>::SharedFuture future) {
        RCLCPP_INFO(get_logger(), "result: %ld", future.get()->sum);
      });
  }

private:
  rclcpp::Client<example_interfaces::srv::AddTwoInts>::SharedPtr client_;
};
```

要点：

- 服务端回调拿到的是请求与响应两个智能指针；把结果写入 `response` 即可。
- 客户端使用 `async_send_request` 并传入回调，由 Executor 驱动完成；**不要在回调中阻塞等待响应**，否则容易与同组的其它回调互相卡住（见 [执行器与回调组](/concepts/runtime/executors)）。
- 在节点构造函数中调用 `wait_for_service` 是阻塞操作；真实工程中可放到独立线程、定时器或独立回调组里。

## 用 CLI 调用与检查服务

```bash
# 列出所有服务与类型
ros2 service list -t

# 查看某个服务的类型
ros2 service type /add_two_ints

# 查找提供某类型的所有服务
ros2 service find example_interfaces/srv/AddTwoInts

# 直接调用服务
ros2 service call /add_two_ints example_interfaces/srv/AddTwoInts "{a: 2, b: 3}"
```

## 常见误区

::: warning 服务使用中的高频坑
- **用服务做长耗时任务**：客户端会长时间等待，无法反馈进度，也无法中途取消；请改用 [动作](/concepts/basics/actions)。
- **同一服务名启动多个服务端**：不会报错，但哪个服务端接收请求未定义，表现为行为随机。
- **忘记等待服务端**：客户端比服务端先启动时，直接发请求会失败；应处理服务不可用的路径。
- **在回调里同步等待服务响应**：如果客户端回调与服务端/响应处理在同一互斥回调组中，会死锁；使用多线程执行器 + 独立回调组，或保持异步回调写法。
- **服务回调里做重计算**：会阻塞执行器线程，影响该节点上其它定时器与订阅回调。
- **把服务当广播**：服务是点对点的请求/响应，没有“广播给所有服务端”的语义。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [接口与消息 Interfaces](/concepts/basics/interfaces)
- **同层**：[话题 Topic](/concepts/basics/topics) · [动作 Action](/concepts/basics/actions) · [参数 Parameter](/concepts/basics/parameters)（参数服务也是服务）
- **深入**：[执行器与回调组](/concepts/runtime/executors) · [QoS](/concepts/runtime/qos) · [生命周期节点](/concepts/runtime/lifecycle)

## 官方文档

- [About Services](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Services.html)
- [Understanding ROS 2 Services](https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Services/Understanding-ROS2-Services.html)
- [Writing a Simple C++ Service and Client](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Service-And-Client.html)
