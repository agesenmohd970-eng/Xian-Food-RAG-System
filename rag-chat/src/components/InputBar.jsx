import { useRef, useEffect, useState } from 'react';
import styles from './InputBar.module.css';

export default function InputBar({ onSend, loading }) {
  const [value, setValue] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!loading) textareaRef.current?.focus();
  }, [loading]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const submit = () => {
    const q = value.trim();
    if (!q || loading) return;
    onSend(q);
    setValue('');
    textareaRef.current.style.height = 'auto';
  };

  return (
    <div className={styles.bar}>
      <div className={styles.inner}>
        <textarea
          ref={textareaRef}
          className={styles.textarea}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="向西安美食助手提问... (Enter发送，Shift+Enter换行)"
          rows={1}
          disabled={loading}
        />
        <button
          className={`${styles.sendBtn} ${loading ? styles.loading : ''}`}
          onClick={submit}
          disabled={!value.trim() || loading}
          title="发送"
        >
          {loading ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" opacity="0.25"/>
              <path d="M12 2a10 10 0 0 1 10 10" className={styles.spinner}/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/>
            </svg>
          )}
        </button>
      </div>
      <p className={styles.hint}>AI 回答基于 RAG 检索，内容仅供参考</p>
    </div>
  );
}
