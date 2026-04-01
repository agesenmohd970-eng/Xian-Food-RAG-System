import { useState } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import InputBar from './components/InputBar';
import SourcesDrawer from './components/SourcesDrawer';
import StatusBadge from './components/StatusBadge';
import { useChat } from './hooks/useChat';
import { useHealth } from './hooks/useHealth';
import './App.css';

export default function App() {
  const online = useHealth();
  const {
    sessions, messages, activeId, loading,
    sources, sourcesOpen, setSourcesOpen,
    newSession, selectSession, deleteSession, send,
  } = useChat();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Allow sidebar quick-question to pre-fill and send
  const handleSidebarSelect = (id, question) => {
    if (id) {
      selectSession(id);
    }
    if (question) {
      send(question);
    }
  };

  return (
    <div className="app-root">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`sidebar-wrap ${sidebarOpen ? 'open' : 'closed'}`}>
        <Sidebar
          sessions={sessions}
          activeId={activeId}
          onNew={newSession}
          onSelect={handleSidebarSelect}
          onDelete={deleteSession}
        />
      </div>

      {/* Main content */}
      <div className="main-wrap">
        {/* Top bar */}
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(v => !v)} title="切换侧边栏">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <div className="brand">
            <span className="brand-icon">🍜</span>
            <span className="brand-name">西安美食 RAG 助手</span>
          </div>
          <div className="topbar-right">
            <StatusBadge online={online} />
            {sources.length > 0 && (
              <button
                className="sources-toggle"
                onClick={() => setSourcesOpen(v => !v)}
                title="查看来源"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                来源 ({sources.length})
              </button>
            )}
          </div>
        </header>

        {/* Chat */}
        <ChatArea messages={messages} loading={loading} onSend={send} />

        {/* Input */}
        <InputBar onSend={send} loading={loading} />
      </div>

      {/* Sources drawer */}
      <SourcesDrawer sources={sources} open={sourcesOpen} onClose={() => setSourcesOpen(false)} />
    </div>
  );
}
