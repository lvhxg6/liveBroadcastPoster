import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import posterRoutes from './routes/posterRoutes';
import downloadRoutes from './routes/downloadRoutes';
import structureRoutes from './routes/structureRoutes';
import textRoutes from './routes/textRoutes';
import channelRoutes from './routes/channelRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, '../public')));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// V1 API路由 (保留兼容)
app.use('/api/poster', posterRoutes);
app.use('/api/poster', downloadRoutes);

// V2 三步 API 路由
app.use('/api/structure', structureRoutes);
app.use('/api', structureRoutes); // 模板管理路由
app.use('/api/text', textRoutes);
app.use('/api', textRoutes); // text-rendered 路由
app.use('/api/channel', channelRoutes);
app.use('/api', channelRoutes); // poster download 路由

// 错误处理
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
