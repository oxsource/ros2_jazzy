import { defineConfig } from 'vitepress'

const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/')

export default defineConfig({
  lang: 'zh-CN',
  title: 'ROS 2 Jazzy 学习手册',
  description:
    '面向 C++ 开发者的 ROS 2 Jazzy 中文学习手册：架构设计、核心概念与知识拓扑索引。',
  base,
  cleanUrls: true,
  appearance: true,
  lastUpdated: false,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#0b84f3' }],
    ['meta', { name: 'author', content: 'ROS 2 Jazzy 学习手册' }],
    [
      'meta',
      {
        name: 'keywords',
        content: 'ROS 2, Jazzy, C++, rclcpp, DDS, QoS, Executor, 架构, 核心概念, 知识拓扑'
      }
    ]
  ],

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'ROS 2 Jazzy 学习手册',

    nav: [
      { text: '首页', link: '/' },
      { text: '架构设计', link: '/architecture/', activeMatch: '^/architecture/' },
      { text: '核心概念', link: '/concepts/', activeMatch: '^/concepts/' },
      { text: '知识拓扑', link: '/topology/', activeMatch: '^/topology/' }
    ],

    sidebar: {
      '/architecture/': [
        {
          text: '一、架构设计',
          items: [
            { text: '架构总览', link: '/architecture/' },
            { text: '分层软件栈', link: '/architecture/software-stack' },
            { text: '通信架构', link: '/architecture/communication' },
            { text: '执行模型', link: '/architecture/execution' },
            { text: '工程与构建架构', link: '/architecture/engineering' },
            { text: '安全、可观测性与实时性', link: '/architecture/security-realtime' }
          ]
        }
      ],

      '/concepts/': [
        {
          text: '核心概念',
          items: [{ text: '概念总览', link: '/concepts/' }]
        },
        {
          text: '基础通信',
          collapsed: false,
          items: [
            { text: '节点 Node', link: '/concepts/basics/nodes' },
            { text: '接口与消息 Interfaces', link: '/concepts/basics/interfaces' },
            { text: '话题 Topic', link: '/concepts/basics/topics' },
            { text: '服务 Service', link: '/concepts/basics/services' },
            { text: '动作 Action', link: '/concepts/basics/actions' },
            { text: '参数 Parameter', link: '/concepts/basics/parameters' }
          ]
        },
        {
          text: '运行机制',
          collapsed: false,
          items: [
            { text: '发现与 Domain ID', link: '/concepts/runtime/discovery-domain' },
            { text: 'QoS', link: '/concepts/runtime/qos' },
            { text: '执行器与回调组', link: '/concepts/runtime/executors' },
            { text: '生命周期节点', link: '/concepts/runtime/lifecycle' },
            { text: 'Launch 启动系统', link: '/concepts/runtime/launch' },
            { text: '组合与组件', link: '/concepts/runtime/composition' }
          ]
        },
        {
          text: '工具与数据',
          collapsed: false,
          items: [
            { text: 'ros2 CLI 工具链', link: '/concepts/tools/cli' },
            { text: 'rosbag2', link: '/concepts/tools/rosbag' },
            { text: 'tf2 坐标变换', link: '/concepts/tools/tf2' },
            { text: '日志系统', link: '/concepts/tools/logging' },
            { text: '调试与可视化', link: '/concepts/tools/debugging' },
            { text: 'RViz 可视化', link: '/concepts/tools/rviz' }
          ]
        },
        {
          text: '工程与进阶',
          collapsed: false,
          items: [
            { text: '功能包与工作空间', link: '/concepts/engineering/packages-workspace' },
            { text: '构建系统', link: '/concepts/engineering/build-system' },
            { text: '插件 Pluginlib', link: '/concepts/engineering/pluginlib' },
            { text: '客户端库分层', link: '/concepts/engineering/client-libraries' },
            { text: 'RMW 与 DDS', link: '/concepts/engineering/rmw-dds' },
            { text: 'SROS2 安全', link: '/concepts/engineering/security' },
            { text: '实时性与确定性', link: '/concepts/engineering/realtime' }
          ]
        }
      ],

      '/topology/': [
        {
          text: '三、知识目录拓扑索引',
          items: [
            { text: '知识拓扑图', link: '/topology/' },
            { text: '学习路线', link: '/topology/roadmap' },
            { text: '官方文档全景索引', link: '/topology/official-index' },
            { text: '术语速查表', link: '/topology/glossary' },
            { text: 'C++ 开发速查卡', link: '/topology/cheatsheet' }
          ]
        }
      ]
    },

    outline: {
      level: [2, 3],
      label: '本页大纲'
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇'
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档'
          },
          modal: {
            noResultsText: '没有找到相关结果',
            resetButtonTitle: '清除查询条件',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },

    darkModeSwitchLabel: '外观',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '语言',
    externalLinkIcon: true,

    footer: {
      message: '基于 ROS 2 Jazzy 官方文档整理 · 原创中文学习手册（非官方翻译）',
      copyright: 'ROS 2 Documentation © Open Robotics / ROS 2 Project Contributors'
    }
  }
})
