import styles from "../styles/ProgressBar.module.css";

// Progress Bar Component for displaying task completion status
export default function ProgressBar({ percentage = 0 }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));
  const statusClass = clamped === 100 ? styles.complete : styles.amber;

  return (
    <div className={`${styles.wrapper} ${statusClass}`}>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${clamped}%` }}>
          <span className={styles.bulb} />
        </div>
      </div>
      <span className={styles.readout}>{clamped}%</span>
    </div>
  );
}