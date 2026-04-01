import styles from './Sidebar.module.css';

const SUGGESTED = [
  '西安有哪些特色美食？',
  '西安有哪些著名面食？',
  '西安的甜品店有哪些？',
  '西安烤肉怎么样？',
];

export default function Sidebar({ sessions, activeId, onNew, onSelect, onDelete }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <button className={styles.newBtn} onClick={onNew}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          新对话
        </button>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>快捷提问</p>
        <div className={styles.suggestions}>
          {SUGGESTED.map(q => (
            <button key={q} className={styles.suggestion} onClick={() => onSelect && onSelect(null, q)}>
              <span className={styles.suggestIcon}>💡</span>
              <span className={styles.suggestText}>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {sessions.length > 0 && (
        <div className={styles.section}>
          <p className={styles.sectionLabel}>历史记录</p>
          <div className={styles.sessionList}>
            {sessions.map(s => (
              <div
                key={s.id}
                className={`${styles.sessionItem} ${s.id === activeId ? styles.active : ''}`}
                onClick={() => onSelect(s.id)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={styles.icon}>
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span className={styles.sessionTitle}>{s.title || '无标题'}</span>
                <button
                  className={styles.delBtn}
                  onClick={e => { e.stopPropagation(); onDelete(s.id); }}
                  title="删除"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
