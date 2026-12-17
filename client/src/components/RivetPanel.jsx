import styles from "../styles/RivetPanel.module.css";

// Rivet Panel Component for displaying content within a decorative panel with rivets
export default function RivetPanel({ title, rightSlot, children, className = "" }) {
  return (
    <section className={`${styles.panel} ${className}`}>
      <span className={`${styles.rivet} ${styles.topLeft}`} />
      <span className={`${styles.rivet} ${styles.topRight}`} />
      <span className={`${styles.rivet} ${styles.bottomLeft}`} />
      <span className={`${styles.rivet} ${styles.bottomRight}`} />

      {title && (
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {rightSlot && <div>{rightSlot}</div>}
        </div>
      )}

      {children}
    </section>
  );
}