import { useState } from "react";
import ProgressBar from "./ProgressBar";
import styles from "../styles/TaskCard.module.css";

export default function TaskCard({
  mission,
  onToggleMission,
  onDeleteMission,
  onAddObjective,
  onToggleObjective,
  onDeleteObjective,
  onAskComputer,
}) {
  const [newObjTitle, setNewObjTitle] = useState("");
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");

  const objectives = mission.objectives || [];
  const completedCount = objectives.filter((o) => o.is_completed).length;
  const hasUnfinishedObjectives = objectives.some((o) => !o.is_completed);
  const progress =
    objectives.length > 0
      ? (completedCount / objectives.length) * 100
      : mission.is_completed
      ? 100
      : 0;

  function handleAddObj(e) {
    e.preventDefault();
    if (mission.is_completed || !newObjTitle.trim()) return;
    onAddObjective(mission.id, newObjTitle.trim());
    setNewObjTitle("");
  }

  function handleSendAi(e) {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    onAskComputer(mission, aiQuestion.trim());
  }

  return (
    <div className={`recessed-box ${styles.card}`}>
      <div className={styles.topRow}>
        <div>
          <span className={styles.badgeTag}>
            {mission.system_category} • {mission.priority}
          </span>
          <h3 className={`${styles.title} ${mission.is_completed ? styles.completedText : ""}`}>
            {mission.title}
          </h3>
          {mission.description && <p className={styles.description}>{mission.description}</p>}
        </div>

        <button
          type="button"
              className="steel-btn"
              onClick={() => onToggleMission(mission)}
              disabled={mission.is_completed || hasUnfinishedObjectives}
              title={
                hasUnfinishedObjectives
                  ? "Complete all objectives before finalizing this mission"
                  : ""
              }
            >
              {mission.is_completed
                ? "Completed (+2.5)"
                : hasUnfinishedObjectives
                ? "Objectives Pending"
                : "Complete Mission"}
        </button>
      </div>

      <ProgressBar percentage={progress} />

      {/* Subtasks / Objectives */}
      <ul className={styles.objectivesList}>
        {objectives.map((obj) => (
          <li key={obj.id} className={styles.objectiveItem}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={obj.is_completed}
                onChange={() => onToggleObjective(obj)}
              />
              <span className={obj.is_completed ? styles.completedText : ""}>{obj.title}</span>
            </label>
            {!mission.is_completed && (
              <button
                className="steel-btn"
                style={{ padding: "2px 8px", fontSize: "0.75rem" }}
                onClick={() => onDeleteObjective(mission.id, obj.id)}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>

      {/* Add Objective Inline Form */}
      {!mission.is_completed && (
        <form onSubmit={handleAddObj} style={{ display: "flex", gap: "8px" }}>
          <input
            className="steel-input"
            placeholder="Add new objective (+0.5 fuel)..."
            value={newObjTitle}
            onChange={(e) => setNewObjTitle(e.target.value)}
          />
          <button type="submit" className="steel-btn">
            + Add
          </button>
        </form>
      )}
    
      {/* Footer Controls */}
      <div className={styles.actionsRow}>
        <button
          type="button"
          className="steel-btn"
          onClick={() => setShowAiPrompt((prev) => !prev)}
        >
          {showAiPrompt ? "Close Onboard Computer" : "Ask Onboard Computer for Mission Analysis"}
        </button>

        <button
          type="button"
          className="steel-btn"
          onClick={() => onDeleteMission(mission.id)}
        >
          Abort Mission
        </button>
      </div>

      {showAiPrompt && (
        <form onSubmit={handleSendAi} className={styles.aiBox}>
          <input
            className="steel-input"
            placeholder="Ask Onboard Computer about this mission..."
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
          />
          <button type="submit" className="steel-btn">
            Send
          </button>
        </form>
      )}
    </div>
  );
}