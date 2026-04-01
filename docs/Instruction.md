好的，我来帮你把 Task3 的内容梳理清楚，并针对你的情况给出具体指导。

---

## Task3 总体内容

Task3 是在你 Task2 的 RAG 系统基础上做**扩展与增强**，共有五个可选方向，任选其一或组合完成：

**方向1** 是对扫描版 PDF 做 OCR 识别，重建向量库并与原系统对比。**方向2** 是用 React + REST API 做一个网页对话界面（参考 DeepSeek 风格）。**方向3** 是用 React Native 做手机端对话 App。**方向4** 是用 LiveKit + WebRTC 做实时语音交互。**方向5** 是完全自定义的 RAG 扩展方向。

---

## Task2 vs Task3 对比

| 维度 | Task2 | Task3 |
|------|-------|-------|
| 核心目标 | 构建基础 RAG 问答系统 | 在 Task2 基础上扩展增强 |
| 文档处理 | 普通 PDF（可直接提取文本） | 扫描版 PDF（需 OCR 才能提取文字） |
| 交互方式 | Jupyter 命令行输入 | Web/移动端/语音界面 |
| 技术难度 | 中等（LangChain + Chroma + LLM） | 较高（多出 OCR / 前端 / 语音等方向） |
| 可见成果 | Notebook 里打印出答案 | 有真实可用的界面或对比报告 |

---

## 方向1：OCR + RAG 对比分析

这个方向的逻辑是：你原来的 PDF 是可以直接读取文字的电子版，而新的扫描版 PDF 是图片，PyPDFLoader 读出来全是乱码或空白，所以要先用 OCR 把图片变成文字，再走你原有的 Chunking → Embedding → Chroma → LLM 流程。

### 整体新增流程

```
扫描版PDF → 每页转图片 → OCR识别文字 → 清洗文本
                                          ↓
                              Chunking → Embedding → chroma_db_ocr
                                          ↓
                          用户提问 → 检索 → LLM回答（与原库对比）
```

### 在你的 Notebook 上如何改动

你的原有代码结构非常好，只需要在 Step1 之前插入一个新的 **Cell 0.5（OCR处理）**，然后新建一个向量库路径，其余流程几乎不用动。

**第一步：安装 OCR 依赖**

```python
# 推荐使用 pytesseract（需本地安装Tesseract）或直接用 pdf2image + easyocr
!pip install easyocr pdf2image pillow -q
# Windows还需要安装 poppler，Mac/Linux用brew/apt装
```

或者更简单的方案，直接用 `pdfplumber` + `pytesseract`：

```python
!pip install pytesseract pdfplumber -q
# 还需要本地安装Tesseract-OCR程序，并下载中文语言包chi_sim
```

**第二步：新建 OCR 读取函数（替换你的 DirectoryLoader）**

```python
import easyocr
from pdf2image import convert_from_path
from langchain.schema import Document

def load_scanned_pdf_with_ocr(pdf_path: str) -> list:
    """将扫描版PDF每页转图片后OCR识别，返回Document列表"""
    reader = easyocr.Reader(['ch_sim', 'en'])  # 中英文双语
    images = convert_from_path(pdf_path, dpi=200)  # dpi越高越准但越慢
    
    docs = []
    for page_num, image in enumerate(images):
        # OCR识别
        results = reader.readtext(np.array(image), detail=0)
        text = '\n'.join(results)
        
        # 后处理清洗（复用你原来的 clean_text 函数）
        cleaned = clean_text(text)
        
        if cleaned.strip():
            docs.append(Document(
                page_content=cleaned,
                metadata={"source": pdf_path, "page": page_num}
            ))
        print(f"  第{page_num+1}页 OCR完成，识别{len(text)}字符")
    
    return docs

# 使用
ocr_docs = load_scanned_pdf_with_ocr("./rag_docs/西安美食情况的研究（扫描版）.pdf")
print(f"OCR完成，共 {len(ocr_docs)} 页")
```

**第三步：新建 OCR 向量库（改一个路径就行）**

```python
CHROMA_DIR_OCR = "./chroma_db_ocr"  # 新路径，不覆盖原来的

# 分块（复用你的text_splitter）
ocr_chunks = text_splitter.split_documents(ocr_docs)

# 建库（复用你的embeddings）
vectorstore_ocr = Chroma.from_documents(
    documents=ocr_chunks,
    embedding=embeddings,  # 和原来完全一样的embedding模型
    persist_directory=CHROMA_DIR_OCR,
    collection_name="xian_food_ocr",
)
print(f"OCR向量库构建完成，共 {vectorstore_ocr._collection.count()} 个片段")
```

**第四步：对比问答（直接复用你的 ask() 函数逻辑）**

```python
# 基于OCR库的问答链
ocr_retriever = vectorstore_ocr.as_retriever(search_kwargs={"k": TOP_K})
qa_chain_ocr = RetrievalQA.from_chain_type(
    llm=llm,
    chain_type="stuff",
    retriever=ocr_retriever,
    return_source_documents=True,
    chain_type_kwargs={"prompt": RAG_PROMPT}
)

# 同一个问题，两个库分别回答
test_q = "西安有哪些特色美食？"

print("===== 原始PDF库回答 =====")
ask(test_q, chain=qa_chain)  # 你原来的链

print("===== OCR扫描版库回答 =====")
ask(test_q, chain=qa_chain_ocr)  # 新的OCR链
```

### OCR 工具选型建议

| 工具 | 优点 | 缺点 | 推荐场景 |
|------|------|------|----------|
| **EasyOCR** | 纯Python，中文效果好，无需额外安装 | 速度较慢 | 推荐首选 |
| **pytesseract** | 老牌稳定 | 需本地安装Tesseract程序 | 有环境配置能力时用 |
| **PaddleOCR** | 百度出品，中文精度最高 | 依赖包较重 | 追求精度时用 |
| **Azure/阿里云 OCR** | 云端，精度极高 | 需要API Key和付费 | 生产环境 |

---

## 方向2：Web 对话界面（前端零基础指南）

你说这些名词一个都没听过，所以我先解释再给方案。

### 名词扫盲

**React** 是一个用 JavaScript 写网页界面的框架，你可以把它理解为"用代码描述网页长什么样"。**REST API** 就是你的后端 Python 程序对外开放一个网址（比如 `http://localhost:8000/chat`），前端往这个地址发送问题，后端返回答案。**FastAPI** 是一个用 Python 写这种后端接口的工具，非常简单。整个架构就是：用户在网页输入框打字 → React 把问题发给 FastAPI → FastAPI 调用你的 RAG 链 → 把答案返回给网页显示。

### 后端：把你的 RAG 包成 API（非常简单）

```python
# 新建文件 app.py，和你的 notebook 同目录
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()

# 允许前端跨域访问（必须加）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    question: str

@app.post("/chat")
async def chat(req: ChatRequest):
    # 把你 notebook 里的 qa_chain 逻辑搬过来
    result = qa_chain.invoke({"query": req.question})
    sources = [
        {"file": doc.metadata.get("source", ""), "page": doc.metadata.get("page")}
        for doc in result["source_documents"]
    ]
    return {"answer": result["result"], "sources": sources}

# 运行命令：uvicorn app:app --reload
```

安装和启动：

```bash
pip install fastapi uvicorn
uvicorn app:app --reload
# 然后访问 http://localhost:8000/docs 可以看到自动生成的接口文档
```

### 前端：最省力方案

对于零基础的你，我**强烈推荐**用 Claude 的 Artifacts 功能直接生成一个单文件 HTML，根本不需要学 React 环境配置。你只需要一个 `.html` 文件，双击打开就是界面：

```html
<!-- 保存为 index.html，双击打开即可用 -->
<!DOCTYPE html>
<html lang="zh">
<head>
    <meta charset="UTF-8">
    <title>西安美食 RAG 问答</title>
    <style>
        /* 样式参考DeepSeek风格 */
        body { font-family: sans-serif; background: #1a1a2e; color: #eee; margin: 0; }
        #chat-box { max-width: 800px; margin: 0 auto; padding: 20px; }
        .msg-user { text-align: right; margin: 10px 0; }
        .msg-user span { background: #4a9eff; padding: 10px 15px; border-radius: 18px; display: inline-block; }
        .msg-bot { text-align: left; margin: 10px 0; }
        .msg-bot span { background: #2d2d44; padding: 10px 15px; border-radius: 18px; display: inline-block; }
        #input-area { position: fixed; bottom: 0; width: 100%; background: #16213e; padding: 15px; }
        #input-area input { width: 80%; padding: 12px; border-radius: 25px; border: none; background: #2d2d44; color: white; font-size: 16px; }
        #input-area button { padding: 12px 20px; border-radius: 25px; background: #4a9eff; border: none; color: white; cursor: pointer; }
    </style>
</head>
<body>
    <div id="chat-box"></div>
    <div id="input-area">
        <input id="input" type="text" placeholder="问我关于西安美食的问题...">
        <button onclick="sendMsg()">发送</button>
    </div>
    <script>
        const API = "http://localhost:8000/chat";  // 你的后端地址
        
        async function sendMsg() {
            const input = document.getElementById("input");
            const q = input.value.trim();
            if (!q) return;
            
            addMsg(q, "user");
            input.value = "";
            
            const loadingId = addMsg("思考中...", "bot");
            
            const res = await fetch(API, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({question: q})
            });
            const data = await res.json();
            
            // 移除loading，显示真实答案
            document.getElementById(loadingId).innerText = data.answer;
        }
        
        function addMsg(text, role) {
            const box = document.getElementById("chat-box");
            const id = "msg_" + Date.now();
            box.innerHTML += `<div class="msg-${role}"><span id="${id}">${text}</span></div>`;
            box.scrollTop = box.scrollHeight;
            return id;
        }
        
        document.getElementById("input").addEventListener("keypress", e => {
            if (e.key === "Enter") sendMsg();
        });
    </script>
</body>
</html>
```

### 如果你想做真正的 React 版本

React 需要先安装 Node.js，然后：

```bash
# 第一步：安装 Node.js（去 nodejs.org 下载）
# 第二步：创建项目
npx create-react-app rag-chat
cd rag-chat
npm start  # 自动打开浏览器
```

但坦白说，对于交作业来说，单 HTML 文件的方案效果一样好，且省去大量环境配置时间。如果老师要求必须是 React，告诉我，我可以帮你生成完整的组件代码。

---

## 综合建议

如果你的目标是**任务完成度高且省力**，我建议这样组合：

**方向1（OCR对比）+ 方向2（Web界面）**，两个都做，OCR部分在 Notebook 里加几个 Cell 就搞定，Web 界面用上面的 HTML 方案一小时内就能跑起来。这样覆盖面广，且技术亮点多（文档处理 + 前后端分离 + 混合检索），展示出来效果也好。

需要我帮你生成某个部分的完整代码吗？