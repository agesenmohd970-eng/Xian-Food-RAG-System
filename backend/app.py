"""
Task3 RAG 后端 API
==================
运行方式：
    cd d:\\anaconda\\notebooks\\Task2\\Task3
    uvicorn app:app --reload --port 8000

接口：
    GET  /health          → {"status": "ok", "db": "ocr|original"}
    POST /chat            → {"answer": "...", "sources": [...]}
"""

import os
import glob
import hashlib
import warnings
import logging

import jieba
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Any, Optional

# ─── LangChain imports ────────────────────────────────────────────────────────
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_community.retrievers import BM25Retriever
from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate
from langchain_core.retrievers import BaseRetriever
from pydantic import ConfigDict

try:
    from langchain_classic.chains import RetrievalQA
    from langchain_classic.retrievers import EnsembleRetriever
    from langchain_classic.retrievers.multi_query import MultiQueryRetriever
except ImportError:
    from langchain.chains import RetrievalQA
    from langchain.retrievers import EnsembleRetriever
    from langchain.retrievers.multi_query import MultiQueryRetriever

warnings.filterwarnings("ignore")
logging.getLogger("httpx").setLevel(logging.WARNING)

# ─── 环境 & 配置 ──────────────────────────────────────────────────────────────
load_dotenv()

OPENROUTER_API_KEY  = os.getenv("OPENROUTER_API_KEY", "").strip()
OPENROUTER_BASE_URL = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").strip()
LLM_MODEL           = os.getenv("LLM_MODEL", "stepfun/step-3.5-flash:free").strip()
EMBEDDING_MODEL     = "moka-ai/m3e-base"

# 向量库路径：优先用 OCR 库，fallback 到原库
_BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
CHROMA_OCR   = os.path.join(_BASE_DIR, "chroma_db_ocr")
CHROMA_ORIG  = os.path.join(_BASE_DIR, "..", "..", "chroma_db_m3e2")   # Task2 原始库

TOP_K = 8

# ─── 辅助：中文分词 ────────────────────────────────────────────────────────────
def zh_tokenize(text: str):
    text = (text or "").strip()
    if not text:
        return []
    return [tok.strip() for tok in jieba.lcut(text) if tok.strip()]

# ─── 辅助：TopK 去重截断检索器 ────────────────────────────────────────────────
APPENDIX_HINTS = ["附录", "作者", "家庭", "父亲", "母亲", "家里", "日常", "回忆"]

class TopKRetriever(BaseRetriever):
    model_config = ConfigDict(arbitrary_types_allowed=True)
    base_retriever: Any = Field(...)
    k: int = Field(default=8)
    max_tail_docs: int = Field(default=2)

    def _dedup_key(self, doc) -> str:
        text   = " ".join((doc.page_content or "").split())
        source = str(doc.metadata.get("source", ""))
        page   = str(doc.metadata.get("page", ""))
        return hashlib.md5(f"{source}|{page}|{text}".encode()).hexdigest()

    def _get_page_int(self, doc):
        try:
            return int(doc.metadata.get("page"))
        except (TypeError, ValueError):
            return None

    def _get_relevant_documents(self, query: str, *, run_manager=None):
        _ = run_manager
        docs = self.base_retriever.invoke(query)

        seen, unique_docs = set(), []
        for doc in docs:
            key = self._dedup_key(doc)
            if key not in seen:
                seen.add(key)
                unique_docs.append(doc)

        pages = [p for p in (self._get_page_int(d) for d in unique_docs) if p is not None]
        page_cutoff = int(max(pages) * 0.9) if pages else None
        wants_appendix = any(h in (query or "") for h in APPENDIX_HINTS)

        selected, tail_count = [], 0
        for doc in unique_docs:
            pn = self._get_page_int(doc)
            is_tail = page_cutoff is not None and pn is not None and pn >= page_cutoff
            if is_tail and (not wants_appendix) and tail_count >= self.max_tail_docs:
                continue
            selected.append(doc)
            if is_tail:
                tail_count += 1
            if len(selected) >= self.k:
                break
        return selected

# ─── 全局组件初始化（启动时执行一次）────────────────────────────────────────────
print("⏳ 加载 Embedding 模型…")
embeddings = HuggingFaceEmbeddings(
    model_name=EMBEDDING_MODEL,
    model_kwargs={"device": "cpu"},
    encode_kwargs={"normalize_embeddings": True},
)

# 选择向量库
if os.path.exists(CHROMA_OCR):
    _chroma_dir = CHROMA_OCR
    _collection  = "xian_food_ocr"
    _db_label    = "ocr"
else:
    # fallback：扫描 Task2 目录找最新 chroma_db_m3e2*
    candidates = sorted(glob.glob(os.path.join(_BASE_DIR, "..", "chroma_db_m3e2*")))
    _chroma_dir = candidates[-1] if candidates else CHROMA_ORIG
    _collection  = "xian_food"
    _db_label    = "original"
    print(f"⚠️  OCR 向量库不存在，fallback 到: {_chroma_dir}")

print(f"⏳ 加载向量库: {_chroma_dir}")
vectorstore = Chroma(
    persist_directory=_chroma_dir,
    embedding_function=embeddings,
    collection_name=_collection,
)

# 获取所有 chunks 用于 BM25
all_docs = vectorstore.get()  # {"ids": [], "documents": [], "metadatas": []}
from langchain_core.documents import Document as LCDoc

bm25_docs = [
    LCDoc(page_content=txt, metadata=meta)
    for txt, meta in zip(all_docs["documents"], all_docs["metadatas"])
    if txt and txt.strip()
]

bm25_retriever = BM25Retriever.from_documents(bm25_docs, preprocess_func=zh_tokenize)
bm25_retriever.k = 48

dense_retriever = vectorstore.as_retriever(
    search_type="mmr",
    search_kwargs={"k": 10, "fetch_k": 40, "lambda_mult": 0.5},
)

base_ensemble = EnsembleRetriever(
    retrievers=[bm25_retriever, dense_retriever],
    weights=[0.6, 0.4],
)

# MultiQueryRetriever（用轻量模型做改写）
_mq_llm = ChatOpenAI(
    model="nvidia/nemotron-3-nano-30b-a3b:free",
    openai_api_key=OPENROUTER_API_KEY,
    openai_api_base=OPENROUTER_BASE_URL,
    temperature=0.2,
    timeout=10,
)
multi_query_retriever = MultiQueryRetriever.from_llm(
    retriever=base_ensemble,
    llm=_mq_llm,
    include_original=True,
)

ensemble_retriever = TopKRetriever(
    base_retriever=multi_query_retriever,
    k=TOP_K,
    max_tail_docs=2,
)

# LLM & Prompt
llm = ChatOpenAI(
    model=LLM_MODEL,
    openai_api_key=OPENROUTER_API_KEY,
    openai_api_base=OPENROUTER_BASE_URL,
    temperature=0.4,
)

RAG_PROMPT = PromptTemplate(
    template="""
你是一个严谨的西安美食知识助手，请严格基于参考内容回答。

回答规则：
1) 先直接回答问题，不要先写无关背景。
2) 若用户问"面食/面条/biangbiang面/臊子面"等，优先输出面条与面制主食。
3) 如果问"有多少种"，先给总数，再分条列出每一种及简要依据。
4) 若参考内容不足，请明确说明"参考内容不足以得出结论"。

【参考内容】
{context}

【用户问题】
{question}

【回答】
""",
    input_variables=["context", "question"],
)

qa_chain = RetrievalQA.from_chain_type(
    llm=llm,
    chain_type="stuff",
    retriever=ensemble_retriever,
    return_source_documents=True,
    chain_type_kwargs={"prompt": RAG_PROMPT},
)

print(f"✅ RAG 系统初始化完成 (数据库: {_db_label})")

# ─── FastAPI 应用 ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="西安美食 RAG API",
    description="基于 OCR 扫描版 PDF 构建的 RAG 问答系统，支持混合检索",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── 请求/响应模型 ────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500, description="用户问题")
    session_id: Optional[str] = Field(None, description="会话ID（可选，用于追踪）")

class SourceItem(BaseModel):
    file: str
    page: Any

class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceItem]
    db: str

class HealthResponse(BaseModel):
    status: str
    db: str
    chunks: int

# ─── 路由 ─────────────────────────────────────────────────────────────────────
@app.get("/health", response_model=HealthResponse)
async def health():
    return {
        "status": "ok",
        "db": _db_label,
        "chunks": vectorstore._collection.count(),
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="问题不能为空")

    try:
        result = qa_chain.invoke({"query": req.question})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG 推理失败: {str(e)}")

    sources = []
    seen = set()
    for doc in result.get("source_documents", []):
        file_path = doc.metadata.get("source", "")
        page      = doc.metadata.get("page", "?")
        file_name = os.path.basename(file_path) if file_path else "未知文档"
        key = f"{file_name}:{page}"
        if key not in seen:
            seen.add(key)
            sources.append(SourceItem(file=file_name, page=page))

    return ChatResponse(
        answer=result["result"],
        sources=sources,
        db=_db_label,
    )




