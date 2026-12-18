---
title: 参数 Parameter
description: 参数是绑定在节点上的运行时可配置键值，支持声明、类型约束、校验回调、YAML 文件与 ros2 param 工具。
---

# 参数 Parameter

> **一句话理解**：参数是**绑定在节点上的运行时配置键值**（key / value / descriptor），用于在不改代码、不重启（或重启加载）的情况下调整节点行为。

## 为什么需要它

同一个节点在不同机器人、不同场景下往往需要不同配置：

- 控制频率、速度上限、PID 系数；
- 传感器驱动的话题名、帧名、标定参数；
- 算法阈值、调试开关。

如果把这些值写死在 C++ 代码里，每次调整都要重新编译。ROS 2 参数提供统一的运行时配置机制：

- 节点启动时可以通过命令行或 YAML 传入初始值；
- 运行时可以用 `ros2 param set`、RQt 或程序 API 修改；
- 节点可以声明参数类型、描述与校验规则，避免错误配置；
- 参数的**生命周期与节点绑定**，节点销毁后参数也随之消失（需要持久化就自己写入文件）。

## 核心机制

### 参数模型

每个参数由三部分组成：

| 部分 | 说明 |
| --- | --- |
| **名称（key）** | 字符串，寻址方式为：节点名 + 节点命名空间 + 参数名（可选参数命名空间） |
| **值（value）** | 允许类型：`bool`、`int64`、`float64`、`string`，以及对应的数组（`byte[]`、`bool[]`、`int64[]`、`float64[]`、`string[]`） |
| **描述符（descriptor）** | 默认全空；可包含描述、取值范围、类型信息与额外约束 |

### 必须先声明

默认情况下，节点必须在使用前**声明**它接受的所有参数：

```cpp
double max_speed = declare_parameter<double>("max_speed", 0.5);
```

声明会固定参数名与类型，减少运行期误配置。若某些节点（如通用转发器）无法预知所有参数，可在节点选项中设置 `allow_undeclared_parameters=true`，但这会放弃“先声明”的保护。

### 类型约束

每个已声明参数都有固定类型；默认情况下运行时尝试改变类型会失败（例如把 `int` 参数设成 `bool` 或字符串）。如果确实需要动态类型，可在声明时使用 `ParameterDescriptor` 并把 `dynamic_typing` 设为 `true`。

### 三类参数回调

| 回调 | 注册方法 | 时机 | 典型用途 |
| --- | --- | --- | --- |
| **pre-set** | `add_pre_set_parameters_callback` | 参数集合即将被修改前 | 联动修改：修改 `parameter1` 时同时改 `parameter2` 或增删条目 |
| **set** | `add_on_set_parameters_callback` | 修改前校验（参数不可变） | 检查合法性并**拒绝**修改，返回 `SetParametersResult` |
| **post-set** | `add_post_set_parameters_callback` | 修改已成功生效后 | 安全地应用新配置、更新内部状态 |

> **set 回调必须无副作用**：多个 set 回调会串行执行，后面的回调可能拒绝此次修改；如果前面的回调已经改了内部状态，就会与实际参数不一致。需要“生效后再动作”的逻辑放到 post-set 回调。

### 默认参数服务

节点创建时会自动提供一组参数服务，供外部工具与其它节点访问：

| 服务 | 服务类型 | 作用 |
| --- | --- | --- |
| `/node_name/describe_parameters` | `rcl_interfaces/srv/DescribeParameters` | 查询参数描述符 |
| `/node_name/get_parameter_types` | `rcl_interfaces/srv/GetParameterTypes` | 查询参数类型 |
| `/node_name/get_parameters` | `rcl_interfaces/srv/GetParameters` | 读取参数值 |
| `/node_name/list_parameters` | `rcl_interfaces/srv/ListParameters` | 列出参数（可按前缀过滤） |
| `/node_name/set_parameters` | `rcl_interfaces/srv/SetParameters` | 批量设置参数，逐个返回结果 |
| `/node_name/set_parameters_atomically` | `rcl_interfaces/srv/SetParametersAtomically` | 原子设置：任意一个失败则全部失败 |

`ros2 param` 命令、RQt 参数插件以及其它节点的参数客户端，都是通过这些服务工作的。

## C++ 最小示例

```cpp
#include <memory>
#include <string>
#include <vector>

#include "rclcpp/rclcpp.hpp"
#include "rcl_interfaces/msg/set_parameters_result.hpp"

class ConfigurableNode : public rclcpp::Node
{
public:
  ConfigurableNode() : Node("configurable_node")
  {
    // 1. 声明参数：名称 + 默认值
    max_speed_ = declare_parameter<double>("max_speed", 0.5);
    mode_ = declare_parameter<std::string>("mode", "auto");

    // 2. 校验回调：拒绝非法值
    on_set_ = add_on_set_parameters_callback(
      [this](const std::vector<rclcpp::Parameter>& params) {
        rcl_interfaces::msg::SetParametersResult result;
        result.successful = true;
        for (const auto& p : params) {
          if (p.get_name() == "max_speed" && p.as_double() <= 0.0) {
            result.successful = false;
            result.reason = "max_speed must be greater than 0";
          }
          if (p.get_name() == "mode" &&
              p.as_string() != "auto" && p.as_string() != "manual") {
            result.successful = false;
            result.reason = "mode must be 'auto' or 'manual'";
          }
        }
        return result;
      });
  }

  void printCurrentConfig() const
  {
    RCLCPP_INFO(
      get_logger(), "current config: max_speed=%.2f mode=%s",
      max_speed_, mode_.c_str());
  }

private:
  double max_speed_;
  std::string mode_;
  rclcpp::node_interfaces::OnSetParametersCallbackHandle::SharedPtr on_set_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  auto node = std::make_shared<ConfigurableNode>();
  node->printCurrentConfig();
  rclcpp::spin(node);
  rclcpp::shutdown();
  return 0;
}
```

要点：

- `declare_parameter<T>(name, default)` 返回当前值；如果外部已通过命令行/YAML 传入同名同类型参数，返回的是外部传入的值。
- 运行中读取最新值可以用 `get_parameter("max_speed").as_double()`；若要在参数变化后立即生效，注册 post-set 回调或用定时器/执行逻辑读取。
- 不要在 set 回调里修改节点内部状态；它只负责校验并返回是否允许。

## 通过 YAML 与 CLI 配置参数

启动时传入参数：

```bash
ros2 run my_pkg configurable_node --ros-args -p max_speed:=0.8 -p mode:=manual
```

使用 YAML 文件：

```yaml
# params.yaml
configurable_node:
  ros__parameters:
    max_speed: 0.8
    mode: manual
```

```bash
ros2 run my_pkg configurable_node --ros-args --params-file params.yaml
```

运行时读写：

```bash
ros2 param list /configurable_node
ros2 param get /configurable_node max_speed
ros2 param set /configurable_node max_speed 0.8
ros2 param describe /configurable_node max_speed
ros2 param dump /configurable_node > saved_params.yaml
ros2 param load /configurable_node saved_params.yaml
```

Launch 中也可以为节点设置参数（参见 [Launch 启动系统](/concepts/runtime/launch)），这是大型项目里最常用的方式。

## 常见误区

::: warning 参数使用中的高频坑
- **没声明就访问**：`get_parameter("x")` 会抛出 `ParameterNotDeclaredException`；除非显式允许未声明参数，否则先 `declare_parameter`。
- **运行时改类型**：已声明参数默认类型不可变，`ros2 param set` 设置不同类型会失败；需要弹性类型时显式启用 `dynamic_typing`。
- **set 回调里做副作用**：前面所述，后续回调可能拒绝修改，导致内部状态与参数值不一致。
- **YAML 写错层级**：参数文件必须以节点名（或命名空间 `/**:`）为顶层键，并包含 `ros__parameters`；节点名不匹配时参数不会被加载。
- **把参数当高频通信通道**：参数适合低频配置；高频状态数据用话题。
- **不处理传入值合法性**：外部可以传入任意值，务必用 set 回调做范围/枚举校验。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [服务 Service](/concepts/basics/services)（参数服务基于服务）
- **运行**：[Launch 启动系统](/concepts/runtime/launch)（通过 launch / YAML 传参） · [生命周期节点](/concepts/runtime/lifecycle)（configure 阶段配置参数）
- **工具**：[ros2 CLI 工具链](/concepts/tools/cli)（`ros2 param`） · [调试与可视化](/concepts/tools/debugging)

## 官方文档

- [About Parameters](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Parameters.html)
- [Using Parameters in a Class (C++)](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Using-Parameters-In-A-Class-CPP.html)
- [Monitoring for Parameter Changes (C++)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Monitoring-For-Parameter-Changes-CPP.html)
