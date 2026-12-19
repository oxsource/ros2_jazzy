export type Priority = '必读' | '选读' | '查阅'

export interface OfficialEntry {
  section: string
  title: string
  url: string
  focus: string
  local?: string
  localLabel?: string
  priority: Priority
  stage: string
}

const DOCS = 'https://docs.ros.org/en/jazzy'

export const officialIndex: OfficialEntry[] = [
  // 入口与安装
  {
    section: '入口',
    title: 'ROS 2 Documentation: Jazzy',
    url: `${DOCS}/index.html`,
    focus: '官方文档首页：Installation、Tutorials、How-To-Guides、Concepts、Releases 等总入口。',
    local: '/topology/',
    localLabel: '知识拓扑',
    priority: '必读',
    stage: '总览'
  },
  {
    section: '入口',
    title: 'Installation',
    url: `${DOCS}/Installation.html`,
    focus: 'Jazzy 安装指南。Ubuntu 24.04 (Noble) 是 Tier 1 平台，C++ 开发者通常使用二进制安装 + rosdep。',
    priority: '必读',
    stage: '入门'
  },
  {
    section: '入口',
    title: 'Tutorials',
    url: `${DOCS}/Tutorials.html`,
    focus: '官方教程总目录，按 Beginner CLI、Beginner Client Libraries、Intermediate、Demos、Advanced 组织。',
    priority: '必读',
    stage: '入门'
  },
  {
    section: '入口',
    title: 'How-To-Guides',
    url: `${DOCS}/How-To-Guides.html`,
    focus: '面向具体问题的操作指南（参数、Launch、QoS、RMW 切换、迁移、录制、测试等），按需查阅即可。',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: '入口',
    title: 'Concepts',
    url: `${DOCS}/Concepts.html`,
    focus: '概念总览，分为 Basic / Intermediate / Advanced 三档；本站核心概念的主要事实来源。',
    local: '/concepts/',
    localLabel: '核心概念',
    priority: '必读',
    stage: '核心'
  },
  {
    section: '入口',
    title: 'Releases',
    url: `${DOCS}/Releases.html`,
    focus: '各发行版发布时间、EOL 与平台支持；Jazzy 发布日期 2024-05-23，EOL 2029-05。',
    priority: '查阅',
    stage: '总览'
  },
  {
    section: '入口',
    title: 'The ROS 2 Project',
    url: `${DOCS}/The-ROS2-Project.html`,
    focus: '项目治理、贡献流程、特性状态、路线图与平台支持分级。',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: '入口',
    title: 'Related Projects / Package Docs',
    url: `${DOCS}/Related-Projects.html`,
    focus: '生态项目（Nav2、MoveIt、ros2_control、Gazebo 等）与各包 API 文档入口。',
    priority: '查阅',
    stage: '生态'
  },
  {
    section: '入口',
    title: 'Glossary',
    url: `${DOCS}/Glossary.html`,
    focus: '官方术语表（英文）；本站术语速查表提供中英对照与概念页互链。',
    local: '/topology/glossary',
    localLabel: '术语速查',
    priority: '查阅',
    stage: '总览'
  },

  // Concepts Basic
  {
    section: 'Concepts / Basic',
    title: 'About Nodes',
    url: `${DOCS}/Concepts/Basic/About-Nodes.html`,
    focus: '节点的定义、计算单元职责、sub-node（从属节点）与节点间通信概览。',
    local: '/concepts/basics/nodes',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Interfaces',
    url: `${DOCS}/Concepts/Basic/About-Interfaces.html`,
    focus: '.msg / .srv / .action 的字段、常量、数组、默认值与 rosidl 生成机制。',
    local: '/concepts/basics/interfaces',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Topics',
    url: `${DOCS}/Concepts/Basic/About-Topics.html`,
    focus: '发布/订阅、匿名、强类型数据流，以及 topic key 等细节。',
    local: '/concepts/basics/topics',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Services',
    url: `${DOCS}/Concepts/Basic/About-Services.html`,
    focus: '远程过程调用模型；客户端/服务端职责，同名只应有一个服务端。',
    local: '/concepts/basics/services',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Actions',
    url: `${DOCS}/Concepts/Basic/About-Actions.html`,
    focus: '长耗时调用：Goal / Result / Feedback，支持取消与抢占。',
    local: '/concepts/basics/actions',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Parameters',
    url: `${DOCS}/Concepts/Basic/About-Parameters.html`,
    focus: '节点级参数、声明、类型、dynamic_typing、三类回调与默认参数服务。',
    local: '/concepts/basics/parameters',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Launch',
    url: `${DOCS}/Concepts/Basic/About-Launch.html`,
    focus: 'Launch 系统的职责与 XML / YAML / Python 三种写法概览。',
    local: '/concepts/runtime/launch',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Discovery',
    url: `${DOCS}/Concepts/Basic/About-Discovery.html`,
    focus: '去中心化自动发现流程；节点上下线通告与 QoS 兼容前提。',
    local: '/concepts/runtime/discovery-domain',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Client Libraries',
    url: `${DOCS}/Concepts/Basic/About-Client-Libraries.html`,
    focus: 'rclcpp / rclpy 如何复用公共 rcl，以及客户端库暴露的核心能力。',
    local: '/concepts/engineering/client-libraries',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'About Command-Line Tools',
    url: `${DOCS}/Concepts/Basic/About-Command-Line-Tools.html`,
    focus: 'ros2 CLI 子命令、内省示例与后台 daemon 发现服务。',
    local: '/concepts/tools/cli',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Basic',
    title: 'Interfaces (topics, services, actions)',
    url: `${DOCS}/Concepts/Basic/Interfaces-Topics-Services-Actions.html`,
    focus: '三类接口的对比与选型表：模式、方向、结果、取消能力。',
    local: '/architecture/communication',
    priority: '必读',
    stage: '核心'
  },

  // Concepts Intermediate
  {
    section: 'Concepts / Intermediate',
    title: 'Quality of Service settings',
    url: `${DOCS}/Concepts/Intermediate/About-Quality-of-Service-Settings.html`,
    focus: 'QoS 策略、预定义 profile、Request vs Offered 兼容矩阵与 QoS 事件。',
    local: '/concepts/runtime/qos',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Executors',
    url: `${DOCS}/Concepts/Intermediate/About-Executors.html`,
    focus: '三种 Executor、回调组（互斥/可重入）、调度语义与实时性局限。',
    local: '/concepts/runtime/executors',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Composition',
    url: `${DOCS}/Concepts/Intermediate/About-Composition.html`,
    focus: 'Component、Component Container 类型、运行时加载与进程内通信。',
    local: '/concepts/runtime/composition',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'tf2',
    url: `${DOCS}/Concepts/Intermediate/About-Tf2.html`,
    focus: '坐标系树与时间缓冲、变换发布与查询、静态/动态变换。',
    local: '/concepts/tools/tf2',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Logging',
    url: `${DOCS}/Concepts/Intermediate/About-Logging.html`,
    focus: '日志级别、API、环境变量、节点级配置与日志子系统分层。',
    local: '/concepts/tools/logging',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Security',
    url: `${DOCS}/Concepts/Intermediate/About-Security.html`,
    focus: '安全 enclave、证书/权限六类文件、ROS_SECURITY_* 环境变量。',
    local: '/concepts/engineering/security',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'The ROS_DOMAIN_ID',
    url: `${DOCS}/Concepts/Intermediate/About-Domain-ID.html`,
    focus: 'Domain ID 到 UDP 端口的计算、平台约束与安全取值范围。',
    local: '/concepts/runtime/discovery-domain',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'RQt',
    url: `${DOCS}/Concepts/Intermediate/About-RQt.html`,
    focus: '插件式 GUI 框架与常用 rqt_* 调试包。',
    local: '/concepts/tools/debugging',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Topic Statistics',
    url: `${DOCS}/Concepts/Intermediate/About-Topic-Statistics.html`,
    focus: '订阅端消息年龄/周期统计，默认 topic 为 /statistics。',
    local: '/concepts/tools/debugging',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Different Middleware Vendors',
    url: `${DOCS}/Concepts/Intermediate/About-Different-Middleware-Vendors.html`,
    focus: 'Fast DDS / Cyclone DDS / Connext / GurumDDS 支持级别与切换方式。',
    local: '/concepts/engineering/rmw-dds',
    priority: '必读',
    stage: '进阶'
  },
  {
    section: 'Concepts / Intermediate',
    title: 'Cross Compilation',
    url: `${DOCS}/Concepts/Intermediate/About-Cross-Compilation.html`,
    focus: '交叉编译 ROS 2 的约束与工具链说明。',
    priority: '查阅',
    stage: '进阶'
  },

  // Concepts Advanced
  {
    section: 'Concepts / Advanced',
    title: 'Build System',
    url: `${DOCS}/Concepts/Advanced/About-Build-System.html`,
    focus: '构建工具、构建助手（ament）与元构建工具（colcon）三层职责。',
    local: '/concepts/engineering/build-system',
    priority: '必读',
    stage: '进阶'
  },
  {
    section: 'Concepts / Advanced',
    title: 'Internal ROS 2 Interfaces',
    url: `${DOCS}/Concepts/Advanced/About-Internal-Interfaces.html`,
    focus: 'rmw / rcl / rosidl / rcutils 分层，静态与动态 type support 生成链路。',
    local: '/architecture/software-stack',
    priority: '必读',
    stage: '进阶'
  },
  {
    section: 'Concepts / Advanced',
    title: 'Middleware Implementations',
    url: `${DOCS}/Concepts/Advanced/About-Middleware-Implementations.html`,
    focus: 'RMW 实现仓库组成、DDS IDL 与类型支持生成。',
    local: '/architecture/software-stack',
    priority: '选读',
    stage: '进阶'
  },

  // Tutorials - Beginner CLI
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Configuring ROS 2 environment',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Configuring-ROS2-Environment.html`,
    focus: 'source setup.bash、ROS_DISTRO/ROS_DOMAIN_ID、工作空间 overlay 基础操作。',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Understanding ROS 2 nodes',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Nodes/Understanding-ROS2-Nodes.html`,
    focus: '用 ros2 node list/info 观察节点与重映射。',
    local: '/concepts/basics/nodes',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Understanding ROS 2 topics',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html`,
    focus: 'ros2 topic list/echo/pub/hz/info 实战。',
    local: '/concepts/basics/topics',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Understanding ROS 2 services',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Services/Understanding-ROS2-Services.html`,
    focus: 'ros2 service list/type/call/find 实战。',
    local: '/concepts/basics/services',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Understanding ROS 2 parameters',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Parameters/Understanding-ROS2-Parameters.html`,
    focus: 'ros2 param list/get/set/dump/load 实战。',
    local: '/concepts/basics/parameters',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Understanding ROS 2 actions',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Actions/Understanding-ROS2-Actions.html`,
    focus: 'ros2 action list/info/send_goal 实战。',
    local: '/concepts/basics/actions',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Using rqt_console',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Using-Rqt-Console/Using-Rqt-Console.html`,
    focus: '日志查看、过滤与级别设置。',
    local: '/concepts/tools/logging',
    priority: '选读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Launching multiple nodes',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Launching-Multiple-Nodes/Launching-Multiple-Nodes.html`,
    focus: 'ros2 launch 初体验与命名空间示例。',
    local: '/concepts/runtime/launch',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Beginner CLI',
    title: 'Recording and playing back data',
    url: `${DOCS}/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html`,
    focus: 'ros2 bag record/play/info，Jazzy 默认 MCAP，支持 service 录制。',
    local: '/concepts/tools/rosbag',
    priority: '必读',
    stage: '入门'
  },

  // Tutorials - Beginner Client Libraries (C++)
  {
    section: 'Tutorials / Client Libraries',
    title: 'Colcon tutorial',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Colcon-Tutorial.html`,
    focus: 'colcon build/test/install 与 workspace 布局。',
    local: '/concepts/engineering/build-system',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Creating a workspace',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Creating-A-Workspace/Creating-A-Workspace.html`,
    focus: '创建工作空间、src、colcon build、source overlay。',
    local: '/concepts/engineering/packages-workspace',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Creating your first ROS 2 package',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Creating-Your-First-ROS2-Package.html`,
    focus: 'ament_cmake 包生成、package.xml 与 CMakeLists.txt 最小结构。',
    local: '/concepts/engineering/packages-workspace',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Writing a simple C++ publisher and subscriber',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Publisher-And-Subscriber.html`,
    focus: 'rclcpp 发布者/订阅者、CMakeLists.txt 依赖与构建运行。',
    local: '/concepts/basics/topics',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Writing a simple C++ service and client',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Writing-A-Simple-Cpp-Service-And-Client.html`,
    focus: 'rclcpp 服务端/客户端与自定义 srv 接口。',
    local: '/concepts/basics/services',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Custom ROS 2 interfaces',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Custom-ROS2-Interfaces.html`,
    focus: '在包中定义 .msg/.srv 并生成 C++ 代码。',
    local: '/concepts/basics/interfaces',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Using parameters in a class (C++)',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Using-Parameters-In-A-Class-CPP.html`,
    focus: 'rclcpp 节点声明、读取、响应参数与 launch 传参。',
    local: '/concepts/basics/parameters',
    priority: '必读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Getting started with ros2doctor',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Getting-Started-With-Ros2doctor.html`,
    focus: 'ros2 doctor 检查环境、网络、RMW 与配置问题。',
    local: '/concepts/tools/debugging',
    priority: '选读',
    stage: '入门'
  },
  {
    section: 'Tutorials / Client Libraries',
    title: 'Pluginlib',
    url: `${DOCS}/Tutorials/Beginner-Client-Libraries/Pluginlib.html`,
    focus: 'C++ 插件动态加载机制：抽象基类、PLUGINLIB_EXPORT_CLASS、插件声明 XML、ClassLoader。',
    local: '/concepts/engineering/pluginlib',
    localLabel: 'Pluginlib',
    priority: '选读',
    stage: '进阶'
  },

  // Tutorials - Intermediate
  {
    section: 'Tutorials / Intermediate',
    title: 'Creating an action',
    url: `${DOCS}/Tutorials/Intermediate/Creating-an-Action.html`,
    focus: '定义 .action、生成接口并实现 C++ action server/client。',
    local: '/concepts/basics/actions',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Writing a composable node',
    url: `${DOCS}/Tutorials/Intermediate/Writing-a-Composable-Node.html`,
    focus: 'rclcpp_components 注册组件、CMake 宏与容器加载。',
    local: '/concepts/runtime/composition',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Composition',
    url: `${DOCS}/Tutorials/Intermediate/Composition.html`,
    focus: 'component_container / _mt / _isolated 与运行时加载演示。',
    local: '/concepts/runtime/composition',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Launch',
    url: `${DOCS}/Tutorials/Intermediate/Launch/Launch-Main.html`,
    focus: '创建与复用 launch 文件、参数、事件处理、大型项目组织。',
    local: '/concepts/runtime/launch',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Using substitutions in launch files',
    url: `${DOCS}/Tutorials/Intermediate/Launch/Using-Substitutions.html`,
    focus: 'LaunchConfiguration、FindExecutable、条件判断与布尔 substitutions。',
    local: '/concepts/runtime/launch',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Using event handlers',
    url: `${DOCS}/Tutorials/Intermediate/Launch/Using-Event-Handlers.html`,
    focus: 'RegisterEventHandler 与 OnProcessStart / OnProcessExit / OnShutdown 等事件。',
    local: '/concepts/runtime/launch',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Managing large projects',
    url: `${DOCS}/Tutorials/Intermediate/Launch/Using-ROS2-Launch-For-Large-Projects.html`,
    focus: '顶层 launch 拆分复用、include、命名空间、参数 YAML 与 RViz 配置编排。',
    local: '/concepts/runtime/launch',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'tf2',
    url: `${DOCS}/Tutorials/Intermediate/Tf2/Tf2-Main.html`,
    focus: 'tf2 广播者/监听者、静态广播、时间旅行与排错。',
    local: '/concepts/tools/tf2',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Time travel with tf2 (C++)',
    url: `${DOCS}/Tutorials/Intermediate/Tf2/Time-Travel-With-Tf2-Cpp.html`,
    focus: 'lookupTransform 查询历史时刻变换与六参数高级 API。',
    local: '/concepts/tools/tf2',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Using stamped datatypes with tf2_ros::MessageFilter',
    url: `${DOCS}/Tutorials/Intermediate/Tf2/Using-Stamped-Datatypes-With-Tf2-Ros-MessageFilter.html`,
    focus: '用 MessageFilter 缓存带时间戳消息，等待目标 frame 变换就绪。',
    local: '/concepts/tools/tf2',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Quaternion fundamentals',
    url: `${DOCS}/Tutorials/Intermediate/Tf2/Quaternion-Fundamentals.html`,
    focus: 'tf2::Quaternion 与 geometry_msgs 四元数转换、RPY、乘法与求逆。',
    local: '/concepts/tools/tf2',
    priority: '查阅',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Debugging tf2 problems',
    url: `${DOCS}/Tutorials/Intermediate/Tf2/Debugging-Tf2-Problems.html`,
    focus: '使用 tf2_echo、tf2_monitor 与 view_frames 系统排查 TF 问题。',
    local: '/concepts/tools/tf2',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'URDF',
    url: `${DOCS}/Tutorials/Intermediate/URDF/URDF-Main.html`,
    focus: '机器人模型的 URDF / Xacro 描述与 robot_state_publisher。',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'RViz',
    url: `${DOCS}/Tutorials/Intermediate/RViz/RViz-Main.html`,
    focus: 'RViz 教程总览：用户指南、Marker 发布与显示类型、自定义显示/面板。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'RViz User Guide',
    url: `${DOCS}/Tutorials/Intermediate/RViz/RViz-User-Guide/RViz-User-Guide.html`,
    focus: 'RViz 界面、Displays、Display Status、Fixed/Target Frame、Views、Tools 与 Time 面板。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Marker: Sending Basic Shapes (C++)',
    url: `${DOCS}/Tutorials/Intermediate/RViz/Marker-Sending-Basic-Shapes/Marker-Sending-Basic-Shapes.html`,
    focus: '用 visualization_msgs/msg/Marker 发布方块、球、圆柱与箭头等基础形状。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Marker: Points and Lines (C++)',
    url: `${DOCS}/Tutorials/Intermediate/RViz/Marker-Points-and-Lines/Marker-Points-and-Lines.html`,
    focus: '使用 POINTS、LINE_STRIP、LINE_LIST 与 points 字段发布点与线。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '查阅',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Marker: Display types',
    url: `${DOCS}/Tutorials/Intermediate/RViz/Marker-Display-types/Marker-Display-types.html`,
    focus: 'Marker 各类型（ARROW 到 TRIANGLE_LIST）的字段、scale、color 与 points 语义。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '查阅',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Building a Custom RViz Display',
    url: `${DOCS}/Tutorials/Intermediate/RViz/RViz-Custom-Display/RViz-Custom-Display.html`,
    focus: '基于 rviz_common 为自定义消息编写 RViz Display 插件。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Building a Custom RViz Panel',
    url: `${DOCS}/Tutorials/Intermediate/RViz/RViz-Custom-Panel/RViz-Custom-Panel.html`,
    focus: '在 RViz 中创建 Qt Panel，订阅/发布话题并与用户交互。',
    local: '/concepts/tools/rviz',
    localLabel: 'RViz 可视化',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Testing',
    url: `${DOCS}/Tutorials/Intermediate/Testing/Testing-Main.html`,
    focus: 'launch_testing、gtest、pytest 与构建农场测试。',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Monitoring for parameter changes (C++)',
    url: `${DOCS}/Tutorials/Intermediate/Monitoring-For-Parameter-Changes-CPP.html`,
    focus: '参数校验与 post-set 回调实战。',
    local: '/concepts/basics/parameters',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Intermediate',
    title: 'Using sub-nodes',
    url: `${DOCS}/Tutorials/Intermediate/Using-Sub-Nodes.html`,
    focus: 'rclcpp::Node::create_sub_node() 在单节点内做模块化命名空间划分。',
    local: '/concepts/basics/nodes',
    priority: '选读',
    stage: '进阶'
  },

  // Tutorials - Demos
  {
    section: 'Tutorials / Demos',
    title: 'Quality of Service',
    url: `${DOCS}/Tutorials/Demos/Quality-of-Service.html`,
    focus: 'QoS 兼容性演示与“发布者/订阅者连不上”的排查。',
    local: '/concepts/runtime/qos',
    priority: '必读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Demos',
    title: 'Intra-process communication',
    url: `${DOCS}/Tutorials/Demos/Intra-Process-Communication.html`,
    focus: '进程内通信与零拷贝（unique_ptr）配置与效果。',
    local: '/concepts/runtime/composition',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Demos',
    title: 'Managed nodes (lifecycle)',
    url: `${DOCS}/Tutorials/Demos/Managed-Nodes.html`,
    focus: '生命周期节点状态机与受管节点演示。',
    local: '/concepts/runtime/lifecycle',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Demos',
    title: 'Logging and logger configuration',
    url: `${DOCS}/Tutorials/Demos/Logging-and-logger-configuration.html`,
    focus: '日志级别、logger 配置与演示程序。',
    local: '/concepts/tools/logging',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'Tutorials / Demos',
    title: 'Real-time programming',
    url: `${DOCS}/Tutorials/Demos/Real-Time-Programming.html`,
    focus: '实时线程、优先级与 Executor 实时性注意事项。',
    local: '/concepts/engineering/realtime',
    priority: '选读',
    stage: '进阶'
  },

  // Tutorials - Advanced & How-To
  {
    section: 'Tutorials / Advanced',
    title: 'Creating an RMW implementation',
    url: `${DOCS}/Tutorials/Advanced/Creating-An-RMW-Implementation.html`,
    focus: '自定义中间件实现需要提供的包与接口。',
    local: '/architecture/software-stack',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Advanced',
    title: 'Fast DDS configuration',
    url: `${DOCS}/Tutorials/Advanced/FastDDS-Configuration.html`,
    focus: 'Fast DDS XML profiles、同步/异步发布、partitions 与 ROS 2 集成。',
    local: '/concepts/engineering/rmw-dds',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Advanced',
    title: 'Recording a bag from a node (C++)',
    url: `${DOCS}/Tutorials/Advanced/Recording-A-Bag-From-Your-Own-Node-CPP.html`,
    focus: '在 C++ 节点中用 rosbag2_cpp::Writer 与 SerializedMessage 录制 bag。',
    local: '/concepts/tools/rosbag',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Advanced',
    title: 'Reading from a bag file (C++)',
    url: `${DOCS}/Tutorials/Advanced/Reading-From-A-Bag-File-CPP.html`,
    focus: '用 ReaderWriterFactory 读取 bag、反序列化并发布消息。',
    local: '/concepts/tools/rosbag',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'Tutorials / Advanced',
    title: 'ROS 2 tracing',
    url: `${DOCS}/Tutorials/Advanced/ROS2-Tracing-Trace-and-Analyze.html`,
    focus: '基于 LTTng 的执行跟踪与性能分析（Linux）。',
    local: '/architecture/security-realtime',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'How-To-Guides',
    title: 'Using XML, YAML, and Python for ROS 2 Launch Files',
    url: `${DOCS}/How-To-Guides/Launch-file-different-formats.html`,
    focus: '同一任务的 XML / YAML / Python 三种 launch 写法与运行方式。',
    local: '/concepts/runtime/launch',
    priority: '选读',
    stage: '核心'
  },
  {
    section: 'How-To-Guides',
    title: 'Configure Zero Copy Loaned Messages',
    url: `${DOCS}/How-To-Guides/Configure-ZeroCopy-loaned-messages.html`,
    focus: 'RMW 支持的 loaned messages、borrow_loaned_message 与禁用方式。',
    local: '/concepts/runtime/composition',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'How-To-Guides',
    title: 'DDS tuning',
    url: `${DOCS}/How-To-Guides/DDS-tuning.html`,
    focus: 'WiFi 大消息 IP 分片、序列化开销、rmem_max 与各 DDS 调优建议。',
    local: '/concepts/engineering/rmw-dds',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'How-To-Guides',
    title: 'Working with multiple RMW implementations',
    url: `${DOCS}/How-To-Guides/Working-with-multiple-RMW-implementations.html`,
    focus: '安装与切换 RMW_IMPLEMENTATION，处理多厂商共存。',
    local: '/concepts/engineering/rmw-dds',
    priority: '选读',
    stage: '进阶'
  },
  {
    section: 'How-To-Guides',
    title: 'Overriding QoS policies for recording and playback',
    url: `${DOCS}/How-To-Guides/Overriding-QoS-Policies-For-Recording-And-Playback.html`,
    focus: 'rosbag2 录制/回放的 QoS 覆盖配置。',
    local: '/concepts/tools/rosbag',
    priority: '查阅',
    stage: '进阶'
  },
  {
    section: 'Releases',
    title: 'Jazzy Jalisco release notes',
    url: `${DOCS}/Releases/Release-Jazzy-Jalisco.html`,
    focus: 'Jazzy 新特性、平台支持与行为变更（含 rosbag2、tf2、rclcpp 等变更）。',
    priority: '必读',
    stage: '总览'
  }
]
