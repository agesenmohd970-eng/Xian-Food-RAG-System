import { useRef, useEffect } from 'react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import styles from './ChatArea.module.css';

const WELCOME_QUESTIONS = [
  '西安有哪些特色美食？',
  '西安最著名的面食是什么？',
  '推荐几家西安甜品店',
  '西安烤肉文化如何？',
];

export default function ChatArea({ messages, loading, onSend }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (messages.length === 0) {
    return (
      <div className={styles.area}>
        <div className={styles.welcome}>
          <div className={styles.logo}>🍜</div>
          <h1 className={styles.title}>西安美食问答助手</h1>
          <p className={styles.subtitle}>基于 RAG 智能检索，深度解析西安饮食文化</p>
          <div className={styles.grid}>
            {WELCOME_QUESTIONS.map(q => (
              <button key={q} className={styles.card} onClick={() => onSend(q)}>
                <span className={styles.cardIcon}>🔍</span>
                <span>{q}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.area}>
      <div className={styles.inner}>
        {messages.map(msg => (
          <MessageBubble key={msg.id} role={msg.role} content={msg.content} error={msg.error} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
