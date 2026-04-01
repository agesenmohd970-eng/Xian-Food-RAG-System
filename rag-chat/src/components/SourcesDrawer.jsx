import styles from './SourcesDrawer.module.css';

export default function SourcesDrawer({ sources, open, onClose }) {
  return (
    <>
      {open && <div className={styles.overlay} onClick={onClose} />}
      <div className={`${styles.drawer} ${open ? styles.open : ''}`}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            参考来源
          </h3>
          <button className={styles.closeBtn} onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className={styles.body}>
          {sources.length === 0 ? (
            <p className={styles.empty}>暂无来源信息</p>
          ) : (
            sources.map((src, i) => {
              const fileName = src.file?.split(/[/\\]/).pop() || '未知文件';
              return (
                <div key={i} className={styles.item}>
                  <div className={styles.num}>{i + 1}</div>
                  <div className={styles.info}>
                    <p className={styles.file}>{fileName}</p>
                    {src.page != null && (
                      <p className={styles.page}>第 {src.page + 1} 页</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className={styles.footer}>
          <span>共 {sources.length} 个来源片段</span>
        </div>
      </div>
    </>
  );
}
