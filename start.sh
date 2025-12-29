#!/bin/bash

# 活动海报生成器启动脚本

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 启动活动海报生成器..."

# 先停掉已有的服务
echo "🔄 检查并停止已有服务..."
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
sleep 1

# 检查 .env 文件
if [ ! -f "$SCRIPT_DIR/server/.env" ]; then
    echo "⚠️  未找到 server/.env 文件，正在创建..."
    cp "$SCRIPT_DIR/server/.env.example" "$SCRIPT_DIR/server/.env"
    echo "📝 请编辑 server/.env 文件，填入你的 GEMINI_API_KEY"
    echo "   然后重新运行此脚本"
    exit 1
fi

# 检查是否已安装依赖
if [ ! -d "$SCRIPT_DIR/server/node_modules" ]; then
    echo "📦 安装后端依赖..."
    (cd "$SCRIPT_DIR/server" && npm install)
fi

if [ ! -d "$SCRIPT_DIR/client/node_modules" ]; then
    echo "📦 安装前端依赖..."
    (cd "$SCRIPT_DIR/client" && npm install)
fi

# 启动后端（后台运行）
echo "🔧 启动后端服务 (端口 3001)..."
(cd "$SCRIPT_DIR/server" && npm run dev) &
SERVER_PID=$!

# 等待后端启动
sleep 3

# 启动前端
echo "🎨 启动前端服务 (端口 5173)..."
(cd "$SCRIPT_DIR/client" && npm run dev) &
CLIENT_PID=$!

# 等待前端启动
sleep 3

echo ""
echo "✅ 启动完成！"
echo ""
echo "📍 访问地址: http://localhost:5173"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 捕获退出信号，清理进程
cleanup() {
    echo ""
    echo "🛑 正在停止服务..."
    kill $SERVER_PID 2>/dev/null
    kill $CLIENT_PID 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM

# 保持脚本运行
wait
