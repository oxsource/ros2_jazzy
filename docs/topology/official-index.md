---
aside: false
title: 官方文档全景索引
description: 把 ROS 2 Jazzy 官方文档入口页的目录结构映射为中文学习索引，标注核心看点、对应本站页面与阅读优先级。
---

# 官方文档全景索引

<p class="lead">这一页回答两个问题：<strong>官网那么多栏目，哪些该先读？</strong> 以及 <strong>每个官方页面在讲什么、对应本站哪一篇？</strong> 所有链接均指向 Jazzy 官方文档，可按优先级、学习阶段和关键词筛选。</p>

<OfficialIndex />

## 官方入口页的目录结构

官方文档首页（[docs.ros.org/en/jazzy/index.html](https://docs.ros.org/en/jazzy/index.html)）主要分为以下栏目，我们的阅读建议是：

1. **Installation**：先按 Ubuntu 24.04 安装二进制版本并跑通 talker/listener。
2. **Tutorials → Beginner: CLI tools**：先学会用 `ros2` 命令观察系统，比急着写代码更重要。
3. **Tutorials → Beginner: Client libraries（只跟 C++ 部分）**：工作空间、包、C++ 发布订阅、C++ 服务客户端、自定义接口、C++ 参数。
4. **Concepts → Basic / Intermediate**：配合本站核心概念页精读；Advanced 在需要理解内部接口或自定义中间件时再读。
5. **Tutorials → Intermediate**：Composition、Launch、tf2、URDF、Testing、RViz，按项目需要选读。
6. **How-To-Guides**：当问题具体化后（QoS、录制回放、多 RMW、迁移等）作为“字典”查阅。
