---
title: SROS2 安全
description: SROS2 基于 DDS-Security 为 ROS 2 通信提供认证、加密、完整性与访问控制；理解 enclave、六类安全文件、密钥库与环境变量。
---

# SROS2 安全

> **一句话理解**：SROS2 是 ROS 2 的安全工具与配置体系：启用后，节点在 DDS 层通过证书互相认证、加密通信、校验完整性，并按权限策略限制能访问的话题与服务；安全能力默认关闭。

## 为什么需要它

默认情况下，同一 Domain 内任何节点都可以自由发布/订阅消息、调用服务。这在实验环境很方便，但在以下场景会带来风险：

- 机器人接入共享或公开网络，可能被恶意节点注入控制指令；
- 多团队/多租户共享同一网络，需要隔离数据；
- 需要对关键话题（如急停、控制命令）做访问控制；
- 合规或安全审计要求通信加密与身份认证。

SROS2 复用底层 DDS 的 **DDS-Security** 插件实现安全能力，不需要在业务 C++ 代码里写加密逻辑，主要工作是**生成与部署证书、权限策略并配置环境**。

## 核心机制

### 四个安全目标

| 能力 | 说明 |
| --- | --- |
| 认证（Authentication） | 验证参与者身份证书是否由可信 CA 签发 |
| 加密（Encryption） | 对传输中的数据加密，防止窃听 |
| 完整性（Integrity） | 检测数据在传输过程中是否被篡改 |
| 访问控制（Authorization） | 按 governance 与 permissions 策略决定节点可以发布/订阅/调用什么 |

### 安全 enclave

**enclave** 是一组安全策略与身份文件的封装单元。它可以是：

- 单个节点；
- 一组相关的节点；
- 整个 ROS 图或某类进程/设备（按部署需求划分）。

同属一个 enclave 的参与者共享同一套权限策略。默认情况下，没有指定 enclave 路径的节点使用根级 enclave。合理设计 enclave 粒度可以避免给所有节点过大权限，同时减少证书管理成本。

### 六类安全文件

每个 enclave 目录下通常包含六个文件（DDS Security 规范定义）：

| 类别 | 文件 | 说明 |
| --- | --- | --- |
| 身份 | `identity_ca.cert.pem` | 身份证书颁发机构（CA），作为信任锚，用于验证其它参与者 |
| 身份 | `cert.pem` | 该 enclave 自己的身份证书，由身份 CA 签发 |
| 身份 | `key.pem` | 身份证书私钥，绝不对外共享，用于解密与签名 |
| 权限 | `permissions_ca.cert.pem` | 权限证书颁发机构，用于验证策略文件签名 |
| 权限 | `governance.p7s` | 域范围的治理策略（XML，经权限 CA 签名），规定哪些领域需要认证/加密等 |
| 权限 | `permissions.p7s` | 该 enclave 的具体权限（XML，经权限 CA 签名），规定允许的发布/订阅/服务访问 |

实际部署中，身份 CA 与权限 CA 可以由同一个 CA 证书承担，但流程上两者分离。私钥（`key.pem` 与 CA 私钥）必须妥善保护。

### 密钥库目录结构

`ros2 security` 工具通过 **keystore** 管理这些文件，整体结构大致为：

```text
demo_keystore/
├── private/                 # CA 私钥等敏感材料
├── public/                  # CA 证书等公开材料
└── enclaves/
    └── talker_listener/
        ├── talker/
        │   ├── cert.pem
        │   ├── key.pem
        │   ├── identity_ca.cert.pem
        │   ├── permissions_ca.cert.pem
        │   ├── governance.p7s
        │   └── permissions.p7s
        └── listener/
            └── ...
```

### 核心环境变量与运行

| 变量 / 参数 | 作用 |
| --- | --- |
| `ROS_SECURITY_ENABLE` | 安全总开关；默认关闭，需设为 `true`（区分大小写）才启用 |
| `ROS_SECURITY_STRATEGY` | 安全策略执行严格程度：`Enforce` 表示配置不合规时拒绝启动；默认策略更宽松（配置有问题时可能仍启动但无安全保护） |
| `ROS_SECURITY_KEYSTORE` | keystore 根目录路径，用于定位 `enclaves/...` 下的 enclave 文件 |
| `--ros-args --enclave <path>` | 为节点指定使用哪个 enclave（相对于 keystore 的 `enclaves/` 目录） |
| `ROS_SECURITY_ENCLAVE_OVERRIDE` | 让 `ros2` CLI 工具也能在启用安全的网络中使用指定 enclave |
| `ROS_SECURITY_LOOKUP_STRATEGY` 等 | 其它高级定位策略，见 DDS-Security 集成设计文档 |

## 最小工作流

```bash
# 1. 创建 keystore（生成根 CA、governance 等）
ros2 security create_keystore demo_keystore

# 2. 为两个节点创建 enclave（自动生成证书与默认 permissions）
ros2 security create_enclave demo_keystore /talker_listener/talker
ros2 security create_enclave demo_keystore /talker_listener/listener

# 3. 配置环境变量（每个终端）
export ROS_SECURITY_KEYSTORE=$PWD/demo_keystore
export ROS_SECURITY_ENABLE=true
export ROS_SECURITY_STRATEGY=Enforce

# 4. 为节点指定 enclave 运行
ros2 run demo_nodes_cpp talker --ros-args --enclave /talker_listener/talker
# 另一个终端同样 source 并运行 listener：
ros2 run demo_nodes_cpp listener --ros-args --enclave /talker_listener/listener
```

C++ 节点代码本身**不需要修改**；安全在中间件与配置层生效。业务节点依然使用普通的 `rclcpp::Node`，只是需要确保其运行环境能定位到 enclave 文件且证书有效。

### 自定义访问权限

默认 `create_enclave` 生成的权限通常较宽松（允许节点使用整个图）。生产环境应通过权限策略最小化访问范围：

- 编辑一个策略 YAML/XML（定义允许发布/订阅的话题、服务、动作）；
- 使用 `ros2 security create_permission <keystore> <enclave> <policy>` 将策略转换为签名的 `permissions.p7s`；
- 可配合 `generate_policy` 等工具从运行中的图生成初始策略，再人工收紧；
- 把 `ROS_SECURITY_STRATEGY=Enforce` 打开，违规的节点将无法启动或访问未授权资源。

完整策略格式与示例见官方教程 [Access Controls](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/Access-Controls.html) 与 [Deployment Guidelines](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/Deployment-Guidelines.html)。

## 常见误区

::: warning SROS2 使用中的高频坑
- **只放文件不设开关**：`ROS_SECURITY_ENABLE` 默认关闭；不设为 `true` 就不会启用安全。
- **不用 Enforce**：默认宽松策略下，证书/权限损坏可能只打印警告并以非安全方式继续运行，给人与“已加密”的错觉；生产环境应显式设置 `ROS_SECURITY_STRATEGY=Enforce`。
- **忘记为节点指定 enclave**：不指定时节点会使用默认根级 enclave（可能不存在或不含合适证书），导致启动失败或无权限。
- **CLI 工具在安全网络中失败**：`ros2 topic list` 等工具也需要合法 enclave；按官方说明使用 `ROS_SECURITY_ENCLAVE_OVERRIDE` 提供覆盖 enclave，并避免依赖可能没有 enclave 的 daemon（可先 `ros2 daemon stop`，并给发现留足时间）。
- **权限策略过宽或过窄**：默认全允许不符合最小权限原则；手写策略写错话题名/通配符又会导致节点无法通信，先在测试环境用 Enforce 验证。
- **泄露私钥**：`key.pem` 与 CA 私钥不能提交到 Git 或随镜像公开分发；keystore 目录权限应严格限制。
- **以为加密没有开销**：加密/认证会带来 CPU 与延迟开销；实时链路需评估性能影响，必要时只保护关键通信或使用硬件加速。
- **证书/时间问题**：证书有有效期，系统时间严重错误或证书过期会导致认证失败；部署时纳入证书轮换与时间同步。
:::

## 与周边概念的关系

- **前置**：[RMW 与 DDS](/concepts/engineering/rmw-dds) · [发现与 Domain ID](/concepts/runtime/discovery-domain)
- **相关**：[架构：安全、可观测性与实时性](/architecture/security-realtime) · [ros2 CLI 工具链](/concepts/tools/cli)（`ros2 security`）
- **部署**：[Launch 启动系统](/concepts/runtime/launch)（启动时注入安全环境与 enclave）

## 官方文档

- [About Security](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Security.html)
- [Introducing ROS 2 Security](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/Introducing-ros2-security.html)
- [The Keystore](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/The-Keystore.html)
- [Access Controls](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/Access-Controls.html)
- [Security Deployment Guidelines](https://docs.ros.org/en/jazzy/Tutorials/Advanced/Security/Deployment-Guidelines.html)
