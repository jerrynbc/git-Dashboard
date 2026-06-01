# Chaitin CLI Dashboard

一个专为 chaitin-cli 项目设计的项目数据看板，支持后台自动收集 GitHub 数据并存储到 SQLite 数据库。

## 功能特性

- **实时数据监控**：Star、Fork、下载量等核心指标
- **Issue 分析**：解决率、平均解决时间、标签分布
- **PR 分析**：合并时间、拒绝率、审查效率
- **提交热力图**：可视化提交活动
- **项目健康度评分**：综合评估项目状态
- **自动数据收集**：每小时自动从 GitHub 获取最新数据
- **历史数据持久化**：SQLite 数据库长期存储
- **暗色/亮色主题**：支持主题切换

## 快速开始

### 1. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置你的 GitHub Token（可选但推荐）：

```env
GITHUB_TOKEN=your_github_personal_access_token_here
```

获取 GitHub Token：https://github.com/settings/tokens

### 2. 使用 Docker Compose 启动

```bash
docker-compose up -d
```

### 3. 访问看板

- 前端：http://localhost
- 后端 API：http://localhost:3001/api

## 部署说明

### 数据收集

- **自动收集**：默认每小时执行一次（cron: `0 * * * *`）
- **手动触发**：访问 http://localhost:3001/api/collect 或在看板中点击"快照"按钮
- **数据持久化**：所有数据存储在 `./data/dashboard.db`

### 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `GITHUB_TOKEN` | - | GitHub 个人访问令牌（可选，推荐配置以提高 API 限制） |
| `PORT` | 3001 | 后端服务端口 |
| `ENABLE_CRON` | true | 是否启用定时任务 |
| `COLLECT_CRON` | `0 * * * *` | Cron 表达式，默认每小时执行 |
| `DB_PATH` | `/app/data/dashboard.db` | 数据库文件路径 |
| `TIMEZONE` | Asia/Shanghai | 时区设置 |
| `GITHUB_OWNER` | chaitin | GitHub 仓库所有者 |
| `GITHUB_REPO` | chaitin-cli | GitHub 仓库名称 |

### 自定义数据收集目标

修改 `docker-compose.yml` 中的环境变量：

```yaml
environment:
  - GITHUB_OWNER=your-username
  - GITHUB_REPO=your-repo
```

### 数据备份

数据库文件位于 `./data/dashboard.db`，可以定期备份：

```bash
# 备份
cp data/dashboard.db data/backup_$(date +%Y%m%d).db

# 恢复
cp data/backup_20240101.db data/dashboard.db
```

## API 接口

- `GET /api/health` - 健康检查
- `GET /api/stats/overview` - 概览统计
- `GET /api/snapshots` - 历史快照
- `GET /api/snapshots/latest` - 最新快照
- `GET /api/issues` - Issue 列表
- `GET /api/issues/stats` - Issue 统计
- `GET /api/pull-requests` - PR 列表
- `GET /api/pull-requests/stats` - PR 统计
- `GET /api/commits` - 提交记录
- `GET /api/commits/heatmap` - 提交热力图
- `GET /api/releases` - 版本发布
- `GET /api/contributors` - 贡献者列表
- `POST /api/collect` - 手动触发数据收集

## 技术栈

- **前端**：React + TypeScript + Vite + Tailwind CSS + Recharts
- **后端**：Node.js + Express + better-sqlite3 + node-cron
- **部署**：Docker + Docker Compose + Nginx

## 项目结构

```
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── database.js     # 数据库模型
│   │   ├── index.js        # Express API
│   │   ├── cron/
│   │   │   └── scheduler.js # 定时任务
│   │   └── services/
│   │       └── githubCollector.js # GitHub 数据收集
│   └── package.json
├── src/                    # 前端应用
│   ├── hooks/              # React Hooks
│   ├── components/         # UI 组件
│   ├── pages/              # 页面
│   ├── services/           # API 服务
│   └── utils/              # 工具函数
├── data/                   # 数据存储（运行时创建）
├── docker-compose.yml      # Docker Compose 配置
├── Dockerfile.backend       # 后端 Docker 镜像
├── Dockerfile.frontend     # 前端 Docker 镜像
└── nginx.conf             # Nginx 配置
```

## 监控和维护

### 查看日志

```bash
docker-compose logs -f backend
```

### 重启服务

```bash
docker-compose restart
```

### 停止服务

```bash
docker-compose down
```

### 重新构建

```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## 许可证

MIT
