# CL-智图笔记 MindGraph Lab

> **面向理工科大学生的 AI 知识图谱与实验报告辅助助手**  
> *不替代思考，只消灭机械整理内耗；让每一份零散笔记与代码报错，自动生长为可复用的专业知识网络。*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2563eb?logo=github)](https://chaliang250-ops.github.io/mindgraph-lab/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Vite + React + TypeScript](https://img.shields.io/badge/Stack-React%2019%20%2B%20Vite%206%20%2B%20Tailwind%20v4-0d9488)](./package.json)

- **在线公网体验地址**：**https://chaliang250-ops.github.io/mindgraph-lab/**
- **GitHub 开源仓库**：**https://github.com/chaliang250-ops/mindgraph-lab**

---

## 核心功能模块

1. **交互式课程知识图谱 (`KnowledgeGraphView`)**
   - 预置《数据结构与算法》《操作系统》《计算机网络》3 门核心专业课脉络，支持画布滚轮缩放、拖拽平移与节点坐标微调。
   - 支持节点掌握状态标记（已掌握 / 薄弱点 / 待复习）、薄弱点高亮筛选、高清 SVG 导出，以及**「从 Markdown 笔记一键生图」**。
   - 节点详情抽屉同步展示**艾宾浩斯记忆保留率**，支持一键「打卡复习」推进记忆周期。

2. **学术合规实验报告工作台 (`LabWorkbenchView`)**
   - 内置**学术诚信双闸门拦截机制**：强制要求先提交「本人实操代码」与「终端运行截图或运行日志」，拒绝一键空题代写。
   - 自动梳理实验原理、拆解核心代码函数逻辑、提示报错排错复盘，并保留结论思考留白；支持在线修订及一键导出标准 **Markdown (`.md`)** 与 **Word (`.doc`，含嵌入截图)**。

3. **错题代码库与标签联动 (`DebugVaultView`)**
   - 展示报错日志、根因分析与红绿修复前后代码对比（Before / After Diff）。
   - 支持顶部**标签云频次筛选**、卡片内彩色标签展示与行内增删标签，新增/沉淀弹窗提供 8 个计科高频推荐标签一键点选。
   - 每条错题均绑定到具体课程知识节点，支持点击**「在图谱中定位」**直接跨页跳转高亮。

4. **全站图表总览与艾宾浩斯遗忘曲线 (`ProjectOverviewView`)**
   - 展示全站知识掌握分布环形图、各课程掌握度堆叠进度条、高频错题标签条形图与待攻克薄弱节点快捷直达。
   - 内置交互式**艾宾浩斯遗忘曲线 SVG 图表**（自然遗忘虚线 vs 间隔复习巩固实线 + 70% 预警线 + 知识点散点）与**今日优先复习队列**，打卡复习后保留率实时回升至 100%。

5. **自定义外观与全局 UI 缩放 (`AppearanceModal`)**
   - 内置 5 套主题背景（极简科技灰、极光蓝青、护眼薄荷、暖纸书卷、深海暗夜），支持上传本地图片（Canvas 自动压缩）或网络图床 URL，可调节遮罩透明度与背景模糊度。
   - 支持 **`80% ~ 130%`** 全局无损 UI 缩放，支持在页面任意位置按住 **`Ctrl + 鼠标滚轮`** 快捷调节。

6. **双模式智能引擎与数据安全 (`aiEngine.ts` / `storage.ts`)**
   - **默认免 Key 开箱即用**：内置本地静态分析与规则抽取引擎，访客打开链接即可完整使用。
   - **可选 BYOK 大模型接入**：支持 DeepSeek / 硅基流动 / OpenAI 兼容接口，API Key 仅保存在本地浏览器 `localStorage`。
   - **JSON 备份迁移**：所有学习图谱、错题与外观设置支持一键导出/导入 `.json` 备份文件。

---

## 本地开发与便携打包

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 类型检查与生产环境打包
npm run build

# 4. 本地预览生产构建产物
npm run preview

# 5. 一键打包为 Windows 零依赖便携启动包 (产出至 release/ 目录)
npm run pack
```

> 使用 `npm run pack` 后，可将 `release/智图笔记_本地一键启动包`（或 `.zip` 压缩包）直接分发给未安装 Node.js 的同学或老师，双击 `双击启动_智图笔记.bat` 或 `智图笔记_离线单文件版.html` 即可运行。

---

## 文档与演示材料

- [项目设计说明文档（Word 版）](./docs/智图笔记_项目设计说明文档.docx) — 围绕真实生活痛点剖析各模块设计原因、用途、技术实现与 AI 工具使用声明。
- [项目设计说明 PPT（12 页宽屏版）](./docs/CL-智图笔记_项目设计说明PPT.pptx) — 提炼设计文档核心脉络，覆盖五大痛点、纯前端架构、六大模块、AI 协作声明与演进规划。
- [展示视频演讲稿（Markdown 版）](./docs/智图笔记_展示视频演讲稿.md) / [提词排版 Word 版](./docs/智图笔记_展示视频演讲稿.docx) — 约 2 分 40 秒（3 分钟以内）全流程录屏演示脚本。

---

## AI 辅助开发透明声明

本项目由开发者主导真实痛点提炼、产品边界决策、功能验收与开源部署，并在工程实现阶段借助 **Google Antigravity（内置 Gemini 大模型）** 辅助完成组件代码编写、Tailwind CSS 样式调优、Windows 便携启动脚本编写、端到端浏览器自动化回归测试及说明文档排版。应用运行时内置的本地解析引擎不依赖任何外部收费大模型，用户亦可按需自行配置外部 OpenAI 兼容接口。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源协议发布，欢迎 Fork、Star 与二次定制。
