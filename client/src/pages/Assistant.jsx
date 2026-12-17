import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Assistant.module.css";

// Key names for storing thread and selected mission in session storage
const THREAD_KEY = "taskstar_assistant_thread";
const MISSION_KEY = "taskstar_assistant_mission_id";

// Assistant Page Component for handling AI-assisted mission analysis and user interactions
// Includes mission selection, message threading, and session persistence
export default function Assistant({ user }) {
  const location = useLocation();
  const incomingMission = location.state?.mission || null;
  const incomingPrompt = location.state?.userPrompt || "";

  const [missions, setMissions] = useState([]);
  const [selectedMissionId, setSelectedMissionId] = useState(() => {
    if (incomingMission) return String(incomingMission.id);
    return sessionStorage.getItem(MISSION_KEY) || "";
  });
  const [sidebarPrompt, setSidebarPrompt] = useState("");
  const [followUpInput, setFollowUpInput] = useState("");
  const [messages, setMessages] = useState(() => {
    if (incomingMission && incomingPrompt) return [];
    try {
      const saved = sessionStorage.getItem(THREAD_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const lastHandledLocationKey = useRef(null);
  const threadEndRef = useRef(null);

  // Persist thread and selected mission to session storage
  useEffect(() => {
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (selectedMissionId) {
      sessionStorage.setItem(MISSION_KEY, String(selectedMissionId));
    } else {
      sessionStorage.removeItem(MISSION_KEY);
    }
  }, [selectedMissionId]);

  // Load user's missions for the left-column mission selector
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

  // Auto-scroll to the latest message whenever the thread updates
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAnalyzing]);

  // Automatically clear previous thread & start fresh when arriving from Missions page
  useEffect(() => {
    if (
      incomingMission &&
      incomingPrompt &&
      lastHandledLocationKey.current !== location.key
    ) {
      lastHandledLocationKey.current = location.key;
      setSelectedMissionId(String(incomingMission.id));
      setMessages([]);
      setError("");
      sendMessageToComputer(incomingMission, incomingPrompt, []);
    }
  }, [location.key, incomingMission, incomingPrompt]);

  // Function for sending a message to the AI assistant and updating the thread
  async function sendMessageToComputer(missionObj, questionText, currentThread) {
    const userMsg = { role: "user", content: questionText };
    const updatedThread = [...currentThread, userMsg];

    setMessages(updatedThread);
    setIsAnalyzing(true);
    setError("");

    try {
      const data = await api.analyzeMission(missionObj, questionText, currentThread);
      const aiMsg = { role: "assistant", content: data.analysis };
      setMessages([...updatedThread, aiMsg]);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  const activeMission =
    missions.find((m) => String(m.id) === String(selectedMissionId)) || incomingMission;

  // Start a fresh query from the left sidebar
  function handleSidebarSubmit(e) {
    e.preventDefault();
    if (!activeMission || !sidebarPrompt.trim() || isAnalyzing) return;
    const question = sidebarPrompt.trim();
    setSidebarPrompt("");
    sendMessageToComputer(activeMission, question, []);
  }

  // Send a follow-up question from the bottom input bar
  function handleFollowUpSubmit(e) {
    e.preventDefault();
    if (!activeMission || !followUpInput.trim() || isAnalyzing) return;
    const question = followUpInput.trim();
    setFollowUpInput("");
    sendMessageToComputer(activeMission, question, messages);
  }

  // Function for clearing the current message thread and resetting related state
  function handleClearThread() {
    setMessages([]);
    setError("");
    setFollowUpInput("");
    sessionStorage.removeItem(THREAD_KEY);
  }

  return (
    <div className={styles.layout}>
      {/* Left Column: Mission Selector & New Query Console */}
      <RivetPanel title="Mission Briefing Link">
        <form onSubmit={handleSidebarSubmit} className={styles.form}>
          <div>
            <label className={styles.label}>Target Mission Directive</label>
            <select
              className={styles.select}
              value={selectedMissionId}
              onChange={(e) => {
                setSelectedMissionId(e.target.value);
                handleClearThread();
              }}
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
            <label className={styles.label}>Start New Analysis Thread</label>
            <textarea
              className={`steel-input ${styles.textarea}`}
              placeholder="e.g., Break this mission down into 4 actionable objectives..."
              value={sidebarPrompt}
              onChange={(e) => setSidebarPrompt(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="steel-btn btn-orange"
            disabled={isAnalyzing || !activeMission}
          >
            {isAnalyzing ? "Processing..." : "Start New Thread"}
          </button>
        </form>
      </RivetPanel>

      {/* Right Column: Mainframe Conversation Thread + Follow-Up Prompt */}
      <RivetPanel
        title="Onboard Computer • Tactical Comms"
        rightSlot={
          <div className={styles.headerControls}>
            <button
              type="button"
              className="steel-btn btn-red"
              onClick={handleClearThread}
              disabled={messages.length === 0 && !error}
            >
              Clear Thread
            </button>
            <Link to="/task" className={`steel-btn ${styles.headerLink}`}>
              Missions
            </Link>
          </div>
        }
      >
        {activeMission && (
          <div className={`recessed-box ${styles.briefingBox}`}>
            <span className={styles.briefingTag}>
              LINKED DIRECTIVE: {activeMission.system_category.toUpperCase()} •{" "}
              {activeMission.priority.toUpperCase()}
              {activeMission.due_date ? ` • DUE ${activeMission.due_date}` : ""}
            </span>
            <strong>{activeMission.title}</strong>
          </div>
        )}

        <div className={`crt-screen ${styles.terminalThread}`}>
          {messages.length === 0 && !isAnalyzing && !error ? (
            <div>
              ONBOARD COMPUTER STANDBY. TRANSMIT A QUERY OR LAUNCH ANALYSIS FROM MISSION CONTROL.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`${styles.messageBlock} ${
                  msg.role === "user" ? styles.userMessage : styles.assistantMessage
                }`}
              >
                <div className={styles.speakerLabel}>
                  {msg.role === "user"
                    ? `>> ${user.username.toUpperCase()}`
                    : ">> ONBOARD COMPUTER"}
                </div>
                <div>{msg.content}</div>
              </div>
            ))
          )}

          {isAnalyzing && (
            <div className={`${styles.messageBlock} ${styles.assistantMessage}`}>
              <div className={styles.speakerLabel}> ONBOARD COMPUTER</div>
              <div>ANALYZING MISSION PARAMETERS & TRANSMITTING RESPONSE...</div>
            </div>
          )}

          {error && <div className={styles.errorText}>[SYSTEM ERROR] {error}</div>}

          <div ref={threadEndRef} />
        </div>

        {/* Bottom Follow-Up Input Bar */}
        <form onSubmit={handleFollowUpSubmit} className={styles.followUpForm}>
          <input
            className="steel-input"
            placeholder={
              messages.length > 0
                ? "Ask a follow-up question about this mission..."
                : "Ask the Onboard Computer a question..."
            }
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            disabled={isAnalyzing || !activeMission}
          />
          <button
            type="submit"
            className="steel-btn btn-orange"
            disabled={isAnalyzing || !activeMission || !followUpInput.trim()}
          >
            Send
          </button>
        </form>
      </RivetPanel>
    </div>
  );
}