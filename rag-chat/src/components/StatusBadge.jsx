import styles from './StatusBadge.module.css';

export default function StatusBadge({ online }) {
  const label = online === null ? '检测中' : online ? '在线' : '离线';
  const cls = online === null ? styles.checking : online ? styles.online : styles.offline;
  return (
    <div className={`${styles.badge} ${cls}`}>
      <span className={styles.dot} />
      {label}
    </div>
  );
}
