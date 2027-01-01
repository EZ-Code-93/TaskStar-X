import { useEffect } from "react";
import { getBadgeByKey } from "../services/assetRegistry";
import RivetPanel from "./RivetPanel";
import styles from "../styles/BadgeUnlockModal.module.css";

// Badge Unlock Modal Component
export default function BadgeModal({ badge, remainingCount = 0, onDismiss }) {

  // Handle keyboard events for dismissing the modal
  useEffect(() => {
    if (!badge) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault(); // Stops Enter from also pressing the button behind the popup
        onDismiss();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [badge, onDismiss]);

  if (!badge) return null;
  // If no badge is provided, do not render the modal
  // Retrieve the catalog entry for the badge from the asset registry
  const catalogEntry = getBadgeByKey(badge);
  const title =
    catalogEntry?.label ||
    (typeof badge === "object" && (badge.name || badge.title || badge.badge_key || badge.key)) ||
    (typeof badge === "string" ? badge : "Commendation Earned");
  const description =
    (typeof badge === "object" && badge.description) ||
    (catalogEntry
      ? `Milestone reached: ${catalogEntry.label}.`
      : "New service badge logged to your personnel record.");
  const imageSrc =
    catalogEntry?.image || (typeof badge === "object" ? badge.image : null);

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-unlock-title"
      onClick={onDismiss}
    >
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <RivetPanel>
          <div className={styles.content}>
            <p className={styles.eyebrow}>Commendation Unlocked</p>
            {imageSrc && (
              <img className={styles.artwork} src={imageSrc} alt={title} />
            )}
            <h2 id="badge-unlock-title" className={styles.title}>
              {title}
            </h2>
            <p className={styles.description}>{description}</p>
            <p className={styles.reward}>+5 Fuel Cells</p>
            <button type="button" className={`steel-btn ${styles.button}`} onClick={onDismiss}>
              {remainingCount > 0 ? `Next Badge (${remainingCount} left)` : "Acknowledge"}
            </button>
          </div>
        </RivetPanel>
      </div>
    </div>
  );
}