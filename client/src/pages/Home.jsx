import { useState, useEffect } from "react";
import { Link } from "react-router";
import { api } from "../services/localApi";
import { getPlanetByIndex } from "../services/assetRegistry";
import RivetPanel from "../components/RivetPanel";
import ProgressBar from "../components/ProgressBar";
import styles from "../styles/Home.module.css";

// Rank thresholds for calculating progress toward next rank
const RANK_THRESHOLDS = [
  { title: "Cadet", min: 0, next: 25 },
  { title: "Pilot", min: 25, next: 50 },
  { title: "Navigator", min: 50, next: 100 },
  { title: "Lieutenant", min: 100, next: 150 },
  { title: "Commander", min: 150, next: 150 },
];

// Home Page Component for displaying user telemetry, mission status, and rank progression
// Includes ship readiness, active and completed missions, and APOD integration
export default function Home({ user }) {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [apod, setApod] = useState(null);
  const [apodError, setApodError] = useState("");
  const [expandApod, setExpandApod] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    api
      .getMissions(user.id)
      .then((data) => setMissions(data))
      .catch((err) => console.error("Failed to load bridge missions:", err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
  api
    .getApod()
    .then((data) => setApod(data))
    .catch((err) => setApodError(err.message));
}, []);

  // Calculate progress toward next rank
  const currentTier =
    RANK_THRESHOLDS.find((t) => t.title === user.rank_title) || RANK_THRESHOLDS[0];
  const rankProgressPct =
    currentTier.title === "Commander"
      ? 100
      : ((user.lifetime_fuel - currentTier.min) / (currentTier.next - currentTier.min)) * 100;

  const activeMissions = missions.filter((m) => !m.is_completed);
  const completedMissionsCount = missions.filter((m) => m.is_completed).length;

  // Dynamic Vite asset URL for planet PNGs in client/src/assets/planets/
  const currentPlanet = getPlanetByIndex(user.current_planet_index);

  return (
    <div className={styles.deckGrid}>
      {/* Left Column: Ship Readiness & Active Directives */}
      <div className={styles.column}>
        <RivetPanel title="Command Deck • Ship Telemetry">
          <div className={styles.telemetryRow}>
            <div className={`crt-screen ${styles.statBox}`}>
              <div className={styles.statLabel}>ACTIVE MISSIONS</div>
              <div className={styles.statValue}>{activeMissions.length}</div>
            </div>
            <div className={`crt-screen ${styles.statBox}`}>
              <div className={styles.statLabel}>COMPLETED</div>
              <div className={styles.statValue}>{completedMissionsCount}</div>
            </div>
            <div className={`crt-screen ${styles.statBox}`}>
              <div className={styles.statLabel}>SECTORS VISITED</div>
              <div className={styles.statValue}>{user.planets_visited} / 50</div>
            </div>
          </div>

          <div className={styles.rankProgress}>
            <div className={styles.rankLabels}>
              <span>CURRENT RANK: {user.rank_title.toUpperCase()}</span>
              <span>
                {currentTier.title === "Commander"
                  ? "MAX RANK ACHIEVED"
                  : `NEXT RANK AT ${currentTier.next} LIFETIME CELLS`}
              </span>
            </div>
            <ProgressBar percentage={rankProgressPct} />
          </div>
        </RivetPanel>

        <RivetPanel
          title="Priority Mission Queue"
          rightSlot={
            <Link to="/task" className="steel-btn" style={{ textDecoration: "none" }}>
              Open Mission Control
            </Link>
          }
        >
          {loading ? (
            <div className="crt-screen">SCANNING MISSION LOGS...</div>
          ) : activeMissions.length === 0 ? (
            <div className="crt-screen">
              ALL DIRECTIVES COMPLETE. STANDING BY FOR NEW ORDERS.
            </div>
          ) : (
            <div className={styles.missionList}>
              {activeMissions.slice(0, 4).map((mission) => {
                const objs = mission.objectives || [];
                const doneObjs = objs.filter((o) => o.is_completed).length;
                return (
                  <div key={mission.id} className={`recessed-box ${styles.missionRow}`}>
                    <div>
                      <div className={styles.missionMeta}>
                        [{mission.system_category.toUpperCase()} • {mission.priority.toUpperCase()}]
                      </div>
                      <strong>{mission.title}</strong>
                    </div>
                    <span className="crt-screen" style={{ padding: "4px 10px", fontSize: "0.8rem" }}>
                      {objs.length > 0 ? `${doneObjs}/${objs.length} OBJ` : "ACTIVE"}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </RivetPanel>
      </div>

      {/* Right Column: Current Orbit Viewport & Quick Navigation */}
      <div className={styles.column}>
        <RivetPanel title={`External Viewport • Sector ${String(currentPlanet.index).padStart(2, "0")}`}>
          <div className={`crt-screen ${styles.viewportFrame}`}>
            <img
              src={currentPlanet.image}
              alt={currentPlanet.name}
              className={styles.planetImage}
            />
            <div style={{ width: "100%", display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}>
              <span>ORBITAL LOCK: {currentPlanet.name.toUpperCase()}</span>
              <span>RESERVE: {Number(user.current_fuel).toFixed(1)} CELLS</span>
            </div>
          </div>
        </RivetPanel>

        <RivetPanel title="Subspace Sensor Feed (NASA APOD)">
       <div className={`crt-screen ${styles.apodFeed}`}>
         {apodError ? (
           <div>[UPLINK OFFLINE] {apodError}</div>
         ) : !apod ? (
           <div>RECEIVING DEEP-SPACE TELEMETRY...</div>
         ) : (
           <>
             {apod.image_url && (
               <img
                 src={apod.image_url}
                 alt={apod.title}
                 className={styles.apodImage}
               />
             )}
             <div className={styles.apodHeader}>
               <span className={styles.apodTitle}>{apod.title.toUpperCase()}</span>
               <span className={styles.apodDate}>{apod.date}</span>
             </div>
             <p className={expandApod ? styles.apodTextExpanded : styles.apodText}>
               {apod.explanation}
             </p>
             <button
               type="button"
               className={`steel-btn ${styles.toggleReadBtn}`}
               onClick={() => setExpandApod((prev) => !prev)}
             >
               {expandApod ? "Collapse Briefing" : "Read Full Telemetry"}
             </button>
           </>
         )}
       </div>
     </RivetPanel>

        <RivetPanel title="Auxiliary Console Switches">
          <div className={styles.quickKeys}>
            <Link to="/profile" className="steel-btn">
              Planetary Travel
            </Link>
            <Link to="/mini-games" className="steel-btn">
              Mini-Games
            </Link>
          </div>
        </RivetPanel>
      </div>
    </div>
  );
}