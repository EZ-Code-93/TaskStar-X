import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { api } from "../services/localApi";
import { useSavedFilter } from "../services/filterHelpers";
import { cleanGithubLink, cleanIdeLink } from "../services/missionLinks";
import RivetPanel from "../components/RivetPanel";
import TaskCard from "../components/TaskCard";
import styles from "../styles/Task.module.css";

// Available system categories for missions
export const SYSTEMS = ["General", "Technical", "Rations", "Life Support", "Treasury", "Maintenance"];
// Available priority levels for missions
export const PRIORITIES = ["Low", "Normal", "High", "Critical"];
// Available mission status filters
export const STATUS_FILTERS = ["ALL", "ACTIVE", "COMPLETED"];

// Task Page Component for managing missions and objectives
// Supports creating, editing, completing, and deleting missions
// Integrates with the user's session to track rewards and mission status
export default function Task({ user, setUser }) {
  const navigate = useNavigate();
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useSavedFilter(user.id, "status", STATUS_FILTERS, "ALL");
  const [systemFilter, setSystemFilter] = useSavedFilter(user.id, "system", ["ALL", ...SYSTEMS], "ALL");
  const [rewardBanner, setRewardBanner] = useState("");

  // New Mission Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [systemCategory, setSystemCategory] = useState("General");
  const [priority, setPriority] = useState("Normal");
  const [dueDate, setDueDate] = useState(""); 
  // Only used by Technical missions
  const [githubUrl, setGithubUrl] = useState("");
  const [ideUrl, setIdeUrl] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    api
      .getMissions(user.id)
      .then((data) => setMissions(data))
      .catch((err) => console.error("Error loading missions:", err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  // Function for displaying temporary reward notifications to the user
  // Shows a message banner for a short duration
  function triggerRewardNotice(message) {
    setRewardBanner(message);
    setTimeout(() => setRewardBanner(""), 4500);
  }

  // --- Mission CRUD ---
  // Function for handling mission creation
  // Validates input and updates the mission list with the new mission
  async function handleCreateMission(e) {
    e.preventDefault();
    if (!title.trim()) return;

    const isTechnical = systemCategory === "Technical";
    const github = cleanGithubLink(isTechnical ? githubUrl : "");
    const ide = cleanIdeLink(isTechnical ? ideUrl : "");
    const linkError = github.error || ide.error;
    setFormError(linkError);
    if (linkError) return;

    try {
      const created = await api.createMission({
        title: title.trim(),
        description: description.trim(),
        system_category: systemCategory,
        priority,
        due_date: dueDate || null,
        github_url: github.value,
        ide_url: ide.value,
        user_id: user.id,
      });
      setMissions((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setSystemCategory("General");
      setPriority("Normal");
      setDueDate("");
      setGithubUrl("");
      setIdeUrl("");
    } catch (err) {
      console.error("Create mission failed:", err);
      setFormError("Mission could not be logged. Check your entries and try again.");
    }
  }

  // Function for handling mission edits
  // Updates the mission with the provided changes and refreshes the mission list
  async function handleEditMission(missionId, updates) {
    try {
      const res = await api.updateMission(missionId, updates);
      setMissions((prev) => prev.map((m) => (m.id === missionId ? res.mission : m)));
    } catch (err) {
      console.error("Edit mission failed:", err);
    }
  }

  // Function for toggling mission completion status
  // Updates the mission and rewards the user if applicable
  async function handleToggleMission(mission) {
    try {
      const res = await api.updateMission(mission.id, { is_completed: !mission.is_completed });
      setMissions((prev) => prev.map((m) => (m.id === mission.id ? res.mission : m)));
      if (res.user) {
        const gained = res.user.current_fuel - user.current_fuel;
        setUser(res.user);
        if (gained > 0) {
          triggerRewardNotice(`MISSION COMPLETE: +${gained.toFixed(1)} FUEL CELLS CREDITED`);
        }
      }
    } catch (err) {
      console.error("Update mission failed:", err);
    }
  }

  // Function for handling mission deletion
  // Removes the mission from the list and updates the backend accordingly
  async function handleDeleteMission(missionId) {
    try {
      await api.deleteMission(missionId);
      setMissions((prev) => prev.filter((m) => m.id !== missionId));
    } catch (err) {
      console.error("Delete mission failed:", err);
    }
  }

  // --- Objective (Subtask) CRUD ---
  // Function for adding a new objective to a mission
  // Updates the mission with the new objective and refreshes the mission list
  async function handleAddObjective(missionId, objTitle) {
    try {
      const createdObj = await api.createObjective({
        title: objTitle,
        mission_id: missionId,
      });
      setMissions((prev) =>
        prev.map((m) =>
          m.id === missionId ? { ...m, objectives: [...(m.objectives || []), createdObj] } : m
        )
      );
    } catch (err) {
      console.error("Add objective failed:", err);
    }
  }

  // Function for toggling objective completion status
  // Updates the objective and rewards the user if applicable
  async function handleToggleObjective(objective) {
    try {
      const res = await api.updateObjective(objective.id, {
        is_completed: !objective.is_completed,
      });
      setMissions((prev) =>
        prev.map((m) =>
          m.id === objective.mission_id
            ? {
                ...m,
                objectives: m.objectives.map((o) =>
                  o.id === objective.id ? res.objective : o
                ),
              }
            : m
        )
      );
      if (res.user) {
        const gained = res.user.current_fuel - user.current_fuel;
        setUser(res.user);
        if (gained > 0) {
          triggerRewardNotice(`OBJECTIVE LOGGED: +${gained.toFixed(1)} FUEL CELLS CREDITED`);
        }
      }
    } catch (err) {
      console.error("Toggle objective failed:", err);
    }
  }

  // Function for handling objective deletion
  // Removes the objective from the mission and updates the backend accordingly
  async function handleDeleteObjective(missionId, objectiveId) {
    try {
      await api.deleteObjective(objectiveId);
      setMissions((prev) =>
        prev.map((m) =>
          m.id === missionId
            ? { ...m, objectives: m.objectives.filter((o) => o.id !== objectiveId) }
            : m
        )
      );
    } catch (err) {
      console.error("Delete objective failed:", err);
    }
  }

  // --- Forward Mission + Prompt to Onboard Computer (Assistant.jsx) ---
  function handleAskComputer(mission, userPrompt) {
    navigate("/assistant", {
      state: { mission, userPrompt },
    });
  }

  // Filter missions based on status and system category
  // Returns only the missions that match the current filters
  const filteredMissions = missions.filter((m) => {
    if (statusFilter === "ACTIVE" && m.is_completed) return false;
    if (statusFilter === "COMPLETED" && !m.is_completed) return false;
    if (systemFilter !== "ALL" && m.system_category !== systemFilter) return false;
    return true;
  });

  return (
    <div>
      {rewardBanner && (
        <div className={`crt-screen ${styles.toastBanner}`}>
          <span>⚡ {rewardBanner}</span>
          <button
            className={`steel-btn ${styles.toastButton}`}
            onClick={() => setRewardBanner("")}
          >
            BACK
          </button>
        </div>
      )}

      <div className={styles.layout}>
        {/* Left Column: New Mission Form & Console Filters */}
        <div className={styles.sidebar}>
          <RivetPanel title="Issue New Directive">
            <form onSubmit={handleCreateMission} className={styles.form}>
              <div>
                <label className={styles.label}>Mission Designation</label>
                <input
                  className="steel-input"
                  placeholder="e.g., Align Ion Thrusters"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={styles.label}>Briefing Parameters</label>
                <textarea
                  className={`steel-input ${styles.textarea}`}
                  placeholder="Optional mission details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className={styles.label}>Ship System</label>
                <select
                  className={styles.select}
                  value={systemCategory}
                  onChange={(e) => setSystemCategory(e.target.value)}
                >
                  {SYSTEMS.map((sys) => (
                    <option key={sys} value={sys}>
                      {sys}
                    </option>
                  ))}
                </select>
              </div>

              {systemCategory === "Technical" && (
                <>
                  <div>
                    <label className={styles.label} htmlFor="mission-github">GitHub Link (Optional)</label>
                    <input
                      id="mission-github"
                      className="steel-input"
                      placeholder="https://github.com/user/repo"
                      maxLength={500}
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="mission-ide">IDE Link (Optional)</label>
                    <input
                      id="mission-ide"
                      className="steel-input"
                      placeholder="Folder path or vscode://file/..."
                      maxLength={500}
                      value={ideUrl}
                      onChange={(e) => setIdeUrl(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div>
                <label className={styles.label}>Priority Level</label>
                <select
                  className={styles.select}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={styles.label}>Target Deadline (Optional)</label>
                <input
                  type="date"
                  className="steel-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              {formError && (
                <p className={styles.formError} role="alert">
                  {formError}
                </p>
              )}

              <button type="submit" className="steel-btn btn-orange">
                Log Mission
              </button>
            </form>
          </RivetPanel>

          <RivetPanel title="Console Filters">
            <div className={styles.filterSection}>
              <div>
                <label className={styles.label}>Directive Status</label>
                <div className={styles.filterGroup}>
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`steel-btn ${styles.filterBtn} ${
                        statusFilter === status ? "btn-orange" : ""
                      }`}
                      onClick={() => setStatusFilter(status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={styles.label}>Ship System</label>
                <select
                  className={styles.select}
                  value={systemFilter}
                  onChange={(e) => setSystemFilter(e.target.value)}
                >
                  <option value="ALL">All Ship Systems</option>
                  {SYSTEMS.map((sys) => (
                    <option key={sys} value={sys}>
                      {sys}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </RivetPanel>
        </div>

        {/* Right Column: Active & Completed Missions */}
        <RivetPanel title={`Mission Control Bay (${filteredMissions.length})`}>
          {loading ? (
            <div className="crt-screen">RETRIEVING DIRECTIVES FROM MAINFRAME...</div>
          ) : filteredMissions.length === 0 ? (
            <div className="crt-screen">
              NO DIRECTIVES MATCH CURRENT CONSOLE FILTERS.
            </div>
          ) : (
            <div className={styles.missionFeed}>
              {filteredMissions.map((mission) => (
                <TaskCard
                  key={mission.id}
                  mission={mission}
                  onToggleMission={handleToggleMission}
                  onEditMission={handleEditMission}
                  onDeleteMission={handleDeleteMission}
                  onAddObjective={handleAddObjective}
                  onToggleObjective={handleToggleObjective}
                  onDeleteObjective={handleDeleteObjective}
                  onAskComputer={handleAskComputer}
                />
              ))}
            </div>
          )}
        </RivetPanel>
      </div>
    </div>
  );
}
