---
title: 插件 Pluginlib
description: 使用 pluginlib 与 class_loader 在运行时动态加载 C++ 插件：定义抽象基类、导出实现、声明插件 XML、注册 CMake 并用 ClassLoader 创建实例。
---

# 插件 Pluginlib

> **一句话理解**：`pluginlib` 是 ROS 2 的 C++ 插件加载库：应用只需依赖抽象基类，运行时通过 `pluginlib::ClassLoader` 打开共享库并按名称创建插件实例，从而在不修改、不重新编译应用的情况下扩展行为。

## 为什么需要它

如果应用在编译期直接链接所有具体实现，每增加一种算法或驱动都要修改应用代码并重新构建：

- 上层应用只需要“算法”接口，而不应关心具体实现；
- 不同团队/厂商可以提供各自的插件库，在部署时动态替换；
- 同一种能力可以在运行时按参数选择不同实现。

`pluginlib` 解决的正是这件事：插件类编译成共享库（`.so` / `.dll`），应用通过基类和声明信息找到并加载它，**不需要在应用中声明对插件包的依赖，也不需要包含插件实现头文件**。RViz 的 Display/Panel 插件等 ROS 2 组件都采用这种机制。

## 核心机制

| 角色 | 职责 |
| --- | --- |
| **基类包** | 定义抽象基类与稳定接口；插件和使用者都只依赖它 |
| **插件实现包** | 继承基类，用 `PLUGINLIB_EXPORT_CLASS` 导出；提供插件声明 XML 并用 CMake 注册 |
| **插件声明 XML** | 告诉 `pluginlib`：插件库路径、插件类型、基类类型、说明与可选查找名 |
| **`pluginlib::ClassLoader<Base>`** | 在运行时根据插件类型或查找名创建实例 |
| **`ros2 plugin list`** | 查看已注册的插件及其基类 |

要点：

- 基类必须是**无参可构造**的：`pluginlib` 要求插件能被默认构造；需要参数时在创建后调用初始化方法（例如 `initialize()`）；
- 导出宏的两个参数分别是**插件类的完全限定类型**与**基类的完全限定类型**；
- ROS 2 中通过 CMake 的 `pluginlib_export_plugin_description_file(<基类包> plugins.xml)` 导出声明（这与 ROS 1 在 `package.xml` 中导出不同）；
- 基类头文件与 CMake 目标需要正确安装和导出，插件实现包才能找到基类定义。

## 最小工作流：多边形插件

先创建基类包与插件实现包（官方教程使用两个 `ament_cmake` 包）：

```bash
ros2 pkg create --build-type ament_cmake --dependencies pluginlib \
  --node-name area_node polygon_base
ros2 pkg create --build-type ament_cmake --dependencies polygon_base pluginlib \
  --library-name polygon_plugins polygon_plugins
```

### 1. 基类包：`polygon_base`

```cpp
// include/polygon_base/regular_polygon.hpp
#ifndef POLYGON_BASE_REGULAR_POLYGON_HPP
#define POLYGON_BASE_REGULAR_POLYGON_HPP

namespace polygon_base
{
class RegularPolygon
{
public:
  virtual void initialize(double side_length) = 0;
  virtual double area() = 0;
  virtual ~RegularPolygon() = default;
};
}  // namespace polygon_base

#endif
```

基类包需把 `pluginlib` 作为依赖，并将头文件作为接口库安装/导出（关键 CMake 节选）：

```cmake
find_package(pluginlib REQUIRED)

add_library(${PROJECT_NAME} INTERFACE)
add_library(${PROJECT_NAME}::${PROJECT_NAME} ALIAS ${PROJECT_NAME})
target_compile_features(${PROJECT_NAME} INTERFACE c_std_99 cxx_std_17)
target_include_directories(${PROJECT_NAME} INTERFACE
  $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
  $<INSTALL_INTERFACE:include/${PROJECT_NAME}>
)
target_link_libraries(${PROJECT_NAME} INTERFACE ${pluginlib_TARGETS})

install(DIRECTORY include/ DESTINATION include/${PROJECT_NAME})
install(TARGETS ${PROJECT_NAME} EXPORT export_${PROJECT_NAME})
install(EXPORT export_${PROJECT_NAME} NAMESPACE ${PROJECT_NAME}::
  DESTINATION share/${PROJECT_NAME}/cmake)

ament_export_include_directories(include)
ament_export_targets(export_${PROJECT_NAME})
ament_package()
```

### 2. 插件实现包：`polygon_plugins`

```cpp
// src/polygon_plugins.cpp
#include <cmath>
#include <polygon_base/regular_polygon.hpp>
#include <pluginlib/class_list_macros.hpp>

namespace polygon_plugins
{
class Square : public polygon_base::RegularPolygon
{
public:
  void initialize(double side_length) override { side_length_ = side_length; }
  double area() override { return side_length_ * side_length_; }

private:
  double side_length_ = 0.0;
};

class Triangle : public polygon_base::RegularPolygon
{
public:
  void initialize(double side_length) override { side_length_ = side_length; }
  double area() override
  {
    const double height = std::sqrt(
      side_length_ * side_length_ - (side_length_ / 2.0) * (side_length_ / 2.0));
    return 0.5 * side_length_ * height;
  }

private:
  double side_length_ = 0.0;
};
}  // namespace polygon_plugins

PLUGINLIB_EXPORT_CLASS(polygon_plugins::Square, polygon_base::RegularPolygon)
PLUGINLIB_EXPORT_CLASS(polygon_plugins::Triangle, polygon_base::RegularPolygon)
```

插件声明 XML（`plugins.xml`）：

```xml
<library path="polygon_plugins">
  <class type="polygon_plugins::Square" base_class_type="polygon_base::RegularPolygon">
    <description>This is a square plugin.</description>
  </class>
  <class type="polygon_plugins::Triangle" base_class_type="polygon_base::RegularPolygon"
         name="awesome_triangle">
    <description>This is a triangle plugin.</description>
  </class>
</library>
```

- `library path` 填共享库名（ROS 2 中无需 `lib` 前缀）；
- `class type` 是插件类完全限定名；`base_class_type` 是基类完全限定名；
- `name` 可选；有 `name` 时创建实例可用查找名（如 `awesome_triangle`），否则使用 `type`。

在插件包 `CMakeLists.txt` 中导出声明：

```cmake
find_package(pluginlib REQUIRED)
pluginlib_export_plugin_description_file(polygon_base plugins.xml)
```

### 3. 使用方：通过 `ClassLoader` 创建插件

```cpp
#include <memory>
#include <pluginlib/class_loader.hpp>
#include <polygon_base/regular_polygon.hpp>

int main(int argc, char ** argv)
{
  (void)argc;
  (void)argv;

  pluginlib::ClassLoader<polygon_base::RegularPolygon> loader(
    "polygon_base", "polygon_base::RegularPolygon");

  try {
    auto triangle = loader.createSharedInstance("awesome_triangle");
    triangle->initialize(10.0);

    auto square = loader.createSharedInstance("polygon_plugins::Square");
    square->initialize(10.0);

    // 使用 triangle->area() / square->area()
  } catch (const pluginlib::PluginlibException & ex) {
    // 插件加载失败时打印 ex.what()
  }
  return 0;
}
```

`ClassLoader` 的两个构造参数是**基类所在包名**与**基类完全限定类型**。使用方只依赖 `polygon_base`，不需要依赖 `polygon_plugins`。

### 4. 构建、查看与运行

```bash
colcon build --packages-select polygon_base polygon_plugins
source install/setup.bash
ros2 plugin list          # 确认插件已注册（来自 ros2plugin 包）
ros2 run polygon_base area_node
```

若 Debian 包安装环境中没有 `ros2 plugin` 命令，官方教程提示可安装 `ros-{DISTRO}-ros2plugin`。

## 常见误区

::: warning Pluginlib 使用中的高频坑
- **基类需要带参构造**：`pluginlib` 创建插件时要求无参构造函数；参数通过 `initialize()` 等方法传入。
- **插件未出现在 `ros2 plugin list`**：检查是否写了 `PLUGINLIB_EXPORT_CLASS`、XML 的 `type`/`base_class_type` 是否完全匹配、CMake 是否调用了 `pluginlib_export_plugin_description_file`。
- **基类头文件不可见**：基类包要安装并导出头文件与 CMake 目标，否则插件包或使用方编译失败。
- **使用方声明依赖插件包**：使用方只需依赖基类包；动态加载由 `ClassLoader` 完成。
- **未处理加载异常**：插件名拼错、库找不到、基类不匹配都会抛 `pluginlib::PluginlibException`，应捕获并记录 `what()`。
- **把插件与组合组件混淆**：Pluginlib 解决“动态加载 C++ 类”，Composition 解决“多个节点进程内组合与零拷贝”，两者可以同时用于不同层次。
:::

## 与周边概念的关系

- **前置**：[功能包与工作空间](/concepts/engineering/packages-workspace) · [构建系统](/concepts/engineering/build-system)
- **相关**：[组合与组件](/concepts/runtime/composition) · [RViz 可视化](/concepts/tools/rviz)（自定义 Display/Panel 插件）
- **架构**：[工程与构建架构](/architecture/engineering)

## 官方文档

- [Creating and using plugins (C++)](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Pluginlib.html)
