import styles from './MessageBubble.module.css';

export default function TypingIndicator() {
  return (
    <div className={`${styles.wrap} ${styles.bot}`}>
      <div className={styles.avatar}>🍜</div>
      <div className={`${styles.bubble} ${styles.bubbleBot}`} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '12px 12px' }}>
        <span className="dot-bounce" style={{ animationDelay: '0ms' }} />
        <span className="dot-bounce" style={{ animationDelay: '160ms' }} />
        <span className="dot-bounce" style={{ animationDelay: '320ms' }} />
      </div>
    </div>
  );
}
