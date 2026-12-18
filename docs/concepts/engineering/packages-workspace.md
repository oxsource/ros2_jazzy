---
title: 功能包与工作空间
description: 功能包是 ROS 2 的软件组织单位，工作空间用 src/build/install/log 与 overlay 机制管理多包开发。
---

# 功能包与工作空间

> **一句话理解**：**功能包（package）** 是 ROS 2 的软件组织单位（根目录包含 `package.xml`）；**工作空间（workspace）** 是包含 `src/`、`build/`、`install/`、`log/` 的开发目录，通过 overlay 机制把构建结果叠加到已有 ROS 环境上。

## 为什么需要它

一个机器人项目通常包含很多模块：自定义接口、驱动、感知、规划、控制、launch 配置、测试……如果全部放在一个工程里，依赖会纠缠，某一部分也无法单独复用或发布。

功能包提供**最小可复用单元**：

- 一个包只做一类事（例如 `my_interfaces` 只放接口，`my_driver` 只放驱动）；
- 每个包声明自己的依赖与构建方式；
- 包可以被其它包依赖，也可以被独立构建、测试与发布。

工作空间则管理多个包的**开发与覆盖**：你可以在不修改 `/opt/ros/jazzy` 的情况下开发并覆盖某个包，也可以叠加多个工作空间。

## 核心机制

### 功能包的判定与类型

一个目录只要包含 `package.xml` 清单文件，就被 ROS 2 工具识别为功能包。`package.xml`（REP 127 / REP 140）包含：

- 包名（全局唯一，通常小写字母+下划线）、版本、描述、维护者、许可证；
- 依赖声明（构建依赖、运行依赖、测试依赖等）；
- 构建类型声明：

```xml
<export>
  <build_type>ament_cmake</build_type>
</export>
```

常见包类型：

| 类型 | 构建工具 | 说明 |
| --- | --- | --- |
| `ament_cmake` | CMake | C++ 包的标准选择 |
| `ament_python` | setuptools | Python 包（本手册不展开） |
| `cmake` | CMake | 纯 CMake 包，不遵循 ament 约定 |
| `python` | setuptools | 纯 Python 包 |

`package.xml` 中常见依赖标签：

| 标签 | 含义 |
| --- | --- |
| `<buildtool_depend>` | 构建工具依赖，如 `ament_cmake` |
| `<depend>` | 同时包含构建、导出与运行依赖（最常用） |
| `<build_depend>` / `<exec_depend>` | 仅构建期 / 仅运行期依赖 |
| `<test_depend>` | 测试依赖（如 `ament_lint_auto`） |

### 工作空间布局

```text
~/ws/
├── src/                     # 源码空间：一个子目录一个包
│   ├── my_interfaces/
│   └── my_pkg/
├── build/                   # 构建空间：CMake 中间文件（不要手改）
├── install/                 # 安装空间：可执行文件、库、头文件、setup.bash
└── log/                     # 构建日志
```

**overlay / underlay**：

```text
/opt/ros/jazzy (underlay)  ──source──▶  基础 ROS 环境
      ▲
      │ 叠加
~/ws/install (overlay)     ──source──▶  覆盖同名包、补充新包
```

```bash
source /opt/ros/jazzy/setup.bash   # underlay
source ~/ws/install/setup.bash     # overlay（必须在 underlay 之后）
```

- overlay 中的同名包会覆盖 underlay 中的版本；
- `colcon` 默认把每个包安装到 `install/<pkg>`（隔离安装），`--merge-install` 则合并到同一前缀；
- 每个包安装后都可贡献环境钩子，`setup.bash` 会把所有包的路径（如 `AMENT_PREFIX_PATH`、`LD_LIBRARY_PATH`、`PATH`）合并起来。

### 创建与构建一个 C++ 包

```bash
cd ~/ws/src

# 使用模板创建 ament_cmake 包，并声明依赖
ros2 pkg create --build-type ament_cmake my_pkg --dependencies rclcpp std_msgs

cd ~/ws
colcon build --symlink-install --packages-select my_pkg
source install/setup.bash
ros2 pkg executables my_pkg
```

生成的 `my_pkg` 目录结构：

```text
my_pkg/
├── CMakeLists.txt
├── package.xml
├── include/my_pkg/          # 公共头文件（如果对外提供库）
└── src/                     # 源文件与 main
```

如果包里还要安装 launch 文件与配置 YAML，在 `CMakeLists.txt` 中追加：

```cmake
install(DIRECTORY launch config
  DESTINATION share/${PROJECT_NAME})
```

这样 `ros2 launch my_pkg xxx.launch.xml` 才能从安装空间找到它们。

### 常用命令速查

```bash
colcon list                                   # 列出工作空间内的包与路径
colcon build                                  # 构建全部包
colcon build --symlink-install                # 符号链接安装，便于改非编译资源
colcon build --packages-select my_pkg         # 只构建指定包
colcon build --packages-up-to my_pkg          # 构建指定包及其依赖
colcon build --packages-skip my_pkg           # 跳过某包
colcon build --cmake-args -DCMAKE_BUILD_TYPE=Release
colcon test && colcon test-result --verbose   # 运行测试并查看结果

ros2 pkg list | grep my_pkg                   # 环境里可发现的包
ros2 pkg prefix my_pkg                        # 包安装前缀路径
ros2 pkg executables my_pkg                   # 包内可执行文件
ros2 pkg xml my_pkg                           # 查看 package.xml
```

> 修改 `.cpp`/`.hpp` 后仍需重新 `colcon build`（即使使用 `--symlink-install`）。`--symlink-install` 主要让 Python 文件、YAML、launch 等资源修改后立即生效。

## 常见误区

::: warning 功能包与工作空间的高频坑
- **忘记 source overlay**：新终端只 source 了 `/opt/ros/jazzy`，于是 `ros2 run my_pkg` 找不到自己的包，或运行的是旧版本 overlay。
- **在 `src/` 里执行 colcon build**：应在工作空间根目录（`src` 的上一级）执行；否则会在错误位置生成 build/install。
- **直接修改 `build/` 或 `install/`**：这些是构建产物，重新构建会被覆盖；应改 `src/` 后重编，或必要时清理 `build/ install/ log/` 重来。
- **新增包后没有重新 build**：`ros2 pkg` 与 `install/setup.bash` 的内容来自构建结果，新增包必须重新 `colcon build`。
- **package.xml 缺依赖**：CMake 能找到但运行时缺动态库/包，或下游构建失败；声明依赖是 `rosdep`、colcon 拓扑排序与发布的基础。
- **同名包覆盖**：overlay 中与 underlay 同名的包会覆盖后者；这是特性，但也容易让你误以为自己没改过的行为变了，排查时用 `ros2 pkg prefix` 看实际使用路径。
- **包名不规范**：包含大写字母、连字符或与已有系统包重名通常会导致构建/安装问题；遵循小写+下划线。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes)
- **后续**：[构建系统](/concepts/engineering/build-system) · [接口与消息](/concepts/basics/interfaces)（接口包） · [Launch 启动系统](/concepts/runtime/launch) · [客户端库分层](/concepts/engineering/client-libraries)
- **架构**：[工程与构建架构](/architecture/engineering)

## 官方文档

- [Creating a Workspace](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html)
- [Creating Your First ROS 2 Package](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Creating-Your-First-ROS2-Package.html)
- [Colcon Tutorial](https://docs.ros.org/en/jazzy/Tutorials/Beginner-Client-Libraries/Colcon-Tutorial.html)
- [About Build System](https://docs.ros.org/en/jazzy/Concepts/Advanced/About-Build-System.html)
