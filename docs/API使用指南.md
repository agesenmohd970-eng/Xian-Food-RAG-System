# 🍜 西安美食 RAG 系统 - 前后端集成完整指南

## 📋 目录
1. [系统架构](#系统架构)
2. [启动步骤](#启动步骤)
3. [前端使用](#前端使用)
4. [API 接口文档](#api-接口文档)
5. [常见问题](#常见问题)

---

## 系统架构

### 三层架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                    🌐 前端层（Frontend）                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  frontend.html（浏览器）                                  │  │
│  │  • 美化的提问界面                                         │  │
│  │  • 即时结果显示                                          │  │
│  │  • 代码示例展示                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            ↓↑ HTTP REST API                      │
└─────────────────────────────────────────────────────────────────┘
                                 ↓↑
┌─────────────────────────────────────────────────────────────────┐
│                   🔗 API 层（Backend）                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  app.py（FastAPI 服务器）                               │  │
│  │  • POST /chat          → 主要问答端点                   │  │
│  │  • GET /health         → 健康检查端点                   │  │
│  │  • @app.post_middleware → CORS 跨域支持                │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            ↓↑ Python API                         │
└─────────────────────────────────────────────────────────────────┘
                                 ↓↑
┌─────────────────────────────────────────────────────────────────┐
│                   🧠 RAG 内核层（Core）                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Notebook + 初始化代码                                  │  │
│  │  • Embedding 模型：moka-ai/m3e-base                     │  │
│  │  • 向量库：chroma_db_ocr（320 chunks）                 │  │
│  │  • 检索器：BM25 + MMR + MultiQuery + TopK              │  │
│  │  • LLM：stepfun/step-3.5-flash (via OpenRouter)       │  │
│  │  • 三种数据源：Embedding、VectorStore、LLM            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            ↓↑ Disk/API                            │
└─────────────────────────────────────────────────────────────────┘
                                 ↓↑
┌─────────────────────────────────────────────────────────────────┐
│                   💾 数据层（Data）                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  • PDF：西安美食情况的研究（扫描版）                    │  │
│  │  • chroma_db_ocr/：OCR 向量库（sqlite）                 │  │
│  │  • HuggingFace 模型缓存：m3e-base                       │  │
│  │  • OpenRouter 云端：LLM 推理                            │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### 数据流向

```
用户在网页输入问题
    ↓
JavaScript 发送 POST /chat
    ↓
app.py 接收 JSON 请求
    ├→ 1️⃣ MultiQueryRetriever 改写问题
    │    ├→ BM25 检索（48 候选）
    │    └→ Dense(MMR) 检索（10 候选）
    │
    ├→ 2️⃣ Ensemble 混合（权重 0.6:0.4）
    │
    ├→ 3️⃣ TopK 去重、截断（top 8）
    │
    ├→ 4️⃣ 构建上下文 for LLM
    │
    ├→ 5️⃣ 调用 LLM 生成回答
    │    （stepfun/step-3.5-flash via OpenRouter）
    │
    └→ 6️⃣ 组织响应 JSON + 来源
        {
          "answer": "...",
          "sources": [{"file": "...", "page": N}, ...],
          "db": "ocr"
        }
    ↓
前端收到数据，渲染结果
```

---

## 启动步骤

### 方式 1️⃣：先启动 API，再打开网页（推荐）

#### 步骤 1：确保 .env 配置

在 `d:\anaconda\notebooks\Task2\Task3\` 目录下，检查 `.env` 文件包含：
```
OPENROUTER_API_KEY=xxxxx（你的 OpenRouter API Key）
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL=stepfun/step-3.5-flash:free
```

#### 步骤 2：启动后端服务器

打开 PowerShell，运行：
```powershell
# 进入项目目录
cd d:\anaconda\notebooks\Task2\Task3

# 启动 FastAPI 应用
uvicorn app:app --reload --port 8000
```

如果成功，会看到：
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

#### 步骤 3：打开前端页面

在浏览器中打开以下任一个：
- **本地文件**：`file:///d:/anaconda/notebooks/Task2/Task3/frontend.html`
- **或者从 VS Code 中**：右键 `frontend.html` → "用浏览器打开"

#### 步骤 4：开始提问

在网页上输入问题，例如：
```
西安有哪些著名面食？
```

点击"提问"按钮，等待回答。

---

### 方式 2️⃣：只运行 Jupyter Notebook

如果不想启动 API 服务器，可以直接在 Notebook 中使用：

```python
# 在 Notebook 第 19 单元（交互式 Demo）运行
# 直接在终端输入问题，系统会返回混合检索的结果

西安有哪些著名面食？
# ↓ 输出结果 ↓
【混合检索综合结果】（基于原库 + OCR库）
西安著名面食有biangbiang面、臊子面、...
```

---

## 前端使用

### 功能介绍

#### 1. 输入区
- **问题输入框**：输入任何关于西安美食的问题
- **提问按钮**：点击或按 Enter 键发送
- **推荐问题**：快速点击预设问题或自己输入

```
推荐问题包括：
✓ 西安有哪些特色美食？
✓ 西安有哪些著名面食？
✓ 西安的甜品店有哪些？
✓ biangbiang面是什么？
```

#### 2. 回答区
- **AI 回答**：系统基于混合检索生成的统一答案
- **参考来源**：点击标注的文档页码可了解信息来源
- **数据库标签**：显示使用的是 OCR 库（扫描版）还是原始库（电子版）

#### 3. 代码示例区
- 展示如何用 JavaScript、Python、cURL 调用 API
- **复制按钮**：一键复制代码到剪贴板

### 网页界面预览

```
╔════════════════════════════════════════════════════════════╗
║  🍜 西安美食 RAG 问答系统（在浏览器中）                 ║
║  基于扫描版 PDF + OCR + 混合检索的智能问答             ║
╠════════════════════════════════════════════════════════════╣
│                                                            │
│  问题：[输入框........................] [提问]           │
│                                                            │
│  📚 推荐问题：                                           │
│  [西安有哪些特色美食？] [西安有哪些著名面食？]        │
│  [西安的甜品店有哪些？] [biangbiang面是什么？]        │
│                                                            │
├────────────────────────────────────────────────────────────┤
│ ✅ 回答成功！（收到状态提示）                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│ 📖 回答结果                                               │
│                                                            │
│ 💭 AI 回答                                               │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ 西安著名面食有 biangbiang 面、臊子面、...             │ │
│ │ [整个回答...] (约 200-500 字)                         │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                            │
│ 📚 参考来源                                               │
│ [来源 1] 西安美食情况的研究（扫描版）.pdf - 第 69 页    │
│ [来源 2] 西安美食情况的研究（扫描版）.pdf - 第 50 页    │
│ [来源 3] 西安美食情况的研究（扫描版）.pdf - 第 13 页    │
│                                                            │
│ 数据库来源: 🔍 OCR 库（扫描版 PDF）                     │
│                                                            │
├────────────────────────────────────────────────────────────┤
│ 💻 如何调用这个 API                                      │
│                                                            │
│ JavaScript（网页开发）                                   │
│ [复制]                                                    │
│ fetch('http://localhost:8000/chat', {...})              │
│ ...                                                       │
└────────────────────────────────────────────────────────────┘
```

---

## API 接口文档

### 接口 1️⃣：POST /chat（主要问答接口）

#### 请求格式

```http
POST http://localhost:8000/chat
Content-Type: application/json

{
  "question": "西安有哪些著名面食？",
  "session_id": "optional-user-id"  // 可选
}
```

#### 请求参数

| 参数 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `question` | string | ✅ | 用户问题（1-500 字符） |
| `session_id` | string | ❌ | 会话 ID，用于追踪对话 |

#### 响应格式（成功 200）

```json
{
  "answer": "西安著名面食有biangbiang面、臊子面、油泼面、... blah blah blah",
  "sources": [
    {
      "file": "西安美食情况的研究（扫描版）.pdf",
      "page": 69
    },
    {
      "file": "西安美食情况的研究（扫描版）.pdf",
      "page": 50
    },
    {
      "file": "西安美食情况的研究（扫描版）.pdf",
      "page": 13
    }
  ],
  "db": "ocr"
}
```

#### 响应参数

| 字段 | 类型 | 说明 |
|------|------|------|
| `answer` | string | AI 生成的回答文本 |
| `sources` | array | 参考文献列表，包含文件名和页码 |
| `db` | string | 数据库来源：`"ocr"` 或 `"original"` |

#### 错误响应

```json
// 400: 问题为空
{
  "detail": "问题不能为空"
}

// 500: RAG 推理失败
{
  "detail": "RAG 推理失败: [具体错误信息]"
}
```

### 接口 2️⃣：GET /health（健康检查）

#### 请求格式

```http
GET http://localhost:8000/health
```

#### 响应格式（成功 200）

```json
{
  "status": "ok",
  "db": "ocr",
  "chunks": 320
}
```

#### 响应参数

| 字段 | 类型 | 说明 |
|------|------|------|
| `status` | string | 服务状态，固定为 `"ok"` |
| `db` | string | 当前使用的数据库：`"ocr"` 或 `"original"` |
| `chunks` | int | 向量库中的 chunks 总数 |

---

## 调用示例

### JavaScript（网页 / Node.js）

#### 基础调用
```javascript
fetch('http://localhost:8000/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ question: '西安有哪些面食？' })
})
.then(res => res.json())
.then(data => {
  console.log('回答:', data.answer);
  console.log('来源:', data.sources);
  console.log('数据库:', data.db);
})
.catch(err => console.error('错误:', err));
```

#### 带会话 ID
```javascript
fetch('http://localhost:8000/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    question: '西安有哪些面食？',
    session_id: 'user123'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

#### 异步/等待语法
```javascript
async function askQuestion(question) {
  try {
    const response = await fetch('http://localhost:8000/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    
    if (!response.ok) throw new Error('请求失败');
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API 错误:', error);
  }
}

// 使用
askQuestion('西安有哪些著名面食？').then(result => {
  console.log(result.answer);
  console.log(result.sources);
});
```

### Python

#### requests 库
```python
import requests

response = requests.post(
    'http://localhost:8000/chat',
    json={'question': '西安有哪些面食？'}
)

data = response.json()
print(f"回答: {data['answer']}")
print(f"来源数: {len(data['sources'])}")
print(f"数据库: {data['db']}")

# 遍历来源
for source in data['sources']:
    print(f"  - {source['file']} 第 {source['page']} 页")
```

#### aiohttp（异步）
```python
import aiohttp
import asyncio

async def ask_question(question):
    async with aiohttp.ClientSession() as session:
        async with session.post(
            'http://localhost:8000/chat',
            json={'question': question}
        ) as resp:
            return await resp.json()

# 使用
answer_data = asyncio.run(ask_question('西安有哪些面食？'))
print(answer_data['answer'])
```

### cURL（命令行 / 终端）

#### 基础调用
```bash
curl -X POST 'http://localhost:8000/chat' \
  -H 'Content-Type: application/json' \
  -d '{"question":"西安有哪些面食？"}'
```

#### 格化输出
```bash
curl -X POST 'http://localhost:8000/chat' \
  -H 'Content-Type: application/json' \
  -d '{"question":"西安有哪些面食？"}' | python -m json.tool
```

#### 保存到文件
```bash
curl -X POST 'http://localhost:8000/chat' \
  -H 'Content-Type: application/json' \
  -d '{"question":"西安有哪些面食？"}' > response.json
```

### Postman（API 测试工具）

1. 打开 Postman，创建新请求
2. 方法：**POST**
3. URL：`http://localhost:8000/chat`
4. Headers：添加 `Content-Type: application/json`
5. Body → Raw → JSON：
   ```json
   {
     "question": "西安有哪些面食？",
     "session_id": "test-user-1"
   }
   ```
6. 点击 Send

---

## 常见问题

### Q1：怎样启动后端服务器？

**A：** 在项目目录打开 PowerShell，运行：
```powershell
uvicorn app:app --reload --port 8000
```

看到以下输出说明成功：
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### Q2：前端打不开或 API 无法连接？

**A：** 常见原因和解决方案：

| 问题 | 原因 | 解决方案 |
|------|------|---------|
| 前端界面显示但无法提问 | app.py 未运行 | 运行 `uvicorn app:app --reload --port 8000` |
| 后端报 `Connection refused` | 端口被占用 | 改用其他端口 `--port 8001`，或关闭占用进程 |
| CORS 跨域错误 | 浏览器安全限制 | 检查 app.py 是否启用 CORSMiddleware |
| 向量库找不到 | chroma_db_ocr 不存在 | 需要先运行 Notebook 第 10 单元构建向量库 |

### Q3：后端卡住或响应慢？

**A：** 检查以下项：

1. **第一次启动**：Embedding 模型首次加载需要下载（moka-ai/m3e-base 约 500MB）
   ```
   ⏳ 加载 Embedding 模型…  # 首次可能需要 1-2 分钟
   ```

2. **LLM 调用**：OpenRouter API 延迟
   - 检查网络连接
   - 确认 API Key 有效

3. **多个并发请求**：系统处理能力有限
   - 等待前一个请求完成
   - 可考虑部署多 worker：`uvicorn app:app --workers 4`

### Q4：怎样写一个 React / Vue 前端？

**A：**  基本框架如下：

#### React 示例
```jsx
import React, { useState } from 'react';

function ChatApp() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      alert('错误: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input 
        value={question} 
        onChange={e => setQuestion(e.target.value)}
        placeholder="输入问题..."
      />
      <button onClick={ask} disabled={loading}>
        {loading ? '加载中...' : '提问'}
      </button>
      
      {result && (
        <div>
          <h2>回答</h2>
          <p>{result.answer}</p>
          <h3>来源</h3>
          <ul>
            {result.sources.map((s, i) => (
              <li key={i}>{s.file} - 第 {s.page} 页</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default ChatApp;
```

### Q5：怎样部署到生产环境？

**A：** 不同部署方案：

#### 方案 1：独立服务器（Linux / Windows）
```bash
# 安装依赖
pip install -r requirements.txt

# 用生产级 ASGI 服务器（gunicorn for Linux / hypercorn for cross-platform）
pip install gunicorn

# 启动多 worker
gunicorn -k uvicorn.workers.UvicornWorker -w 4 -b 0.0.0.0:8000 app:app
```

#### 方案 2：Docker 容器
```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY . .
RUN pip install -r requirements.txt

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### 方案 3：云平台（如 Heroku）
```bash
# 添加 Procfile
echo "web: uvicorn app:app --host 0.0.0.0 --port $PORT" > Procfile

# 部署
git push heroku main
```

### Q6：怎样集成多个 PDF 库？

**A：** 修改 app.py 的初始化部分：

```python
# app.py 第 120 行改为多库模式
CHROMA_DIRS = {
    "ocr": "./chroma_db_ocr",
    "original": "../chroma_db_m3e2",
    "other": "./chroma_db_other",
}

# 改为单选或多选库
selected_db = "ocr"  # 改为从请求参数动态选择
vectorstore = Chroma(
    persist_directory=CHROMA_DIRS[selected_db],
    ...
)
```

### Q7：怎样查看 API 文档？

**A：** FastAPI 自动生成交互式文档：

1. 启动服务器后，打开：
   - **Swagger UI**：http://localhost:8000/docs
   - **ReDoc**：http://localhost:8000/redoc

2. 在 Swagger UI 中可以：
   - 查看所有接口定义
   - 在线测试请求
   - 查看请求/响应示例

### Q8：怎样监控 API 使用情况？

**A：** 添加日志和监控：

```python
# 在 app.py 中添加
import logging

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

@app.post("/chat")
async def chat(req: ChatRequest):
    logger.info(f"Question: {req.question}")
    
    start = time.time()
    result = qa_chain.invoke({"query": req.question})
    duration = time.time() - start
    
    logger.info(f"Duration: {duration:.2f}s, Sources: {len(result['source_documents'])}")
    
    return ChatResponse(...)
```

---

## 测试清单

在部署前，请确保以下项目都通过测试：

- [ ] 后端启动无错误（uvicorn 输出 "Application startup complete"）
- [ ] GET /health 返回 200 + JSON
- [ ] POST /chat 能接收问题并返回回答
- [ ] 前端能加载并成功提问
- [ ] 推荐问题按钮正常工作
- [ ] 代码示例可以复制
- [ ] 浏览器控制台无 CORS 错误
- [ ] 向量库加载成功（chunks 数 > 50）
- [ ] LLM 调用正常（OpenRouter API Key 有效）

---

## 下一步

### 功能扩展
- [ ] 添加用户认证（JWT token）
- [ ] 实现对话历史追踪
- [ ] 添加反馈机制（点赞/点踩）
- [ ] 支持多语言查询
- [ ] 集成语音输入（Web Speech API）
- [ ] 添加流式输出（Server-Sent Events）

### 性能优化
- [ ] 缓存常见问题的答案
- [ ] 使用更轻量的 embedding 模型
- [ ] 实施请求限流（rate limiter）
- [ ] 异步处理 + 任务队列

### 运维
- [ ] 设置日志聚合（ELK Stack）
- [ ] 添加性能监控（Prometheus）
- [ ] 数据库备份策略
- [ ] 灾难恢复计划

---

## 支持和反馈

如遇问题，请检查：
1. 后端 console 输出的错误日志
2. 浏览器 DevTools → Console 是否有 JS 错误
3. 网络请求是否成功（DevTools → Network 标签）
4. .env 文件配置是否正确
5. 向量库和模型文件是否存在

---

最后更新：2026-03-27  
系统版本：RAG-3.0.0  
作者：AI Assistant
