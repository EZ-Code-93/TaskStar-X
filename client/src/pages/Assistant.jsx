import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Assistant.module.css";

export default function Assistant({ user }) {
  const location = useLocation();
  const incomingMission = location.state?.mission || null;
  const incomingPrompt = location.state?.userPrompt || "";

  const [missions, setMissions] = useState([]);
  const [selectedMissionId, setSelectedMissionId] = useState(
    incomingMission ? String(incomingMission.id) : ""
  );
  const [promptInput, setPromptInput] = useState(incomingPrompt);
  const [responseOutput, setResponseOutput] = useState("");
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const autoTriggeredRef = useRef(false);

  // Load user's missions so they can also pick any mission directly from Assistant
  useEffect(() => {
    if (!user?.id) return;
    api
      .getMissions(user.id)
      .then((data) => {
        setMissions(data);
        if (!incomingMission && data.length > 0 && !selectedMissionId) {
          setSelectedMissionId(String(data[0].id));
        }
      })
      .catch((err) => console.error("Failed to load missions for assistant:", err));
  }, [user?.id]);

  // Automatically run analysis if navigated from TaskCard with a mission & question
  useEffect(() => {
    if (incomingMission && incomingPrompt && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      runAnalysis(incomingMission, incomingPrompt);
    }
  }, [incomingMission, incomingPrompt]);

  async function runAnalysis(missionObj, questionText) {
    setIsAnalyzing(true);
    setError("");
    setResponseOutput("");
    try {
      const data = await api.analyzeMission(missionObj, questionText);
      setResponseOutput(data.analysis);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const targetMission =
      missions.find((m) => String(m.id) === String(selectedMissionId)) || incomingMission;

    if (!targetMission || !promptInput.trim()) return;
    runAnalysis(targetMission, promptInput.trim());
  }

  const activeMission =
    missions.find((m) => String(m.id) === String(selectedMissionId)) || incomingMission;

  return (
    <div className={styles.layout}>
      {/* Left Column: Mission Selector & Query Console */}
      <RivetPanel title="Query Onboard Computer">
        <form onSubmit={handleSubmit} className={styles.form}>
          <div>
            <label className={styles.label}>Target Mission Directive</label>
            <select
              className={styles.select}
              value={selectedMissionId}
              onChange={(e) => setSelectedMissionId(e.target.value)}
              disabled={missions.length === 0 && !incomingMission}
            >
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.system_category}] {m.title}
                </option>
              ))}
              {missions.length === 0 && incomingMission && (
                <option value={incomingMission.id}>{incomingMission.title}</option>
              )}
            </select>
          </div>

          <div>
            <label className={styles.label}>Analysis Request / Tactical Question</label>
            <textarea
              className={`steel-input ${styles.textarea}`}
              placeholder="e.g., Break this mission down into 4 actionable objectives..."
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="steel-btn btn-orange"
            disabled={isAnalyzing || !activeMission}
          >
            {isAnalyzing ? "Processing Mainframe..." : "Transmit Query"}
          </button>
        </form>
      </RivetPanel>

      {/* Right Column: Mainframe Readout Screen */}
      <RivetPanel
        title="Onboard Computer • Tactical Readout"
        rightSlot={
          <Link to="/task" className={`steel-btn ${styles.headerLink}`}>
            Return to Missions
          </Link>
        }
      >
        {activeMission && (
          <div className={`recessed-box ${styles.briefingBox}`}>
            <span className={styles.briefingTag}>
              ACTIVE SUBJECT: {activeMission.system_category.toUpperCase()} •{" "}
              {activeMission.priority.toUpperCase()}
            </span>
            <strong>{activeMission.title}</strong>
          </div>
        )}

        <div className={`crt-screen ${styles.terminalOutput}`}>
          {isAnalyzing ? (
            "ESTABLISHING NEURAL MAINFRAME LINK... ANALYZING MISSION PARAMETERS..."
          ) : error ? (
            <span className={styles.errorText}>[ERROR] {error}</span>
          ) : responseOutput ? (
            responseOutput
          ) : (
            "ONBOARD COMPUTER STANDBY. SELECT A MISSION DIRECTIVE AND TRANSMIT YOUR QUERY."
          )}
        </div>
      </RivetPanel>
    </div>
  );
}