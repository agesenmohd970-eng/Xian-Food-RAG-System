# 前后端一键启动方案

## 📦 已完成的修改

### 1. 创建一键启动脚本
**文件**: `D:\anaconda\notebooks\Task2\Task3\start-services.bat`

**功能**:
- ✅ 自动清理占用的端口（8000, 8001, 5173）
- ✅ 启动后端服务（FastAPI + Uvicorn）在 8001 端口
- ✅ 启动前端服务（Vite + React）在 5173 端口
- ✅ 自动等待后端模型加载完成
- ✅ 在独立窗口运行，方便查看日志

### 2. 修改前端配置
**文件**: `D:\anaconda\notebooks\Task2\Task3\rag-chat\src\api\chat.js`

**改动**:
```javascript
// 从
const BASE_URL = 'http://localhost:8000';

// 改为
const BASE_URL = 'http://localhost:8001';
```

**原因**: 8000端口经常被Windows系统服务占用，改用8001更稳定

### 3. 创建使用文档
**文件**: `D:\anaconda\notebooks\Task2\Task3\启动指南.md`

包含：
- 快速启动步骤
- 服务地址说明
- 常见问题解决方案
- 手动启动的高级选项

## 🚀 使用方法

只需双击运行：
```
D:\anaconda\notebooks\Task2\Task3\start-services.bat
```

或在命令行中：
```bash
cd D:\anaconda\notebooks\Task2\Task3
.\start-services.bat
```

## 📝 技术细节

### 为什么改用8001端口？
原本使用8000端口，但发现Windows系统上经常出现端口占用问题：
- 错误信息: `error while attempting to bind on address ('127.0.0.1', 8000)`
- 原因: 8000端口可能被其他系统服务或之前未正确关闭的进程占用
- 解决方案: 改用8001端口，更加可靠

### 启动流程
1. **清理端口** (2秒)
   - 使用PowerShell清理8000/8001/5173端口上的所有进程
   
2. **启动后端** (立即)
   - 切换到 `D:\anaconda\notebooks\Task2\Task3` 目录
   - 运行 `python -m uvicorn backend.app:app --reload --port 8001`
   - 加载Embedding模型和向量库（约20秒）
   
3. **等待初始化** (20秒)
   - 脚本自动等待，确保后端完全就绪
   
4. **启动前端** (立即)
   - 切换到 `D:\anaconda\notebooks\Task2\Task3\rag-chat` 目录
   - 运行 `npm run dev -- --port 5173`
   - 前端会自动连接到后端的8001端口

## ✅ 测试确认

已验证：
- ✅ 后端模块可以正常导入
- ✅ Embedding模型可以正常加载
- ✅ 向量库路径正确
- ✅ 后端在8001端口可以成功启动
- ✅ 前端配置已更新指向8001端口
- ✅ 启动脚本自动清理端口功能正常

## 🎯 下次启动

每次关机后，只需双击 `start-services.bat` 即可，无需手动开两个终端！
