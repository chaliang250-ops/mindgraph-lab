# 智图笔记 MindGraph Lab

> **面向理工科大学生的 AI 知识图谱与实验报告辅助助手**  
> *不替代思考，只消灭机械整理内耗；让每一份零散笔记与代码报错，自动生长为可复用的专业知识网络。*

[![Deploy to GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-2563eb?logo=github)](./.github/workflows/deploy.yml)
[![Vite + React + TypeScript](https://img.shields.io/badge/Stack-React%2019%20%2B%20Vite%206%20%2B%20Tailwind%20v4-0d9488)](./package.json)

---

## 核心功能亮点

1. **交互式专业课知识图谱 (`KnowledgeGraphView`)**
   - 预置《数据结构与算法》《操作系统》《计算机网络》3 门计算机科学与技术核心课程完整脉络。
   - 支持画布缩放/拖拽平移、节点位置微调、掌握状态标记（已掌握 / 薄弱点 / 待复习）、薄弱点一键聚焦与高清 SVG 导出。
   - **笔记一键生图**：支持粘贴课堂 Markdown 提纲或上传 `.md` / `.txt` 文件，自动抽取概念节点并建立前后置依赖连线。
2. **学术合规实验报告工作台 (`LabWorkbenchView`)**
   - 内置 **学术诚信双闸门拦截机制**：强制要求先提交「本人实操代码」与「终端运行截图或运行日志」，拒绝一键空题代写。
   - 静态分析代码结构与日志，自动梳理实验原理、拆解核心函数逻辑、提示常见踩坑自查点，并保留实验结论思考留白。
   - 支持在线修订，一键复制或导出规范 **Markdown (`.md`)** 与 **Word (`.doc`，含嵌入截图)**。
3. **错题代码库联动 (`DebugVaultView`)**
   - 记录报错日志、根因复盘与修复前后代码对比（Before / After Diff）。
   - 每条错题精准绑定至课程知识图谱节点，支持**一键从错题库跳转定位到图谱高亮节点**，形成个人学习数字资产闭环。
4. **双模式智能引擎 + 纯前端隐私安全**
   - **默认免 Key 开箱即用**：内置本地规则与代码静态分析引擎，访客打开网页即可完整体验全部功能。
   - **可选 BYOK 大模型接入**：支持 DeepSeek、硅基流动 (SiliconFlow)、OpenAI 兼容接口，API Key 仅保存于浏览器 `localStorage`，零服务端存储风险。

---

## 技术栈

- **前端框架**：React 19 + TypeScript 5.8 + Vite 6
- **UI 与样式**：Tailwind CSS v4 (`@tailwindcss/vite`) + Lucide React
- **数据存储**：纯前端 `localStorage` 持久化 + JSON 备份导入/导出

---

## 本地开发与运行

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

> 打包后可直接将 `release/智图笔记_本地一键启动包`（或压缩包）发给未安装 Node.js 的同学或老师，双击 `双击启动_智图笔记.bat` 或 `智图笔记_离线单文件版.html` 即可直接使用。

---

## 一键发布到 GitHub 与网页部署指南

### 方案 A：GitHub Pages 自动部署（已内置 Workflow，完全免费）

项目已内置 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) 并在 `vite.config.ts` 中配置了 `base: './'` 相对路径，推送后即可自动发布网页：

1. 在 GitHub 上新建一个公开仓库（例如 `mindgraph-lab`）。
2. 在项目根目录执行以下命令推送代码：
   ```bash
   git add .
   git commit -m "feat: 初始化智图笔记 MindGraph Lab Web 应用"
   git branch -M main
   git remote add origin https://github.com/<你的GitHub用户名>/mindgraph-lab.git
   git push -u origin main
   ```
3. 打开 GitHub 仓库的 **Settings → Pages → Build and deployment**，将 **Source** 选择为 **GitHub Actions**。
4. 等待约 1 分钟，`Deploy MindGraph Lab to GitHub Pages` 工作流运行完成后，即可通过 `https://<你的GitHub用户名>.github.io/mindgraph-lab/` 访问线上网页！

### 方案 B：Vercel 一键部署（国内访问更稳定）

项目已内置 [`vercel.json`](./vercel.json)：

1. 将代码推送到你的 GitHub 仓库。
2. 登录 [Vercel](https://vercel.com/) → **Add New Project** → 导入 `mindgraph-lab` 仓库。
3. 保持默认构建配置（`npm run build`，输出目录 `dist`），点击 **Deploy**，约 30 秒即可获得可分享的 HTTPS 在线网址。
