import { useState } from "react";
import ProgressBar from "./ProgressBar";
import { SYSTEMS, PRIORITIES } from "../pages/Task";
import { useSound } from "./SoundContext";
import { cleanGithubLink, cleanIdeLink, isWebLink } from "../services/missionLinks";
import styles from "../styles/TaskCard.module.css";

// Formats a saved timestamp in the user's own timezone and date style
function formatCompletedAt(timestamp) {
  return new Date(timestamp).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Task Card Component for displaying mission details and objectives with editing and AI interaction capabilities
export default function TaskCard({
  mission,
  onToggleMission,
  onEditMission,
  onDeleteMission,
  onAddObjective,
  onToggleObjective,
  onDeleteObjective,
  onAskComputer,
}) {
  const [newObjTitle, setNewObjTitle] = useState("");
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  
  // Mission Edit State
  const [isEditingMission, setIsEditingMission] = useState(false);
  const [editTitle, setEditTitle] = useState(mission.title);
  const [editDesc, setEditDesc] = useState(mission.description || "");
  const [editSystem, setEditSystem] = useState(mission.system_category);
  const [editPriority, setEditPriority] = useState(mission.priority);
  const [editDueDate, setEditDueDate] = useState(mission.due_date || "");
  const [editGithub, setEditGithub] = useState(mission.github_url || "");
  const [editIde, setEditIde] = useState(mission.ide_url || "");
  const [editError, setEditError] = useState("");
  // Sound playback for mission completion
  const { playMissionComplete, playObjectiveComplete } = useSound();
 
  const objectives = mission.objectives || [];
  const completedCount = objectives.filter((o) => o.is_completed).length;
  const hasUnfinishedObjectives = objectives.some((o) => !o.is_completed);
  const progress =
    objectives.length > 0
      ? (completedCount / objectives.length) * 100
      : mission.is_completed
      ? 100
      : 0;
  const todayStr = new Date().toLocaleDateString("en-CA");
  const isOverdue = !mission.is_completed && mission.due_date && mission.due_date < todayStr;
  // function for updating mission details after editing and saving changes
  function handleSaveMissionEdit(e) {
    e.preventDefault();
    if (!editTitle.trim()) return;

    // Links are only kept on Technical missions
    const isTechnical = editSystem === "Technical";
    const github = cleanGithubLink(isTechnical ? editGithub : "");
    const ide = cleanIdeLink(isTechnical ? editIde : "");
    const linkError = github.error || ide.error;
    setEditError(linkError);
    if (linkError) return;

    onEditMission(mission.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      system_category: editSystem,
      priority: editPriority,
      due_date: editDueDate || null,
      github_url: github.value,
      ide_url: ide.value,
    });
    setEditGithub(github.value || "");
    setEditIde(ide.value || "");
    setIsEditingMission(false);
  }
  // function for adding a new objective to the mission
  function handleAddObj(e) {
    e.preventDefault();
    if (mission.is_completed || !newObjTitle.trim()) return;
    onAddObjective(mission.id, newObjTitle.trim());
    setNewObjTitle("");
  }

  // function for sending AI questions related to the mission
  function handleSendAi(e) {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    onAskComputer(mission, aiQuestion.trim());
  }

  return (
    <div className={`recessed-box ${styles.card}`}>
      {isEditingMission ? (
        <form onSubmit={handleSaveMissionEdit} className={styles.editForm}>
          <input
            className="steel-input"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
          />
          <input
            className="steel-input"
            placeholder="Briefing description..."
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
          />
          {editSystem === "Technical" && (
            <>
              <input
                className="steel-input"
                placeholder="GitHub link: https://github.com/user/repo"
                aria-label="GitHub link"
                maxLength={500}
                value={editGithub}
                onChange={(e) => setEditGithub(e.target.value)}
              />
              <input
                className="steel-input"
                placeholder="IDE link: folder path or vscode://file/..."
                aria-label="IDE link"
                maxLength={500}
                value={editIde}
                onChange={(e) => setEditIde(e.target.value)}
              />
            </>
          )}
          {editError && (
            <p className={styles.editError} role="alert">
              {editError}
            </p>
          )}
          <div className={styles.editRow}>
            <select
              className="steel-input"
              value={editSystem}
              onChange={(e) => setEditSystem(e.target.value)}
            >
              {SYSTEMS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              className="steel-input"
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <input
              type="date"
              className="steel-input"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
            />
            <button type="submit" className="steel-btn btn-orange">
              Save
            </button>
            <button
              type="button"
              className="steel-btn"
              onClick={() => setIsEditingMission(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.topRow}>
          <div>
            <div className={styles.metaRow}>
              <span className={styles.badgeTag}>
                {mission.system_category} • {mission.priority}
              </span>
              {mission.due_date && (
                <span className={`${styles.deadlineTag} ${isOverdue ? styles.overdueTag : ""}`}>
                  {isOverdue ? `OVERDUE: ${mission.due_date}` : `DEADLINE: ${mission.due_date}`}
                </span>
              )}
            </div>
            <h3 className={`${styles.title} ${mission.is_completed ? styles.completedText : ""}`}>
              {mission.title}
            </h3>
            {mission.description && <p className={styles.description}>{mission.description}</p>}
            {mission.system_category === "Technical" && (mission.github_url || mission.ide_url) && (
              <div className={styles.linkRow}>
                {mission.github_url && (
                  <a
                    className={styles.missionLink}
                    href={mission.github_url}
                    title={mission.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub Repo ↗
                  </a>
                )}
                {mission.ide_url && (
                  <a
                    className={styles.missionLink}
                    href={mission.ide_url}
                    title={mission.ide_url}
                    // Editor links open an app, so a new tab would be left blank
                    target={isWebLink(mission.ide_url) ? "_blank" : undefined}
                    rel="noopener noreferrer"
                  >
                    Open in IDE ↗
                  </a>
                )}
              </div>
            )}
            {mission.completed_at && (
              <p className={styles.completedAt}>
                Completed on: {formatCompletedAt(mission.completed_at)}
              </p>
            )}
          </div>

          <div className={styles.headerActions}>
            {!mission.is_completed && (
              <button
                type="button"
                className="steel-btn"
                onClick={() => setIsEditingMission(true)}
              >
                Edit
              </button>
            )}
            <button
              type="button"
              className="steel-btn"
              onClick={() => {
                if (!mission.is_completed && !hasUnfinishedObjectives) {
                  playMissionComplete();
                }
                onToggleMission(mission);
              }}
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
        </div>
      )}

      <ProgressBar percentage={progress} />

      {/* Subtasks / Objectives */}
      <ul className={styles.objectivesList}>
        {objectives.map((obj) => (
          <li key={obj.id} className={styles.objectiveItem}>
            <label className={styles.objectiveLabel}>
              <input
                type="checkbox"
                checked={obj.is_completed}
                disabled={mission.is_completed}
                onChange={() => {
                  // Only play when checking the box, not when unchecking it
                  if (!obj.is_completed) playObjectiveComplete();
                  onToggleObjective(obj);
                }}
              />
              <span className={obj.is_completed ? styles.completedText : ""}>{obj.title}</span>
            </label>
            {!mission.is_completed && (
              <button
                className={`steel-btn ${styles.deleteBtn}`}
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
        <form onSubmit={handleAddObj} className={styles.editForm}>
          <div className={styles.editFormInputAndButton}>
            <input
              className="steel-input"
              placeholder="Add new objective (+0.5 fuel)..."
              value={newObjTitle}
              onChange={(e) => setNewObjTitle(e.target.value)}
            />
            <button type="submit" className="steel-btn">
              + Add
            </button>
          </div>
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