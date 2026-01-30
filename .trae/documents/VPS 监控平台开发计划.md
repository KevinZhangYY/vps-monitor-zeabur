# VPS 状态监控平台开发计划

## 1. 技术栈选择 (Technology Stack)
*   **前端 (Frontend):**
    *   框架: React (Vite) + TypeScript
    *   UI 库: **MUI (Material-UI) v5+** (配置 Material Design 3 主题)
    *   图表库: Recharts 或 MUI X Charts (用于数据可视化)
    *   状态管理: Zustand 或 React Query
*   **后端 (Backend):**
    *   框架: **Node.js + Express** (轻量高效，适合处理高并发上报)
    *   实时通信: **Socket.io** (用于实时推送监控数据)
    *   数据库: **PostgreSQL** (Zeabur 支持良好，适合存储结构化数据)
    *   ORM: **Prisma** (类型安全，易于管理数据库结构)
*   **监控端 (Agent):**
    *   语言: Node.js (利用 `systeminformation` 库采集数据)
    *   部署: 提供 Shell 脚本一键安装 (自动配置 systemd 守护进程)
*   **部署 (Deployment):**
    *   平台: Zeabur
    *   架构: Monorepo (pnpm workspaces)

## 2. 项目结构 (Project Structure)
我们将采用 Monorepo 结构，便于代码共享和统一管理：
```text
/
├── apps/
│   ├── web/          # 前端 React 应用
│   └── api/          # 后端 Express 应用 + Socket.io
├── packages/
│   └── shared/       # 共享类型定义 (Types)
├── package.json
└── pnpm-workspace.yaml
```

## 3. 开发路线图 (Development Roadmap)

### 第一阶段：基础架构搭建 (Infrastructure)
1.  初始化 Monorepo 项目结构。
2.  配置 TypeScript 和 ESLint。
3.  搭建 PostgreSQL 数据库环境 (本地使用 Docker 或连接远程)。
4.  配置 Prisma 并设计数据库 Schema (User, Server, Metric, AlertRule)。

### 第二阶段：后端核心开发 (Backend Core)
1.  **用户系统:** 实现注册、登录 (JWT 认证)。
2.  **VPS 管理:** 添加 VPS (生成唯一 Token)、删除、列表查询。
3.  **数据接收接口:** 开发 `/api/report` 接口，接收 Agent 上报的监控数据 (鉴权、校验)。
4.  **实时服务:** 集成 Socket.io，将接收到的最新数据实时广播给前端。
5.  **告警逻辑:** 在数据接收时判断阈值，触发告警 (初步实现为数据库记录/前端通知)。

### 第三阶段：监控 Agent 开发 (Agent)
1.  编写 Node.js 采集脚本 (CPU, RAM, Disk, Network)。
2.  编写 `install.sh` 脚本：
    *   检测环境 (Node.js)。
    *   下载 Agent 代码。
    *   注册 systemd 服务实现开机自启。
3.  后端提供获取安装命令的接口 (如: `curl -sL domain.com/install.sh | bash -s <TOKEN>`)。

### 第四阶段：前端 UI 开发 (Frontend UI)
1.  **MD3 主题配置:** 设置深色模式、自定义调色板以符合 "Expressive" 风格。
2.  **页面开发:**
    *   **首页 (Landing):** 产品介绍。
    *   **认证页:** 登录/注册表单。
    *   **控制台 (Dashboard):** 卡片式展示所有 VPS 概览 (在线/离线状态、核心指标)。
    *   **详情页:** 可视化历史趋势图 (CPU/内存/流量)。
3.  **实时数据对接:** 连接 Socket.io，实现数据秒级刷新。

### 第五阶段：部署与优化 (Deployment)
1.  配置 Zeabur 部署文件。
2.  本地模拟生产环境构建。
3.  最终验证所有功能。

## 4. 确认事项
*   是否同意使用 **MUI** 作为 UI 框架？
*   是否同意使用 **PostgreSQL** 作为数据库？
*   确认开始执行第一阶段：项目初始化？
