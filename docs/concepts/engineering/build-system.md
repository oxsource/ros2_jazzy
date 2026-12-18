---
title: 构建系统
description: 理解 colcon（元构建）、CMake（构建工具）与 ament_cmake（构建助手）三层职责，掌握 C++ 包 CMakeLists 写法、接口构建与测试集成。
---

# 构建系统

> **一句话理解**：ROS 2 的构建体系由三层组成：**colcon** 负责多包拓扑排序与调度，**CMake** 负责单个 C++ 包的实际编译安装，**ament_cmake** 提供 ROS 2 的包约定、依赖查找与环境集成。

<BuildFlow />

## 为什么需要它

一个工作空间里有几十个包，它们之间有依赖关系：接口包必须先生成头文件，节点包才能编译；底层库包必须先安装，上层应用才能 `find_package`。而且不同包可能使用不同构建系统（C++ 用 CMake，Python 用 setuptools）。

ROS 2 通过分层解决：

- **构建工具（build tool）**：知道怎么编译**一个包**（CMake / setuptools）；
- **构建助手（build helpers）**：让 CMake 写起来符合 ROS 约定（`ament_cmake` 等）；
- **元构建工具（meta-build tool）**：发现工作空间里所有包，按依赖排序逐个调用构建工具（`colcon`）。

## 核心机制

### 三层职责

| 层 | 组件 | 关键职责 |
| --- | --- | --- |
| 元构建工具 | `colcon` | 搜索 `package.xml`、构建包依赖图、拓扑排序、并行调度、收集日志 |
| 构建工具 | CMake（C++）、setuptools（Python） | 编译、链接、安装单个包 |
| 构建助手 | `ament_cmake`、`ament_package`、`ament_lint` | 提供 `find_package` 查找包、环境钩子、安装约定、测试/lint 集成 |

`ament` 几个核心仓库：

- **`ament_package`**：提供 `package.xml` 解析工具、环境钩子模板等基础设施；
- **`ament_cmake`**：提供 CMake 宏/函数集合；日常只需依赖聚合包 `ament_cmake`；
- **`ament_lint`**：提供风格检查、静态检查、版权检查等 lint 与测试工具。

### ament_cmake 包的 CMakeLists 模板

```cmake
cmake_minimum_required(VERSION 3.8)
project(my_pkg)

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
  add_compile_options(-Wall -Wextra -Wpedantic)
endif()

# 1. 查找依赖
find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(std_msgs REQUIRED)

# 2. 构建可执行文件
add_executable(my_node src/my_node.cpp)
ament_target_dependencies(my_node rclcpp std_msgs)

# 3. 安装可执行文件到 lib/<pkg>，ros2 run 依赖此约定
install(TARGETS my_node
  DESTINATION lib/${PROJECT_NAME})

# 4. 安装 launch / config 等资源到 share/<pkg>
install(DIRECTORY launch config
  DESTINATION share/${PROJECT_NAME})

# 5. 运行 ament lint（可选但推荐）
if(BUILD_TESTING)
  find_package(ament_lint_auto REQUIRED)
  ament_lint_auto_find_test_dependencies()
endif()

# 6. 必须是最后一条
ament_package()
```

关键点：

- `ament_target_dependencies(target rclcpp std_msgs)` 会根据 `find_package` 结果设置 include 路径、库链接与编译定义。现代 CMake 也可使用导入目标（如 `rclcpp::rclcpp`），但 `ament_target_dependencies` 仍广泛使用。
- 若包对外提供库，需要 `ament_export_targets` / `ament_export_dependencies` 等导出，供下游 `find_package` 使用。
- `ament_package()` **必须放在文件末尾**，它负责生成包索引、环境钩子与 CMake 配置。
- `install(DIRECTORY ...)` 把 launch、YAML 等资源装到 `share/${PROJECT_NAME}`；没有这一步，`ros2 launch` 会找不到文件。

### 接口包的构建

定义 `.msg/.srv/.action` 的包使用 `rosidl_default_generators`：

```cmake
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

对应 `package.xml` 需要：

```xml
<buildtool_depend>ament_cmake</buildtool_depend>
<buildtool_depend>rosidl_default_generators</buildtool_depend>
<depend>std_msgs</depend>
<exec_depend>rosidl_default_runtime</exec_depend>
<member_of_group>rosidl_interface_packages</member_of_group>
```

下游节点包依赖该接口包后，在编译时由 `rosidl` 生成 C++ 头文件与类型支持库，并安装到 `install/<interface_pkg>/`，供所有依赖包使用。

### colcon 的常用行为

```bash
# 构建整个工作空间（推荐开启符号链接安装）
colcon build --symlink-install

# 只构建某包及其依赖
colcon build --packages-up-to my_pkg

# 只构建指定包
colcon build --packages-select my_pkg

# 透传 CMake 参数（例如切换 Release）
colcon build --cmake-args -DCMAKE_BUILD_TYPE=Release

# 查看某个包的构建日志
colcon build --packages-select my_pkg --event-handlers console_direct+

# 运行测试并汇总结果
colcon test --packages-select my_pkg
colcon test-result --verbose
```

`colcon` 会在 `log/` 目录保存每次构建的日志与事件；构建失败时先看终端末尾的报错，再按提示定位到具体包与 CMake 输出。

## 常见误区

::: warning 构建系统使用中的高频坑
- **`ament_package()` 没放最后**：会导致包配置不完整或构建报错；它必须位于 CMakeLists.txt 末尾。
- **`package.xml` 缺依赖导致下游找不到**：C++ 能编过但安装/导出不完整；`package.xml` 的依赖声明与 `CMakeLists.txt` 的 `find_package` 要一致。
- **忘记安装 launch/config**：本地源码路径存在不代表安装空间存在；`ros2 launch` 读取的是 `install/share/<pkg>/...`。
- **接口改完只重编接口包**：下游包依赖生成的头文件，接口变更后要重编所有依赖该接口的包（或整个工作空间）。
- **清理不彻底**：切换分支、更换编译器或依赖版本后出现奇怪错误时，删除 `build/` 与 `install/` 后重新构建往往最快。
- **在错误目录执行 colcon**：必须是包含 `src/` 的工作空间根目录；`colcon` 也支持 `--base-paths src` 等参数。
- **混淆 `cmake` 与 `ament_cmake` 包类型**：`package.xml` 的 `<build_type>` 必须与 `CMakeLists.txt` 是否调用 `ament_package()` 等约定匹配。
:::

## 与周边概念的关系

- **前置**：[功能包与工作空间](/concepts/engineering/packages-workspace) · [接口与消息](/concepts/basics/interfaces)
- **相关**：[Launch 启动系统](/concepts/runtime/launch) · [客户端库分层](/concepts/engineering/client-libraries) · [RMW 与 DDS](/concepts/engineering/rmw-dds)
- **架构**：[工程与构建架构](/architecture/engineering)

## 官方文档

- [About Build System](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Build-System.html)
- [Colcon Tutorial](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Colcon-Tutorial.html)
- [Creating Your First ROS 2 Package](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-Your-First-ROS2-Package.html)
- [ament_cmake Documentation](https://docs.ros.org/en/jazzy/How-To-Guides/Ament-CMake-Documentation.html)
