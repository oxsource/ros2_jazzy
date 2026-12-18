---
title: 工程与构建架构
description: 工作空间、功能包、colcon 与 ament_cmake、rosidl 接口生成和 Launch 编排构成的工程体系。
---

# 工程与构建架构：包、工作空间与部署

<p class="lead">ROS 2 的 C++ 工程由<strong>功能包（package）</strong>组成，多个包放在<strong>工作空间（workspace）</strong>里由 <code>colcon</code> 按依赖顺序构建。理解这一套结构，能帮你回答：头文件为什么找不到？改了接口为什么要重编？为什么 <code>source install/setup.bash</code> 之后命令才能用？</p>

<BuildFlow />

## 工作空间与覆盖机制

典型的工作空间结构：

```text
ws/
├── src/                     # 源码空间：每个子目录是一个功能包
│   ├── my_interfaces/
│   │   ├── msg/MyMessage.msg
│   │   ├── CMakeLists.txt
│   │   └── package.xml
│   └── my_pkg/
│       ├── include/my_pkg/
│       ├── src/my_node.cpp
│       ├── CMakeLists.txt
│       └── package.xml
├── build/                   # 构建空间：CMake 中间产物（不要手动修改）
├── install/                 # 安装空间：可执行文件、库、头文件、setup.bash
└── log/                     # 构建日志
```

- **overlay / underlay**：`/opt/ros/jazzy` 是底层环境（underlay），你的工作空间是覆盖层（overlay）。执行 `source /opt/ros/jazzy/setup.bash` 后再 `source install/setup.bash`，后者会把你的安装空间叠加到环境变量前面。
- **setup.bash 的作用**：把可执行文件加入 `PATH`、把包索引路径加入 `AMENT_PREFIX_PATH` 等，让 `ros2 run`、`ros2 pkg` 与 CMake 的 `find_package` 能找到你的包。
- **`--symlink-install`**：安装空间里用符号链接指向源码/构建产物；修改 Python 脚本、YAML 或 launch 文件后无需重新 install，但 C++ 代码改动仍需要重新编译。

切换或重建环境时，打开新终端后务必重新 source。如果出现“明明编译过却找不到包”，先检查当前终端是否已经 source 了工作空间。

## 一个最小 C++ 包

一个 `ament_cmake` C++ 包通常包含 `package.xml`、`CMakeLists.txt`、`include/` 与 `src/`：

```xml
<!-- package.xml -->
<?xml version="1.0"?>
<?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematyping="true"?>
<package format="3">
  <name>my_pkg</name>
  <version>0.1.0</version>
  <description>Minimal C++ node package.</description>
  <maintainer email="dev@example.com">dev</maintainer>
  <license>Apache-2.0</license>

  <buildtool_depend>ament_cmake</buildtool_depend>
  <depend>rclcpp</depend>
  <depend>std_msgs</depend>

  <export>
    <build_type>ament_cmake</build_type>
  </export>
</package>
```

```cmake
# CMakeLists.txt
cmake_minimum_required(VERSION 3.8)
project(my_pkg)

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(std_msgs REQUIRED)

add_executable(my_node src/my_node.cpp)
ament_target_dependencies(my_node rclcpp std_msgs)

install(TARGETS my_node
  DESTINATION lib/${PROJECT_NAME})

ament_package()
```

几个要点：

- `package.xml` 是包的清单与依赖声明，`<export><build_type>ament_cmake</build_type></export>` 告诉工具使用哪个构建类型。
- `CMakeLists.txt` 负责真正的编译与安装规则；`ament_target_dependencies` 会把依赖包的 include 路径与库自动接上。
- 可执行文件安装到 `lib/<package_name>/`，`ros2 run my_pkg my_node` 就是基于这个约定找到它。

## 构建系统的三层职责

官方文档把构建体系拆成三个概念：

| 角色 | ROS 2 中的实现 | 职责 |
| --- | --- | --- |
| 构建工具（Build tool） | CMake（C++）、setuptools（Python） | 编译与安装**单个包** |
| 构建助手（Build helpers） | `ament_cmake`、`ament_package`、`ament_lint` | 提供包规范、依赖查找、环境钩子、测试与 lint 集成 |
| 元构建工具（Meta-build tool） | `colcon` | 发现多个包、按依赖拓扑排序、依次调用各包的构建工具 |

`colcon` 不直接编译代码，它只是“调度者”；`CMake` 不知道其他包的存在，它通过 `ament_cmake` 的 `find_package` 使用已安装的依赖。因此构建顺序是：先安装被依赖的包（如接口包），再构建依赖它的包。

## 接口包与依赖传递

定义自定义接口的包也是普通的功能包，只是使用 `rosidl` 生成代码。一个最小接口包的关键配置如下：

```xml
<!-- package.xml 片段 -->
<buildtool_depend>ament_cmake</buildtool_depend>
<buildtool_depend>rosidl_default_generators</buildtool_depend>
<depend>std_msgs</depend>
<exec_depend>rosidl_default_runtime</exec_depend>
<member_of_group>rosidl_interface_packages</member_of_group>
```

```cmake
# CMakeLists.txt 片段
find_package(ament_cmake REQUIRED)
find_package(rosidl_default_generators REQUIRED)
find_package(std_msgs REQUIRED)

rosidl_generate_interfaces(${PROJECT_NAME}
  "msg/MyMessage.msg"
  "srv/MyService.srv"
  DEPENDENCIES std_msgs
)

ament_package()
```

下游 C++ 包在 `package.xml` 中依赖 `my_interfaces`，在 `CMakeLists.txt` 中 `find_package(my_interfaces REQUIRED)` 并链接/依赖它，之后即可：

```cpp
#include "my_interfaces/msg/my_message.hpp"
#include "my_interfaces/srv/my_service.hpp"
```

修改接口文件后，构建系统会重新生成代码；但所有依赖该接口的 C++ 包都需要重新编译，否则会出现 ABI 或字段不一致。

## Launch：部署期的编排

Launch 文件描述“要运行哪些可执行文件、以什么参数、在什么命名空间下运行”，由 `ros2 launch` 执行。它支持 XML、YAML、Python 三种写法；XML 直观且纯声明式，适合简单编排。下面是一个启动 talker 与 listener 并设置参数、命名空间的 XML 示例：

```xml
<!-- launch/demo.launch.xml -->
<launch>
  <node pkg="demo_nodes_cpp" exec="talker" name="talker" namespace="robot1">
    <param name="use_sim_time" value="false"/>
  </node>
  <node pkg="demo_nodes_cpp" exec="listener" name="listener" namespace="robot1">
    <remap from="chatter" to="/robot1/chatter"/>
  </node>
</launch>
```

```bash
ros2 launch my_pkg demo.launch.xml
```

Python launch 文件（`*.launch.py`）更常用于需要条件判断、包含其它 launch 文件或编写复杂逻辑的工程；实际项目中经常能直接看到 `LaunchDescription`、`Node(...)` 这类写法。更完整的写法、参数 YAML 与事件处理见 [Launch 启动系统](/concepts/runtime/launch)。

## 从构建到运行的典型流程

```bash
# 1. 在 src/ 下创建或放入功能包
cd ~/ws/src

# 2. 回到工作空间根目录构建（首次会构建全部包）
cd ~/ws
colcon build --symlink-install

# 3. 让当前终端使用新构建的环境
source install/setup.bash

# 4. 检查包与可执行文件
ros2 pkg list | grep my_pkg
ros2 pkg executables my_pkg

# 5. 运行节点或启动 launch
ros2 run my_pkg my_node
ros2 launch my_pkg demo.launch.xml
```

常用构建选项：

| 选项 | 作用 |
| --- | --- |
| `--packages-select pkg_a pkg_b` | 只构建指定包 |
| `--packages-up-to pkg_a` | 构建指定包及其依赖 |
| `--symlink-install` | 安装空间使用符号链接，便于修改非编译资源 |
| `--cmake-args -DCMAKE_BUILD_TYPE=Release` | 透传 CMake 参数 |
| `--event-handlers console_direct+` | 直接输出完整构建日志 |

`rosdep` 用于在构建前安装系统依赖（读取 `package.xml` 中的依赖声明）；`ros2 doctor` 用于检查环境与配置问题。

## 关联阅读

- 深入概念：[功能包与工作空间](/concepts/engineering/packages-workspace) · [构建系统](/concepts/engineering/build-system) · [接口与消息](/concepts/basics/interfaces) · [Launch 启动系统](/concepts/runtime/launch) · [组合与组件](/concepts/runtime/composition)
- 架构其他篇：[分层软件栈](/architecture/software-stack) · [执行模型](/architecture/execution)

## 官方文档

- [About Build System](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Build-System.html)
- [About Launch](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Launch.html)
- [Creating a Workspace](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html)
- [Colcon Tutorial](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Colcon-Tutorial.html)
