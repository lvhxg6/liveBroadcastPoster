# 活动海报生成器

快速生成多渠道活动宣传海报的Web应用。

## 功能特点

- 支持4个渠道：南大渠道、滴滴渠道、梦工坊渠道、其他渠道
- 内置4个组织logo，根据渠道自动组合
- 通过 Nano Banana (Gemini) API 生成专业海报
- 一次填写信息，批量生成多渠道海报
- 支持海报预览和下载

## 快速开始

### 1. 配置API密钥

```bash
cd server
cp .env.example .env
# 编辑 .env 文件，填入你的 GEMINI_API_KEY
```

### 2. 启动后端

```bash
cd server
npm install
npm run dev
```

### 3. 启动前端

```bash
cd client
npm install
npm run dev
```

### 4. 访问应用

打开浏览器访问 http://localhost:5173

## 项目结构

```
├── server/                 # 后端服务
│   ├── src/
│   │   ├── config/        # 渠道配置
│   │   ├── services/      # 业务服务
│   │   ├── routes/        # API路由
│   │   ├── middleware/    # 中间件
│   │   └── utils/         # 工具函数
│   └── public/logos/      # 内置logo文件
├── client/                 # 前端应用
│   └── src/
│       ├── components/    # React组件
│       ├── api/           # API调用
│       ├── types/         # 类型定义
│       └── utils/         # 工具函数
└── pic/                    # 原始logo资源
```

## 渠道配置

| 渠道 | Logo组合 | 二维码 |
|------|---------|--------|
| 南大渠道 | 全国AI校友联盟 + 南大AI俱乐部 | 群1 |
| 滴滴渠道 | 南大AI俱乐部 + 全国AI校友联盟 + 滴滴校友会 | 群2 |
| 梦工坊渠道 | 南大AI俱乐部 + 全国AI校友联盟 + 梦工坊青年 | 群3 |
| 其他渠道 | 全国AI校友联盟 + 南大AI俱乐部 | 群3 |
