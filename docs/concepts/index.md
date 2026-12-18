---
aside: false
title: 核心概念
description: 23 个 ROS 2 核心概念，面向 C++ 开发者按基础通信、运行机制、工具与数据、工程与进阶四组组织。
---

# 核心概念总览

<p class="lead">这里把 ROS 2 的核心概念拆成 23 个可独立查阅的页面，每个页面遵循同一套结构：<strong>一句话理解 → 为什么需要 → 核心机制 → C++ / CLI 最小示例 → 常见误区 → 关系链接 → 官方原文</strong>。示例统一面向 C++17 与 <code>rclcpp</code>，不展开 Python 节点开发。</p>

<CommCompare />

## 如何选择通信模型

| 需求 | 推荐接口 | 原因 |
| --- | --- | --- |
| 连续、周期性或事件驱动的数据流（传感器、状态、里程计） | [话题 Topic](/concepts/basics/topics) | 匿名发布/订阅，多对多，异步单向 |
| 立即完成、需要明确返回结果的计算（查询配置、触发一次计算） | [服务 Service](/concepts/basics/services) | 同步请求/响应，模型简单 |
| 耗时较长、需要进度反馈、可能取消的任务（导航、机械臂运动） | [动作 Action](/concepts/basics/actions) | 支持目标、周期反馈、结果与取消 |
| 节点自身的运行时配置（阈值、频率、模式） | [参数 Parameter](/concepts/basics/parameters) | 节点级、可声明、可校验、可动态修改 |

## 概念索引

<ConceptIndex />
