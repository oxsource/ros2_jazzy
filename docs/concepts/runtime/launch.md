---
title: Launch 启动系统
description: Launch 用一条命令按配置启动、监控并编排多个节点；理解 XML/YAML/Python 写法、参数、命名空间、重映射与事件处理。
---

# Launch 启动系统

> **一句话理解**：Launch 是 ROS 2 的系统编排入口：用一份 launch 文件描述要运行哪些可执行文件、以什么参数与命名空间运行，并监控进程状态；`ros2 launch` 一条命令即可启动整个系统。

## 为什么需要它

一个完整的机器人系统通常有几十个节点，跨越多个可执行文件甚至多台机器：

- 手动开几十个终端逐个 `ros2 run`，既繁琐又容易漏参数；
- 不同机器人/场景需要不同的命名空间、参数文件和重映射；
- 某个进程崩溃时可能需要重启或触发恢复逻辑。

Launch 系统把这些“启动配置”代码化：

- 描述 **运行什么**：包、可执行文件、参数、环境变量；
- 描述 **怎么运行**：命名空间、重映射、参数文件、条件判断；
- **监控与反应**：监听进程启动/退出事件，执行重启或其它动作；
- 可复用：一个 launch 文件可以包含另一个 launch 文件，或根据参数组合不同子系统。

官方支持 XML、YAML、Python 三种写法。对 C++ 开发者而言，**XML 适合声明式编排，Python launch 适合需要逻辑与复用的复杂工程**；两者可以混用。

## 核心机制

### launch 文件能做什么

| 能力 | 说明 |
| --- | --- |
| 启动节点 | 指定 `package`、`executable`、`name`、`namespace` |
| 传递参数 | 节点参数、参数 YAML 文件、launch 参数（可在命令行覆盖） |
| 重映射与命名空间 | `remap`、`namespace`、`group` 作用域 |
| 包含与复用 | `include` 其它 launch 文件、声明 launch 参数、组合子系统 |
| 条件与动态逻辑 | 仅 Python 形式：`IfCondition`、`UnlessCondition`、列表推导等 |
| 事件处理 | 监听进程退出/启动等事件并执行动作（重启、记录日志、触发其它动作） |
| 进程管理 | 自动监控子进程状态，输出汇总与退出处理 |

### XML 写法

```xml
<!-- launch/demo.launch.xml -->
<launch>
  <node pkg="demo_nodes_cpp" exec="talker" name="talker"
        namespace="robot1" output="screen">
    <param name="use_sim_time" value="false"/>
    <remap from="chatter" to="/robot1/chatter"/>
  </node>

  <node pkg="demo_nodes_cpp" exec="listener" name="listener"
        namespace="robot1" output="screen"/>
</launch>
```

```bash
ros2 launch my_pkg demo.launch.xml
```

说明：

- `namespace="robot1"` 后，节点内的相对话题 `chatter` 会解析为 `/robot1/chatter`，listener 订阅同名相对话题即可匹配。
- `<param>` 设置节点参数；`<remap from="..." to="..."/>` 重映射名称。
- 参数也可用 `<arg name="use_sim_time" default="false"/>` 声明，并在命令行动态覆盖：

```bash
ros2 launch my_pkg demo.launch.xml use_sim_time:=true
```

### Python launch 写法

Python launch 文件提供更强的表达能力，常见于真实工程：

```python
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def generate_launch_description():
    use_sim_time = LaunchConfiguration("use_sim_time")

    return LaunchDescription([
        DeclareLaunchArgument("use_sim_time", default_value="false"),
        Node(
            package="demo_nodes_cpp",
            executable="talker",
            name="talker",
            namespace="robot1",
            output="screen",
            parameters=[{"use_sim_time": use_sim_time}],
            remappings=[("chatter", "/robot1/chatter")],
        ),
        Node(
            package="demo_nodes_cpp",
            executable="listener",
            name="listener",
            namespace="robot1",
            output="screen",
        ),
    ])
```

```bash
ros2 launch my_pkg demo.launch.py use_sim_time:=true
```

几乎所有 `ros2 launch` 命令都支持用 `name:=value` 形式覆盖已声明的 launch 参数；可用 `ros2 launch my_pkg demo.launch.py --show-args` 查看文件声明了哪些参数（不同写法中参数声明方式不同）。

### YAML launch 写法

Jazzy 的 launch 同时支持 XML、YAML 与 Python 三种格式，能力等价、按团队习惯选择。YAML 中节点、参数与重映射的写法：

```yaml
%YAML 1.2
---
launch:
  - arg:
      name: use_sim_time
      default: "false"

  - node:
      pkg: demo_nodes_cpp
      exec: talker
      name: talker
      namespace: robot1
      param:
        - name: use_sim_time
          value: $(var use_sim_time)
      remap:
        - from: chatter
          to: /robot1/chatter

  - node:
      pkg: demo_nodes_cpp
      exec: listener
      name: listener
      namespace: robot1
```

```bash
ros2 launch my_pkg demo.launch.yaml use_sim_time:=true
```

`$(var ...)`、`$(find-pkg-share ...)` 等是 **substitution**：在 launch 执行时求值，而不是写死在文件里。

### 参数 YAML

复杂参数通常放在 YAML 文件中，由 launch 传给节点或全局加载：

```yaml
# config/params.yaml
/**:
  ros__parameters:
    use_sim_time: false
```

```python
# 在 Node(...) 中：
parameters=["config/params.yaml"]
```

或在 Python launch 里通过 `FindPackageShare` + `PathJoinSubstitution` 拼出安装后的包内路径；直接把工作空间源码路径写死通常只适合本地调试。

### 参数替换（Substitutions）与条件

Substitutions 是在 launch 执行时才求值的变量，用于获取 launch 参数、包路径、环境变量或执行条件判断：

- XML / YAML：`$(var name)` 取 launch 参数、`$(find-pkg-share pkg)` 取包安装路径、`$(eval <python-expression>)` 求值、布尔组合 `$(and $(equals ...) ...)`；
- Python：`LaunchConfiguration('name')`、`FindPackageShare('pkg')` + `PathJoinSubstitution([...])`、`IfCondition(PythonExpression([...]))` 等；
- `if=` / `unless=` 条件可以控制任意 action 是否执行；`ros2 launch pkg file --show-args` 查看可用参数与默认值。

```python
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    use_sim = LaunchConfiguration('use_sim_time')
    return LaunchDescription([
        DeclareLaunchArgument('use_sim_time', default_value='false'),
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([FindPackageShare('my_pkg'), 'launch', 'robot.launch.py'])
            ]),
            launch_arguments={'use_sim_time': use_sim}.items(),
        ),
    ])
```

### 事件处理（Event Handlers）

launch 系统会监控子进程与动作的状态变化并发出事件。官方事件处理教程以 Python launch 展示 `RegisterEventHandler` 与以下事件：

| 事件处理器 | 触发时机 |
| --- | --- |
| `OnProcessStart` | 指定进程开始启动 |
| `OnProcessIO` | 子进程向 stdout/stderr 输出 |
| `OnExecutionComplete` | 某个 action 执行完成 |
| `OnProcessExit` | 进程退出 |
| `OnShutdown` | launch 请求关闭 |

典型用途：某个节点退出时自动关闭整个 launch；启动完成后调用服务或启动依赖节点；根据子进程输出记录日志。最小示例（动作需放入 `LaunchDescription([...])`）：

```python
from launch.actions import EmitEvent, LogInfo, RegisterEventHandler
from launch.event_handlers import OnProcessExit
from launch.events import Shutdown

RegisterEventHandler(
    OnProcessExit(
        target_action=talker_node,
        on_exit=[
            LogInfo(msg='talker exited, shutting down launch'),
            EmitEvent(event=Shutdown(reason='talker exited')),
        ],
    )
)
```

### 大型项目组织方式

官方《Managing large projects》建议：

- **拆分可复用子 launch 文件**：按子系统（底盘、传感器、TF、RViz、仿真世界）拆成独立 launch，再在顶层 launch 中用 `include` 组合；切换真实/仿真机器人时只需替换某个子文件或参数；
- **用命名空间隔离同类节点**：在节点或 `include` 上设置 namespace，或用 `PushROSNamespace`（Python）给整组节点统一加前缀，避免名称冲突；
- **声明带默认值的 launch 参数**：顶层通过参数向子 launch 透传（如 `target_frame`、`use_sim_time`），命令行用 `name:=value` 覆盖；
- **参数放 YAML 配置文件**：大项目大量参数放 `config/*.yaml`，按节点名/命名空间组织，必要时用通配符让多个同类节点共用参数；
- **RViz 配置也由 launch 启动**：作为节点带 `-d` 参数启动 RViz2，避免手动加载视图；
- **环境变量可用于命名空间**：launch 支持环境变量替换，便于区分不同主机/机器人实例。

## 用 CLI 检查 launch

```bash
# 启动 launch 文件
ros2 launch my_pkg demo.launch.py

# 查看 launch 支持的事件/参数（部分文件）
ros2 launch my_pkg demo.launch.py --show-args

# 列出包内安装的 launch 文件
ros2 pkg prefix my_pkg
find $(ros2 pkg prefix my_pkg)/share/my_pkg/launch -type f
```

Launch 文件必须安装到包的 `share/` 目录（C++ 包在 `CMakeLists.txt` 中用 `install(DIRECTORY launch config DESTINATION share/${PROJECT_NAME})`），`ros2 launch` 才能按包名找到它。

## 常见误区

::: warning Launch 使用中的高频坑
- **Launch 文件不是节点**：它只是配置与编排脚本，运行在独立的 launch 进程中，不参与 ROS 计算图。
- **改了 launch 文件却没有重新安装**：`ros2 launch` 读取的是 `install/`（或符号链接安装）下的文件；普通安装模式下需要重新 `colcon build` 或 `--symlink-install`。
- **Python launch 缺少 `generate_launch_description()`**：这是 `ros2 launch` 要求的入口函数，返回 `LaunchDescription`。
- **命名空间与重映射冲突**：节点用 `namespace` 后仍需检查相对名称与绝对名称；`/robot1/chatter` 是绝对名称，不会再受命名空间影响。
- **在 launch 参数里写错节点名**：YAML 覆盖参数时的键是节点全名或通配符（如 `/**`）；写错名字不会报错，只是参数没生效。
- **在 launch 里做重阻塞操作**：Python launch 中 `OpaqueFunction` 等同步代码应保持轻量；复杂逻辑放入节点而不是 launch 脚本。
:::

## 与周边概念的关系

- **前置**：[节点 Node](/concepts/basics/nodes) · [参数 Parameter](/concepts/basics/parameters)
- **同层**：[发现与 Domain ID](/concepts/runtime/discovery-domain)（多机/多域启动时常配合环境变量） · [组合与组件](/concepts/runtime/composition)（launch 可编排组件容器） · [生命周期节点](/concepts/runtime/lifecycle)
- **架构**：[工程与构建架构](/architecture/engineering) · [执行模型](/architecture/execution)

## 官方文档

- [About Launch](https://docs.ros.org/en/jazzy/Concepts/Basic/About-Launch.html)
- [Launch Tutorials (Main)](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Launch-Main.html)
- [Launch file different formats](https://docs.ros.org/en/jazzy/How-To-Guides/Launch-file-different-formats.html)
- [Using substitutions in launch files](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Using-Substitutions.html)
- [Using event handlers](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Using-Event-Handlers.html)
- [Using ROS 2 Launch for Large Projects](https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Launch/Using-ROS2-Launch-For-Large-Projects.html)
