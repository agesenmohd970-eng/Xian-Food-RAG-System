import { useState, useCallback } from 'react';
import { sendChat } from '../api/chat';

const STORAGE_KEY = 'rag_chat_sessions';

function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function useChat() {
  const [sessions, setSessions] = useState(loadSessions);
  const [activeId, setActiveId] = useState(() => {
    const s = loadSessions();
    return s.length ? s[0].id : null;
  });
  const [loading, setLoading] = useState(false);
  const [sources, setSources] = useState([]);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const activeSession = sessions.find(s => s.id === activeId);
  const messages = activeSession?.messages || [];

  const newSession = useCallback(() => {
    const id = Date.now().toString();
    setSessions(prev => {
      const updated = [{ id, title: '新对话', messages: [] }, ...prev];
      saveSessions(updated);
      return updated;
    });
    setActiveId(id);
    setSources([]);
    setSourcesOpen(false);
  }, []);

  const selectSession = useCallback((id) => {
    setActiveId(id);
    setSources([]);
    setSourcesOpen(false);
  }, []);

  const deleteSession = useCallback((id) => {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== id);
      saveSessions(updated);
      if (activeId === id) {
        setActiveId(updated.length ? updated[0].id : null);
      }
      return updated;
    });
  }, [activeId]);

  const send = useCallback(async (question) => {
    if (!question.trim() || loading) return;

    // Ensure there's an active session
    let sid = activeId;
    if (!sid) {
      sid = Date.now().toString();
      setSessions(prev => {
        const updated = [{ id: sid, title: question.slice(0, 20), messages: [] }, ...prev];
        saveSessions(updated);
        return updated;
      });
      setActiveId(sid);
    }

    const userMsg = { role: 'user', content: question, id: Date.now() };        
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id !== sid) return s;
        const newMsgs = [...s.messages, userMsg];
        const title = s.messages.length === 0 ? question.slice(0, 24) : s.title;
        return { ...s, messages: newMsgs, title };
      });
      saveSessions(updated);
      return updated;
    });

    setLoading(true);
    setSources([]);
    setSourcesOpen(false);

    try {
      const data = await sendChat(question);
      const botMsg = { role: 'assistant', content: data.answer, id: Date.now() + 1 };
      setSessions(prev => {
        const updated = prev.map(s => {
          if (s.id !== sid) return s;
          return { ...s, messages: [...s.messages, botMsg] };
        });
        saveSessions(updated);
        return updated;
      });
      if (data.sources?.length) {
        setSources(data.sources);
        setSourcesOpen(true);
      }
    } catch (err) {
      const errMsg = {
        role: 'assistant',
        content: `⚠️ 请求失败：${err.message}\n\n请确认后端已启动：\`cd backend && uvicorn app:app --reload --port 8001\``,                                                                       
        id: Date.now() + 1,
        error: true,
      };
      setSessions(prev => {
        const updated = prev.map(s =>
          s.id === sid ? { ...s, messages: [...s.messages, errMsg] } : s        
        );
        saveSessions(updated);
        return updated;
      });
    } finally {
      setLoading(false);
    }
  }, [activeId, loading]);

  return {
    sessions, messages, activeId, loading,
    sources, sourcesOpen, setSourcesOpen,
    newSession, selectSession, deleteSession, send,
  };
}

