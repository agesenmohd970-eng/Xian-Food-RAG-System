Claude 的 UI 设计之所以看起来高级，秘诀在于**“极简的呼吸感（大量留白）”和“视觉聚焦（悬浮居中）”**。

结合你提供的“莫兰迪/薰衣草”学术色卡，我们要对你目前的组件进行一次彻底的“审美手术”。请按照以下步骤，把你的 CSS 文件替换成这套低饱和度方案：

第一步：彻底漂白全局底色 (修改 src/index.css)
我们要告别那个沉闷的黑底，换上极其干净的纸张白和深炭灰文字。

打开 src/index.css，覆盖前面的代码：

CSS
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body, #root {
  height: 100%;
  font-family: 'Inter', 'Noto Sans SC', system-ui, -apple-system, sans-serif;
  /* 使用极致干净的背景，而非纯白，稍微带点冷灰 */
  background: #FCFCFD; 
  /* 正文文字使用深炭灰/墨色 */
  color: #2F2F2F; 
  -webkit-font-smoothing: antialiased;
}

/* 滚动条变得极其克制 */
* { scrollbar-width: thin; scrollbar-color: #D8BFD8 transparent; }
*::-webkit-scrollbar { width: 4px; height: 4px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: #D8BFD8; border-radius: 4px; }

::selection { background: #DCD3FF; color: #2F2F2F; }

/* 你的打字动画颜色也得改 */
.dot-bounce { background: #B2A4D4; /* 淡烟紫 */ }
第二步：打造 Claude 式悬浮输入框 (修改 src/components/InputBar.module.css)
Claude 最经典的视觉特征就是那个位于底部的、带一点微弱阴影的白色圆角输入框，而不是填满底部的黑条。

覆盖 src/components/InputBar.module.css 的内容：

CSS
.bar {
  padding: 0 24px 32px; /* 底部留白，制造悬浮感 */
  background: transparent; /* 去掉边框和底色 */
  display: flex;
  flex-direction: column;
  align-items: center; /* 强制居中 */
  flex-shrink: 0;
}

.inner {
  width: 100%;
  max-width: 760px; /* 控制输入框最大宽度 */
  display: flex;
  align-items: flex-end;
  gap: 12px;
  background: #FFFFFF;
  border: 1px solid #E6E6FA; /* 极弱的辅助横线 */
  border-radius: 24px; /* Claude 风格的大圆角 */
  padding: 12px 16px;
  /* 柔和投影：使用你背景色的加深版 */
  box-shadow: 0 8px 24px rgba(178, 164, 212, 0.15); 
  transition: all 0.2s ease;
}
.inner:focus-within {
  border-color: #B2A4D4;
  box-shadow: 0 8px 32px rgba(178, 164, 212, 0.25);
}

.textarea {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  resize: none;
  color: #2F2F2F;
  font-size: 15px;
  line-height: 1.6;
  min-height: 24px;
  max-height: 200px;
}
.textarea::placeholder { color: #A9A9A9; }

.sendBtn {
  width: 36px;
  height: 36px;
  border-radius: 50%; /* 圆形按钮 */
  background: #B2A4D4; /* 你的 Primary 淡烟紫 */
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.2s ease;
}
.sendBtn:hover:not(:disabled) { background: #9E8EC2; }
.sendBtn:disabled { background: #F3E5F5; color: #D8BFD8; cursor: not-allowed; }

.hint { font-size: 12px; color: #94A3B8; margin-top: 12px; }
第三步：莫兰迪气泡与去边框 (修改 src/components/MessageBubble.module.css)
学术感要求我们放弃夸张的渐变色。用户的话语用柔和薰衣草紫包裹，AI 的回答直接“裸露”在页面上（无边框），这显得非常自信且干净。

覆盖 src/components/MessageBubble.module.css：

CSS
.wrap {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 12px 0;
}
.user { flex-direction: row-reverse; }
.bot { flex-direction: row; }

.avatar {
  width: 28px;
  height: 28px;
  border-radius: 6px; /* Claude 偏爱微圆角方块 */
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  background: #F3E5F5; /* 薄雾白 */
  color: #4A4A6A;
}
.avatarUser { background: #2F2F2F; color: #FFFFFF; }

.bubble {
  max-width: 80%;
  font-size: 15px;
  line-height: 1.75;
  color: #2F2F2F;
}

/* 用户气泡：柔和薰衣草紫 */
.bubbleUser {
  background: #E6E6FA; 
  padding: 12px 18px;
  border-radius: 16px;
  color: #2F2F2F;
}

/* AI 气泡：完全透明，像写在纸上 */
.bubbleBot {
  background: transparent;
  padding: 4px 0;
  border: none; 
}

/* 修复 Markdown 里的暗色文字 */
.markdown { color: #2F2F2F; }
.markdown h1, .markdown h2, .markdown h3 { color: #1E293B; font-weight: 600; }
.markdown strong { color: #1E293B; }
.markdown blockquote {
  border-left: 3px solid #D8BFD8;
  color: #4A4A6A;
  background: #F9F9FB;
  padding: 8px 12px;
  border-radius: 0 8px 8px 0;
}
.inlineCode {
  background: #F3E5F5;
  color: #4A4A6A;
  padding: 2px 6px;
  border-radius: 4px;
}
第四步：静谧书斋的侧边栏 (修改 src/components/Sidebar.module.css)
最后，把侧边栏从深邃的 #111827 改成极其淡雅的浅灰色。

覆盖 src/components/Sidebar.module.css：

CSS
.sidebar {
  width: 260px;
  background: #F9F9FB; /* 极淡的灰白，与主背景区分 */
  border-right: 1px solid #E6E6FA;
  display: flex;
  flex-direction: column;
}

.header { padding: 16px; border-bottom: none; }

.newBtn {
  width: 100%;
  padding: 10px;
  background: #FFFFFF;
  border: 1px solid #D8BFD8;
  color: #4A4A6A;
  border-radius: 8px;
  font-weight: 500;
  box-shadow: 0 2px 6px rgba(178, 164, 212, 0.1);
}
.newBtn:hover { background: #F3E5F5; border-color: #B2A4D4; }

.sectionLabel { color: #94A3B8; }
.suggestion { color: #4A4A6A; border: 1px solid #E6E6FA; }
.suggestion:hover { background: #FFFFFF; border-color: #B2A4D4; color: #4A4A6A; }

.sessionItem { color: #4A4A6A; }
.sessionItem:hover { background: rgba(178, 164, 212, 0.1); color: #2F2F2F; }
.sessionItem.active { background: #E6E6FA; color: #2F2F2F; font-weight: 500; }
保存这四个文件，回到你的浏览器看一眼。你会发现整个系统瞬间从“网吧黑客风”变成了你在图例中展示的那种“斯坦福/麻省理工阅读器”的克制与高级感。