---
title: C++ 开发速查卡
description: 可直接复用的 ROS 2 Jazzy C++ 开发模板：功能包、CMakeLists、节点骨架、QoS、服务、动作、launch、参数与命令速查。
---

# C++ 开发速查卡

<p class="lead">这一页把 C++ 开发中最常用的写法压缩成可直接复制的模板。所有代码面向 <strong>ROS 2 Jazzy / C++17 / rclcpp / ament_cmake</strong>；更完整的解释请点击各小节对应概念页。</p>

## 1. 最小功能包

```text
my_pkg/
├── package.xml
├── CMakeLists.txt
├── include/my_pkg/          # 可选：对外头文件
├── src/
│   ├── my_node.cpp
│   └── talker_component.cpp
├── launch/
│   └── demo.launch.xml
└── config/
    └── params.yaml
```

```bash
cd ~/ws/src
ros2 pkg create --build-type ament_cmake my_pkg --dependencies rclcpp std_msgs
cd ~/ws
colcon build --symlink-install --packages-select my_pkg
source install/setup.bash
ros2 run my_pkg my_node
```

### `package.xml`

```xml
<?xml version="1.0"?>
<?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematyping="true"?>
<package format="3">
  <name>my_pkg</name>
  <version>0.1.0</version>
  <description>Minimal C++ ROS 2 package.</description>
  <maintainer email="dev@example.com">dev</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
  <depend>rclcpp</depend>
  <depend>rclcpp_components</depend>
  <depend>std_msgs</depend>

  <test_depend>ament_lint_auto</test_depend>
  <test_depend>ament_lint_common</test_depend>

  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
```

### `CMakeLists.txt`

```cmake
cmake_minimum_required(VERSION 3.8)
project(my_pkg)

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
  add_compile_options(-Wall -Wextra -Wpedantic)
endif()

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(rclcpp_components REQUIRED)
find_package(std_msgs REQUIRED)

add_executable(my_node src/my_node.cpp)
ament_target_dependencies(my_node rclcpp std_msgs)
install(TARGETS my_node DESTINATION lib/${PROJECT_NAME})

add_library(talker_component SHARED src/talker_component.cpp)
target_link_libraries(talker_component PUBLIC rclcpp::rclcpp rclcpp_components::component)
ament_target_dependencies(talker_component std_msgs)
rclcpp_components_register_nodes(talker_component "my_pkg::Talker")
install(TARGETS talker_component ARCHIVE DESTINATION lib LIBRARY DESTINATION lib RUNTIME DESTINATION bin)

install(DIRECTORY launch config DESTINATION share/${PROJECT_NAME})

if(BUILD_TESTING)
  find_package(ament_lint_auto REQUIRED)
  ament_lint_auto_find_test_dependencies()
endif()

ament_package()
```

## 2. 节点骨架：定时器 + 发布 + 订阅 + 参数

```cpp
#include <chrono>
#include <memory>
#include <string>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class MyNode : public rclcpp::Node
{
public:
  MyNode() : Node("my_node")
  {
    // 参数：声明 + 读取
    rate_ms_ = declare_parameter<int>("rate_ms", 500);

    // 发布者 / 订阅者
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    sub_ = create_subscription<std_msgs::msg::String>(
      "chatter", 10,
      [this](const std_msgs::msg::String::SharedPtr msg) {
        RCLCPP_INFO(get_logger(), "heard: %s", msg->data.c_str());
      });

    // 定时器
    timer_ = create_wall_timer(
      std::chrono::milliseconds(rate_ms_),
      [this]() {
        std_msgs::msg::String msg;
        msg.data = "hello";
        pub_->publish(msg);
      });
  }

private:
  int rate_ms_;
  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::Subscription<std_msgs::msg::String>::SharedPtr sub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char** argv)
{
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<MyNode>());
  rclcpp::shutdown();
  return 0;
}
```

> 回调捕获 `this` 时要确保节点生命周期覆盖 Executor 运行期；不要让回调持有 `shared_ptr` 形成循环引用。多线程与回调组见 [执行器与回调组](/concepts/runtime/executors)。

## 3. 常用 QoS 写法

```cpp
// 默认：KeepLast(10) + Reliable + Volatile
auto pub_default = create_publisher<std_msgs::msg::String>("default", 10);

// 传感器数据：KeepLast(5) + Best Effort + Volatile
auto scan_sub = create_subscription<sensor_msgs::msg::LaserScan>(
  "scan", rclcpp::SensorDataQoS(), callback);

// Latched 风格：KeepLast(1) + Reliable + Transient Local（收发双方都要设置）
rclcpp::QoS latched(rclcpp::KeepLast(1));
latched.reliable().transient_local();
auto map_pub = create_publisher<std_msgs::msg::String>("map_info", latched);
auto map_sub = create_subscription<std_msgs::msg::String>("map_info", latched, callback);

// 显式逐项配置
rclcpp::QoS custom(rclcpp::KeepLast(10));
custom.best_effort().durability_volatile();
```

**兼容性口诀**：订阅者请求的不能比发布者提供的更严格。Reliable 发布者可以接 Best Effort 订阅者；Best Effort 发布者接不上 Reliable 订阅者；Transient Local 需要双方都设置。详见 [QoS](/concepts/runtime/qos)。

## 4. 服务端与客户端

```cpp
using AddTwoInts = example_interfaces::srv::AddTwoInts;

// 服务端
server_ = create_service<AddTwoInts>(
  "add_two_ints",
  [this](const std::shared_ptr<AddTwoInts::Request> req,
         std::shared_ptr<AddTwoInts::Response> res) {
    res->sum = req->a + req->b;
  });

// 客户端：先确认服务端存在
client_ = create_client<AddTwoInts>("add_two_ints");
if (!client_->wait_for_service(std::chrono::seconds(2))) {
  RCLCPP_ERROR(get_logger(), "service not available");
  return;
}
auto req = std::make_shared<AddTwoInts::Request>();
req->a = 2;
req->b = 3;
client_->async_send_request(
  req,
  [this](rclcpp::Client<AddTwoInts>::SharedFuture future) {
    RCLCPP_INFO(get_logger(), "sum = %ld", future.get()->sum);
  });
```

动作服务端需要 `#include "rclcpp_action/rclcpp_action.hpp"` 与 `rclcpp_action::create_server<ActionT>(...)`，完整模板见 [动作 Action](/concepts/basics/actions) 与 [Creating an Action](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Creating-an-Action.html)。

## 5. 参数校验回调

```cpp
#include "rcl_interfaces/msg/set_parameters_result.hpp"

max_speed_ = declare_parameter<double>("max_speed", 0.5);
on_set_ = add_on_set_parameters_callback(
  [this](const std::vector<rclcpp::Parameter>& params) {
    rcl_interfaces::msg::SetParametersResult result;
    result.successful = true;
    for (const auto& p : params) {
      if (p.get_name() == "max_speed" && p.as_double() <= 0.0) {
        result.successful = false;
        result.reason = "max_speed must be > 0";
      }
    }
    return result;
  });
```

完整三类回调与 YAML 用法见 [参数 Parameter](/concepts/basics/parameters)。

## 6. 多线程 Executor 与回调组

```cpp
auto slow_group = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
rclcpp::SubscriptionOptions sub_options;
sub_options.callback_group = slow_group;
sub_ = create_subscription<std_msgs::msg::String>("slow_task", 10, callback, sub_options);

rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), 4);
executor.add_node(node);
executor.spin();
```

线程数只是上限，实际并行度由回调组决定；默认组是互斥组。详见 [执行器与回调组](/concepts/runtime/executors)。

## 7. 组件（可组合节点）

```cpp
// 头文件：rclcpp_components/register_node_macro.hpp
class Talker : public rclcpp::Node
{
public:
  explicit Talker(const rclcpp::NodeOptions& options) : Node("talker", options)
  {
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    timer_ = create_wall_timer(std::chrono::milliseconds(500), [this]() { /* publish */ });
  }
  // ...
};
RCLCPP_COMPONENTS_REGISTER_NODE(my_pkg::Talker)
```

```bash
ros2 run rclcpp_components component_container
ros2 component load /ComponentManager my_pkg my_pkg::Talker
ros2 component list
```

进程布局、容器类型与零拷贝见 [组合与组件](/concepts/runtime/composition)。

## 8. 参数 YAML 与 Launch 模板

```yaml
# config/params.yaml
my_node:
  ros__parameters:
    rate_ms: 200
    max_speed: 0.8
```

```xml
<!-- launch/demo.launch.xml -->
<launch>
  <node pkg="my_pkg" exec="my_node" name="my_node"
        namespace="robot1" output="screen">
    <param from="$(find-pkg-share my_pkg)/config/params.yaml"/>
    <remap from="chatter" to="/robot1/chatter"/>
  </node>
  <node pkg="my_pkg" exec="listener" name="listener"
        namespace="robot1" output="screen"/>
</launch>
```

```python
# launch/demo.launch.py
from launch import LaunchDescription
from launch_ros.actions import Node


def generate_launch_description():
    return LaunchDescription([
        Node(
            package="my_pkg",
            executable="my_node",
            name="my_node",
            namespace="robot1",
            parameters=["config/params.yaml"],
            remappings=[("chatter", "/robot1/chatter")],
            output="screen",
        ),
    ])
```

> `<param from="...yaml"/>` 在 XML launch 中加载 YAML 文件是受支持的写法；路径用 `$(find-pkg-share my_pkg)` 定位安装空间。完整写法见 [Launch 启动系统](/concepts/runtime/launch)。

## 9. 构建与运行命令

```bash
colcon build --symlink-install
colcon build --packages-select my_pkg
colcon build --packages-up-to my_pkg
colcon build --cmake-args -DCMAKE_BUILD_TYPE=Release
source install/setup.bash
ros2 run my_pkg my_node --ros-args -p max_speed:=0.8
ros2 launch my_pkg demo.launch.xml
colcon test --packages-select my_pkg && colcon test-result --verbose
```

## 10. 调试命令速查

```bash
ros2 node list && ros2 node info /my_node
ros2 topic list -t
ros2 topic info /chatter --verbose        # 查 QoS 与发布/订阅者
ros2 topic echo /chatter
ros2 topic hz /chatter
ros2 topic pub /chatter std_msgs/msg/String "{data: 'hi'}" --once
ros2 service list -t
ros2 service call /add_two_ints example_interfaces/srv/AddTwoInts "{a: 2, b: 3}"
ros2 action list -t
ros2 action send_goal /fibonacci example_interfaces/action/Fibonacci "{order: 5}" --feedback
ros2 param list /my_node
ros2 param set /my_node max_speed 0.8
ros2 interface show my_interfaces/msg/MyMessage
ros2 bag record -o run1 /chatter /scan
ros2 bag info run1
ros2 bag play run1 --rate 0.5
ros2 doctor --report
ros2 daemon stop
ros2 lifecycle set /managed_talker configure
ros2 run tf2_ros tf2_echo base_link laser
ros2 run tf2_ros tf2_monitor base_link laser
ros2 run tf2_tools view_frames
ros2 plugin list
ros2 run rviz2 rviz2                     # 打开 RViz2；-d my_config.rviz 加载配置
```

环境变量速查：

```bash
export ROS_DOMAIN_ID=42
export RMW_IMPLEMENTATION=rmw_cyclonedds_cpp
export ROS_SECURITY_ENABLE=true
export ROS_SECURITY_STRATEGY=Enforce
export ROS_SECURITY_KEYSTORE=$PWD/demo_keystore
ros2 run demo_nodes_cpp talker --ros-args --enclave /talker_listener/talker
# Fast DDS XML profiles 与 loaned messages 开关
export RMW_FASTRTPS_USE_QOS_FROM_XML=1
export FASTRTPS_DEFAULT_PROFILES_FILE=$PWD/config/fastdds_profiles.xml
export ROS_DISABLE_LOANED_MESSAGES=1     # 禁用 loaned messages 借用；设为 0 可开启订阅端借用
```

## 11. 排障顺序

1. **环境**：`echo $ROS_DOMAIN_ID`、`echo $RMW_IMPLEMENTATION`、是否 source 工作空间。
2. **发现有**：`ros2 node list`、`ros2 topic list -t`（必要时 `ros2 daemon stop`）。
3. **名称与类型**：命名空间、重映射、`ros2 topic info /xxx --verbose` 的类型是否一致。
4. **QoS**：Reliability、Durability 是否兼容。
5. **数据**：`ros2 topic echo` / `hz`，必要时 `ros2 bag record` 复现。
6. **执行**：是否回调阻塞/死锁、回调组与 Executor 线程是否足够。
7. **环境诊断**：`ros2 doctor --report`、网络/组播、防火墙。

更多内容回到 [核心概念](/concepts/) 或打开 [知识拓扑图](/topology/)。
