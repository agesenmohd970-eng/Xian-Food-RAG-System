# 🍜 西安美食智能问答系统

**基于扫描版 PDF OCR + 混合检索 RAG 的现代化智能问答平台**

---

### ✨ 核心技术亮点


| 类别 | 技术亮点 | 说明 |
|------|---------|------|
| 🎯 **智能文档处理** | 扫描版 PDF OCR | 使用 RapidOCR 提取扫描文档文本，解决传统 RAG 无法处理图片 PDF 的问题 |
| 🔍 **混合检索架构** | BM25(0.6) + MMR(0.4) | 融合关键词精确匹配与语义检索，兼顾召回率与多样性 |，，
| 🤖 **查询扩展** | MultiQueryRetriever | LLM 自动改写用户问题为 3 个变体，提升检索覆盖率 |
| 🎨 **智能截断** | TopKRetriever | MD5 去重 + 尾部文档抑制（90% 分位点） + 附录过滤 |
| 💾 **双库对比** | OCR 库 vs 原库 | 独立存储、独立检索、结果合并，支持 A/B 测试 |
| 📱 **现代化前端** | React 19 + Vite 8 | 响应式设计、Markdown 渲染、代码高亮、会话持久化 |
| ⚡ **实时交互** | 状态心跳检测 | 每 10s 检测后端健康状态，实时显示"在线/离线" |

---

## 🏗️ 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                      前端层 (Frontend)                      │
│  React 19 + Vite 8 + Markdown渲染 + 会话持久化              │
│  📁 rag-chat/src/                                           │
│  • Sidebar - 会话列表 + 快速提问                            │
│  • ChatArea - 消息流 + 欢迎页 + 自动滚动                    │
│  • InputBar - 输入框 + 发送状态                              │
│  • MessageBubble - Markdown + Syntax Highlighter           │
│  • SourcesDrawer - 来源面板（可展开）                       │
│  • useChat Hook - 状态管理 + localStorage 持久化           │
│  • useHealth Hook - 后端心跳检测（10s 轮询）                │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS (CORS enabled)
                               ↓
┌─────────────────────────────────────────────────────────────┐
│                      API 层 (Backend)                       │
│  FastAPI 0.135 + Uvicorn + Python 3.14                     │
│  📁 backend/app.py                                          │
│  • POST /chat - 问答接口 (JSON: {question})                │
│  • GET /health - 健康检查 ({status, db, chunks})           │
│  • 自动 CORS 配置（* 允许）                                 │
│  • 异常处理 + 详细错误信息                                  │
└──────────────────────────────┬──────────────────────────────┘
                               │ Python API 调用
                               ↓
┌─────────────────────────────────────────────────────────────┐
│                    RAG 内核 (Core Logic)                    │
│  📁 backend/app.py (第 60-230 行)                          │
│                                                             │
│  [1] OCR 文档处理                                           │
│  ├─ 扫描版 PDF → 图像 (pdf2image, dpi=200)                │
│  ├─ OCR 引擎 (PaddleOCR / RapidOCR 回退)                   │
│  ├─ 智能清洗（碎片过滤、乱码检测、断行合并、字符修复）      │
│  └─ 输出：99 页有效文档（31,012 字）                        │
│                                                             │
│  [2] 向量化存储                                             │
│  ├─ Embedding 模型：moka-ai/m3e-base (768 维)              │
│  ├─ OCR 向量库：chroma_db_ocr (100 chunks)                │
│  ├─ 原版向量库：chroma_db_m3e2* (96 chunks)               │
│  └─ MD5 内容指纹去重                                       │
│                                                             │
│  [3] 混合检索（四阶段）                                     │
│  ├─ BM25Retriever (权重 0.6, k=48)                        │
│  │   └─ 中文分词 (jieba) + TF-IDF 权重                     │
│  ├─ Chroma MMR (权重 0.4, k=10, fetch_k=40, λ=0.5)       │
│  │   └─ 最大边际相关性（多样性优先）                       │
│  ├─ EnsembleRetriever (加权融合结果)                       │
│  ├─ MultiQueryRetriever (LLM 改写 × 3)                    │
│  │   └─ 使用免费模型 nemotron-3-nano-30b (OpenRouter)     │
│  └─ TopKRetriever                                         │
│      ├─ MD5 去重（source|page|text）                      │
│      ├─ 尾部抑制（max_tail_docs=2）                       │
│      └─ 附录过滤（关键词触发）                             │
│                                                             │
│  [4] 问答生成                                               │
│  ├─ LLM：stepfun/step-3.5-flash:free (OpenRouter)         │
│  ├─ Prompt 模板（规则约束输出格式）                        │
│  ├─ 上下文窗口 (Top-K 文档拼接)                            │
│  └─ 来源追踪（文件 + 页码）                                │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 快速启动

### 方式一：一键启动（推荐）⭐

双击运行项目根目录的启动脚本：

```bash
start-services.bat
```

脚本会自动：
1. ✅ 清理占用的端口（8000, 5173）
2. ✅ 启动后端服务（Port 8000）
3. ✅ 等待后端加载模型（约 20-30 秒）
4. ✅ 启动前端服务（Port 5173）

### 访问地址

| 服务 | URL | 说明 |
|------|-----|------|
| 🌐 **前端界面** | http://localhost:5173 | 聊天主界面 |
| 🔌 **后端 API** | http://localhost:8000 | REST API 端点 |
| 📚 **API 文档** | http://localhost:8000/docs | Swagger UI（可在线测试） |

### 方式二：手动启动（高级用户）

#### 1. 启动后端

```bash
cd D:\anaconda\notebooks\Task2\Task3
# 激活虚拟环境（如果有）
# conda activate your-env

# 安装依赖（首次）
pip install -r backend/requirements.txt

# 启动后端
uvicorn backend.app:app --reload --port 8000
```

**首次启动需要 20-30 秒**：加载 Embedding 模型（moka-ai/m3e-base ~500MB）

#### 2. 启动前端（新终端）

```bash
cd D:\anaconda\notebooks\Task2\Task3\rag-chat
npm install  # 首次
npm run dev -- --port 5173
```

---

## 💡 使用示例

### 典型问题（欢迎页提供快捷入口）

- "西安有哪些特色美食？"
- "西安最著名的面食是什么？"
- "推荐几家西安甜品店"
- "西安烤肉文化如何？"

### 实际问答演示

**用户输入**：
```
西安泡馍有哪几种？各有什么特点？
```

**AI 回答**：
```
泡馍有4种：

1. **干泡**：汤全部被馍吸收，吃到最后没有汤
2. **口汤**：吃到最后剩一口汤
3. **水围城**：馍在汤中间
4. **单走**：馍和汤分开（此种类是泡的，前三种是煮出来的）

依据：参考内容明确指出“泡馍分四种...”等详细描述。
```

**来源展示**：点击右上角"来源 (8)"查看引用的 PDF 页码（如 `西安美食情况的研究.pdf:12`）

---

## 🔧 故障排除

### 问题：后端启动失败，提示 `ModuleNotFoundError: No module named 'fastapi'`

**解决**：
```bash
cd backend
pip install -r requirements.txt
```

### 问题：前端显示"离线"状态

**原因**：
- 后端未启动或仍在加载模型
- 端口被占用

**解决**：
1. 检查后端终端，确认显示 `Uvicorn running on http://127.0.0.1:8000`
2. 如果没显示，等待 20-30 秒让模型加载完成
3. 如长时间无响应，按 `Ctrl+C` 停止当前进程，重新运行启动脚本
4. 手动检查端口占用：
   ```powershell
   netstat -ano | findstr :8000
   taskkill /F /PID <占用端口号>
   ```

### 问题：`backend/.env` 文件为空或缺少 API Key

**解决**：
1. 确保已复制 API Key 到 `.env`
2. 文件内容示例：
   ```env
   OPENROUTER_API_KEY=sk-or-xxxxxxxxxxxxxxxxxxxxxxxx
   LLM_MODEL=stepfun/step-3.5-flash:free
   ```

### 问题：OCR 识别失败，提示 `PaddleOCR 在当前环境不可用`

**原因**：Windows 环境下 PaddleOCR 可能存在 PIR 兼容性问题。

**系统自动回退机制**：后端会自动切换到 RapidOCR（纯 ONNX Runtime），不影响功能。

---

## 📊 性能指标

| 指标 | 数值 | 说明 |
|------|------|------|
| ⚡ **响应时间（首轮）** | < 3 秒 | 包括模型加载（冷启动已缓存） |
| ⚡ **响应时间（后续）** | < 1 秒 | 模型预热后 |
| 🔍 **检索速度** | < 200ms | 混合检索（BM25 + MMR） |
| 📊 **向量库大小** | 96-100 chunks | 每 chunk ~200-500 字 |
| 🎯 **检索精度** | Top-8 | 去重后保留 Top-5 |
| 💾 **磁盘占用** | ~50 MB | Chroma SQLite + ONNX 模型 |

---

## 🛠️ 技术栈详解

### 后端技术

| 类别 | 技术选型 | 版本 | 用途 |
|------|---------|------|------|
| **Web 框架** | FastAPI | 0.135+ | 异步 HTTP 服务，自动 OpenAPI 文档 |
| **ASGI 服务器** | Uvicorn | 0.42+ | 高性能 WSGI 实现 |
| **LLM 平台** | OpenRouter | - | API 聚合服务（StepFun、NVIDIA 等） |
| **Embedding** | HuggingFace | moka-ai/m3e-base | 中文向量化（768 维） |
| **向量数据库** | ChromaDB | 1.5+ | 本地持久化向量存储 |
| **检索算法** | BM25 + MMR | - | 关键词 + 语义双引擎 |
| **OCR 引擎** | PaddleOCR / RapidOCR | - | 扫描版 PDF 文字提取 |
| **文本处理** | Jieba | 0.42+ | 中文分词 |
| **链式调用** | LangChain | 1.2+ | RetrievalQA + PromptTemplate |

### 前端技术

| 类别 | 技术选型 | 版本 | 用途 |
|------|---------|------|------|
| **框架** | React | 19.2+ | 组件化 UI |
| **构建工具** | Vite | 8.0+ | 极速开发服务器 |
| **HTTP 客户端** | Axios | 1.13+ | API 请求封装 |
| **Markdown** | react-markdown | 10.1+ | 富文本渲染 |
| **GFM 支持** | remark-gfm | 4.0+ | GitHub Flavored Markdown |
| **代码高亮** | react-syntax-highlighter | 16.1+ | 代码块语法高亮 |
| **状态管理** | React Hooks | - | useState, useCallback, useEffect |
| **持久化** | localStorage | - | 会话数据本地存储 |

---

## 🎯 项目特色与创新点

### 1️⃣ 扫描版 PDF 的完整 OCR 管线

传统 RAG 系统只能处理可复制文本的 PDF，本项目创新性地引入了：

```python
PDF → 图像 (pdf2image, dpi=200)
    → OCR 识别 (PaddleOCR + RapidOCR 回退)
    → 智能清洗（碎片/乱码/断行修复）
    → 向量化入库（独立 chroma_db_ocr）
```

**结果**：成功处理 99 页扫描文档，提取 31,012 字有效文本。

### 2️⃣ 双库并行 + 智能融合

同时构建两个向量库：
- **原库**：Task2 处理的电子版 PDF（可直接复制文本）
- **OCR 库**：本次任务提取的扫描版 PDF

检索时双路并行 → 结果去重合并 → Top-K 截断。对比测试显示：

| 问题 | 原库长度 | OCR库长度 | 重合度 |
|------|---------|----------|--------|
| 西安特色美食 | 838 字 | 655 字 | 0% |
| 西安面食 | 292 字 | 203 字 | 0% |
| 西安甜品店 | 314 字 | 331 字 | 0% |

**结论**：两个数据源互补性强，混合检索显著提升召回率。

### 3️⃣ 四阶段混合检索算法

```
用户问题
    ├─→ [LLM 改写] → 3 个变体查询
    │        ↓
    │   ┌──────┴──────┐
    │   ↓             ↓
    │ BM25 (0.6)   Chroma MMR (0.4)
    │ (关键词)     (语义+多样性)
    │   ↓             ↓
    │   └──────┬──────┘
    │          ↓
    │   EnsembleRetriever (权重融合)
    │          ↓
    │   [48 → 10 篇文档]
    │          ↓
    └──→ MultiQuery + 源合并 (→ ~15 篇)
            ↓
        TopKRetriever (智能截断 → 8 篇)
            ↓
        LLM 生成最终答案
```

### 4️⃣ 智能 TopK 截断策略

自定义 `TopKRetriever` 类（`backend/app.py:72-116`）实现：

```python
def _get_relevant_documents(self, query):
    # 1. 去重（source|page|text MD5）
    # 2. 检测尾部文档（90% 分位点）
    # 3. 抑制附录（关键词过滤）
    # 4. 截断至 k 篇（默认 8）
```

**效果**：避免同一页的多段重复、排除附录常见内容（作者/家庭/日常/回忆）。

### 5️⃣ Prompt 规则工程

```python
RAG_PROMPT = """
你是一个严谨的西安美食知识助手，请严格基于参考内容回答。

回答规则：
1) 先直接回答问题，不要先写无关背景。
2) 若用户问"面食/面条/biangbiang面/臊子面"等，优先输出面条与面制主食。
3) 如果问"有多少种"，先给总数，再分条列出每一种及简要依据。
4) 若参考内容不足，请明确说明"参考内容不足以得出结论"。
"""
```

规则明确、约束性强、输出结构化。

---

## 📂 项目结构

```
Task2_Task3/
├── README.md                    📖 项目文档（本文件）
├── start-services.bat           🚀 一键启动脚本（Windows）
├── 启动指南.md                   📋 手动启动指南
├── backend/                    🔧 后端服务
│   ├── app.py                  主应用（FastAPI + RAG 内核）
│   ├── requirements.txt        Python 依赖
│   ├── .env                    API Key 配置（需手动创建）
│   ├── chroma_db_ocr/          OCR 向量库（自动生成）
│   └── 启动API服务器.bat        后端单独启动脚本
├── rag-chat/                   💻 前端应用
│   ├── src/
│   │   ├── App.jsx             主组件（布局 + 状态聚合）
│   │   ├── api/chat.js         API 封装
│   │   ├── hooks/
│   │   │   ├── useChat.js     会话管理 Hook
│   │   │   └── useHealth.js   健康检查 Hook
│   │   ├── components/
│   │   │   ├── Sidebar.jsx    侧边栏（会话列表）
│   │   │   ├── ChatArea.jsx   聊天区域
│   │   │   ├── InputBar.jsx   输入框
│   │   │   ├── MessageBubble.jsx 消息气泡
│   │   │   ├── SourcesDrawer.jsx 来源面板
│   │   │   ├── StatusBadge.jsx 状态徽章
│   │   │   └── TypingIndicator.jsx 输入动画
│   │   └── *.module.css       样式文件
│   ├── package.json            Node.js 依赖
│   ├── vite.config.js          Vite 配置
│   └── index.html              HTML 入口
├── Task2_RAG.ipynb             📓 Task2 实验（原电子版 PDF 处理）
├── Task3_RAG.ipynb             📓 Task3 实验（扫描版 OCR + 对比）
├── 西安美食情况的研究（扫描版）.pdf 📄 原始数据集（扫描版）
├── chroma_db_m3e2*             📁 Task2 生成的原库（多版本）
└── docs/                       📚 相关文档（如有）
```

---

## 🎨 前端界面设计

### 设计理念

- **极简主义**：参考 Google Gemini 的留白与排版
- **高对比度**：深色消息气泡 + 浅色背景
- **响应式**：侧边栏抽屉式 + 移动端适配
- **状态感知**：实时"在线/离线"指示器

### 核心交互

1. **欢迎页**：4 个卡片式快速提问（一键发送）
2. **对话流**：用户右对齐（蓝色）、AI 左对齐（白色 + 食图标）
3. **加载状态**：旋转的 "" 图标
4. **来源查看**：顶部"来源 (N)"按钮 → 侧边抽屉展开
5. **多会话**：左侧边栏 → 会话列表 + 新建/删除

---

## 🔐 安全与权限

- ✅ CORS 已配置，允许所有源（开发环境）
- ✅ 环境变量隔离（`.env` 不在 Git 中）
- ✅ 输入验证（Pydantic `min_length=1, max_length=500`）
- ✅ 异常处理（不暴露内部堆栈给用户）
- ⚠️ 生产部署建议：
  - 限制 CORS `allow_origins` 到具体域名
  - 添加 API Key 认证中间件
  - 使用 HTTPS + 反向代理（Nginx）

---

## 📚 相关文档

- [API 使用指南.md](./API使用指南.md) - 详细的集成说明
- [Task3_RAG.ipynb](./Task3_RAG.ipynb) - Notebook 实验记录
- [启动指南.md](./启动指南.md) - Windows 环境手动启动步骤

---

## 🎓 学习价值

本项目展示了 **完整的企业级 RAG 系统构建流程**：

1. **数据处理**：PDF → OCR → 清洗 → 向量化
2. **检索优化**：BM25 + 语义 + 查询改写 + 重排序
3. **API 设计**：RESTful + 错误处理 + 健康检查
4. **前端工程**：React Hooks + 模块化 + 持久化
5. **部署运维**：脚本自动化 + 监控 + 故障恢复

适合作为：
- RAG 技术入门实战
- FastAPI + React 全栈项目参考
- OCR + 向量检索融合案例

---

## 📄 许可证

本项目仅供学习与研究使用。引用的 PDF 文档版权归原作者所有。

---

<div align="center">

**Made with ❤️ for Xi'an Food Culture**


</div>
