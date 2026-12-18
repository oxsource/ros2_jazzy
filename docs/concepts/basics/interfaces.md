---
title: 接口与消息 Interfaces
description: 用 .msg / .srv / .action 定义 ROS 2 通信数据结构，理解接口语法、rosidl 代码生成与自定义接口包。
---

# 接口与消息 Interfaces

> **一句话理解**：接口是节点之间交换数据的**强类型契约**，用 `.msg`、`.srv`、`.action` 文件定义，由 `rosidl` 在构建时生成 C++ 结构体与类型支持代码。

## 为什么需要它

如果没有统一的数据契约，节点之间就只能约定“发一段字节”或“发一个 JSON”：字段名拼错、类型不匹配、单位不统一，都要到运行时才暴露。

ROS 2 接口提供三件事：

1. **强类型数据结构**：字段名与类型在编译期检查，例如 `geometry_msgs/msg/Twist` 的 `linear` 与 `angular`。
2. **跨语言一致性**：同一份 `.msg` 会生成 C++、Python 等语言的数据结构，C++ 节点与其它语言节点可以直接互通。
3. **自描述与可内省**：`ros2 interface show`、`ros2 topic info` 等工具能直接读出消息的字段定义。

## 核心机制

### 三种接口类型

| 文件类型 | 所在目录 | 结构 | 用于 |
| --- | --- | --- | --- |
| `.msg` | `msg/` | 字段与常量 | [话题 Topic](/concepts/basics/topics) |
| `.srv` | `srv/` | 请求 `---` 响应 | [服务 Service](/concepts/basics/services) |
| `.action` | `action/` | 目标 `---` 结果 `---` 反馈 | [动作 Action](/concepts/basics/actions) |

### `.msg` 语法

```text
# msg/DetectedObject.msg
std_msgs/Header header      # 标准消息头（时间戳、坐标系）
int32 id
string label
float32 confidence
geometry_msgs/Point position
int32[] samples             # 动态数组
string[3] tags              # 固定长度数组
int32 MAX_COUNT=100         # 常量（大写）
uint8 x 42                  # 带默认值的字段
```

规则速览：

- **字段格式**：`类型 字段名 [默认值]`，字段名使用小写字母、数字与下划线，以字母开头。
- **内置类型**：`bool`、`byte`、`char`、`float32`、`float64`、各种长度的有符号/无符号整数（`int8`…`uint64`）、`string`、`wstring`。
- **数组**：`T[]` 无界动态数组、`T[N]` 定长数组、`T[<=N]` 有界动态数组；字符串可加长度约束，如 `string<=10`。
- **嵌套消息**：写 `包名/消息名`，例如 `geometry_msgs/Point` 或 `sensor_msgs/Imu`。同一接口包内引用可省略包名，但跨包必须写全。
- **常量**：`类型 名称=值`，名称必须大写，运行时不可修改。
- **默认值**：字段可带第三列默认值；字符串数组和复杂嵌套类型不支持默认值。

### `.srv` 与 `.action`

`.srv` 用 `---` 分隔请求与响应：

```text
# srv/AddTwoInts.srv
int64 a
int64 b
---
int64 sum
```

`.action` 用两条 `---` 分成三段（目标、最终结果、过程反馈）：

```text
# action/Fibonacci.action
int32 order
---
int32[] sequence
---
int32[] sequence
```

`srv` 与 `action` 的各段本质上都是消息声明，可以包含任意数量（包括 0）的字段。

### 名称与 C++ 生成类型

接口使用 `包名/类型名` 唯一标识：

| 接口 | 完整标识 | 生成的 C++ 类型 | 头文件 |
| --- | --- | --- | --- |
| 消息 | `geometry_msgs/msg/Twist` | `geometry_msgs::msg::Twist` | `geometry_msgs/msg/twist.hpp` |
| 服务 | `example_interfaces/srv/AddTwoInts` | `example_interfaces::srv::AddTwoInts` | `example_interfaces/srv/add_two_ints.hpp` |
| 动作 | `example_interfaces/action/Fibonacci` | `example_interfaces::action::Fibonacci` | `example_interfaces/action/fibonacci.hpp` |

服务端/客户端请求响应的 C++ 类型分别是 `AddTwoInts::Request` 与 `AddTwoInts::Response`；动作对应 `Goal`、`Result`、`Feedback` 以及内部的反馈/结果消息类型。

## 自定义接口包的最小示例

通常把接口单独放在一个包中（例如 `my_interfaces`），让多个节点包复用：

```text
my_interfaces/
├── msg/DetectedObject.msg
├── srv/ResetCounter.srv
├── CMakeLists.txt
└── package.xml
```

`package.xml` 关键依赖：

```xml
<buildtool_depend>ament_cmake</buildtool_depend>
<buildtool_depend>rosidl_default_generators</buildtool_depend>
<depend>std_msgs</depend>
<depend>geometry_msgs</depend>
<exec_depend>rosidl_default_runtime</exec_depend>
<member_of_group>rosidl_interface_packages</member_of_group>
```

`CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.8)
project(my_interfaces)

find_package(ament_cmake REQUIRED)
find_package(rosidl_default_generators REQUIRED)
find_package(std_msgs REQUIRED)
find_package(geometry_msgs REQUIRED)

rosidl_generate_interfaces(${PROJECT_NAME}
  "msg/DetectedObject.msg"
  "srv/ResetCounter.srv"
  DEPENDENCIES std_msgs geometry_msgs
)

ament_package()
```

在节点包中使用生成的 C++ 类型：

```cpp
#include "my_interfaces/msg/detected_object.hpp"

auto obj = my_interfaces::msg::DetectedObject();
obj.id = 7;
obj.label = "person";
obj.confidence = 0.92f;
obj.position.x = 1.5;
```

同时在节点包的 `package.xml` 中添加 `<depend>my_interfaces</depend>`，在 `CMakeLists.txt` 中 `find_package(my_interfaces REQUIRED)` 并通过 `ament_target_dependencies` 链接依赖。

用 CLI 查看接口定义与实例：

```bash
ros2 interface list | grep my_interfaces
ros2 interface show my_interfaces/msg/DetectedObject
ros2 interface show my_interfaces/srv/ResetCounter
```

## 常见误区

::: warning 接口相关的高频坑
- **改了 `.msg` 却只重编当前包**：所有依赖该接口的 C++ 包都必须重新构建，否则运行时会报类型不匹配或字段布局不一致。
- **字段命名不规范**：字段名不能包含大写字母、不能以数字开头、不能连续下划线；常量名必须大写。
- **混淆“接口包”与“节点包”**：接口包只负责定义与生成代码；把业务代码与接口混在一起会增加依赖耦合。接口包本身通常不需要 `find_package(rclcpp)`。
- **循环依赖**：包 A 的接口依赖包 B，而包 B 的节点又依赖包 A，会导致构建顺序冲突；把接口拆到独立包中即可避免。
- **忘记 `DEPENDENCIES`**：在 `.msg` 中引用了其它包的消息（如 `std_msgs/Header`），但 `rosidl_generate_interfaces` 没写 `DEPENDENCIES`，构建或加载时会失败。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes)
- **后续**：[话题 Topic](/concepts/basics/topics) · [服务 Service](/concepts/basics/services) · [动作 Action](/concepts/basics/actions)
- **工程**：[构建系统](/concepts/engineering/build-system) · [功能包与工作空间](/concepts/engineering/packages-workspace) · [分层软件栈](/architecture/software-stack)

## 官方文档

- [About Interfaces](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Interfaces.html)
- [Custom ROS 2 Interfaces](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Custom-ROS2-Interfaces.html)
- [Interfaces (topics, services, actions)](https://docs.ros.org/en/jazzy/Concepts/Basic/Interfaces-Topics-Services-Actions.html)
