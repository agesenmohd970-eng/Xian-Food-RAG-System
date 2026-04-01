@echo off
REM ============================================================================
REM  西安美食 RAG 系统 - 快速启动脚本
REM ============================================================================

setlocal enabledelayedexpansion

REM 检查是否在正确的目录
if not exist "app.py" (
    echo ❌ 错误: 未找到 app.py，请确保在 Task3\backend 目录中运行此脚本
    pause
    exit /b 1
)

echo.
echo ============================================================================
echo   🍜 西安美食 RAG 系统 - 快速启动脚本 (Backend)
echo ============================================================================
echo.

REM 检查 Python 环境
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 未找到 Python，请确保已安装 Python
    pause
    exit /b 1
)
echo ✅ Python 已安装

REM 检查必要文件
echo.
echo ⏳ 检查必要文件...

if not exist ".env" (
    echo ❌ 错误: 缺少 .env 配置文件，请确保在 backend 目录创建
    pause
    exit /b 1
)
echo ✅ 找到 .env 配置文件

if not exist "chroma_db_ocr" (
    echo ❌ 警告: 向量库 chroma_db_ocr 不存在
    echo 请先运行 Notebook 构建向量库
    pause
    exit /b 1
)
echo ✅ 找到向量库 chroma_db_ocr

REM 检查依赖
echo.
echo ⏳ 检查必要的 Python 包...

python -c "import fastapi" >nul 2>&1
if errorlevel 1 (
    echo ❌ 缺少 fastapi，正在安装...
    pip install -q fastapi uvicorn
)
echo ✅ FastAPI 已就绪

REM 准备启动
echo.
echo ============================================================================
echo   🚀 即将启动 FastAPI 服务器...
echo ============================================================================
echo.
echo ℹ️  信息:
echo   • 服务器地址: http://localhost:8000
echo   • API 文档: http://localhost:8000/docs
echo.
echo ⚙️  按 Ctrl+C 停止服务器
echo.
echo ============================================================================

REM 启动服务器
uvicorn app:app --reload --port 8000

pause
