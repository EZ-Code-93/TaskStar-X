import { useState } from "react";
import { Link } from "react-router";
import { api } from "../services/localApi";
import { getPlanetByIndex, BADGE_CATALOG } from "../services/assetRegistry";
import fuelCellImg from "../assets/fuel_cell.png";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Profile.module.css";

// Icon presets for explorer avatars
// Each icon has a unique ID and a corresponding emoji symbol
const PRESET_ICONS = [
  { id: "icon:astronaut", symbol: "👨‍🚀" },
  { id: "icon:rocket", symbol: "🚀" },
  { id: "icon:alien", symbol: "👽" },
  { id: "icon:satellite", symbol: "🛰️" },
  { id: "icon:planet", symbol: "🪐" },
  { id: "icon:telescope", symbol: "🔭" },
  { id: "icon:robot", symbol: "🤖" },
  { id: "icon:star", symbol: "🌟" },
];

// Profile Page Component for managing explorer information
// Supports avatar customization, planetary travel, and badge display
// Integrates with the user's session to track fuel, location, and achievements
export default function Profile({ user, setUser }) {
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [travelStatus, setTravelStatus] = useState("");
  const [isJumping, setIsJumping] = useState(false);
  const [showLargePlanet, setShowLargePlanet] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  // Current planet information based on the user's location
  const currentPlanet = getPlanetByIndex(user.current_planet_index);
  const earnedKeys = new Set((user.badges || []).map((b) => b.badge_key));

  // Function for handling the selection of a preset avatar icon
  // Updates the user's profile with the chosen icon and refreshes the session
  async function handleSelectIcon(iconId) {
    try {
      const updated = await api.updateProfile(user.id, { avatar_url: iconId });
      setUser(updated);
      setEditingAvatar(false);
    } catch (err) {
      console.error("Avatar update failed:", err);
    }
  }

  // Function for saving a custom avatar URL
  // Validates input and updates the user's profile with the custom URL
  async function handleSaveCustomUrl(e) {
    e.preventDefault();
    if (!customUrl.trim()) return;
    try {
      const updated = await api.updateProfile(user.id, { avatar_url: customUrl.trim() });
      setUser(updated);
      setCustomUrl("");
      setEditingAvatar(false);
    } catch (err) {
      console.error("Custom avatar update failed:", err);
    }
  }

  // Function for handling avatar photo uploads
  // Updates the user's profile with the uploaded image and refreshes the session
  async function handleFileUpload(e) {
    e.preventDefault();
    if (!selectedFile) return;
    try {
      const updated = await api.uploadAvatar(user.id, selectedFile);
      setUser(updated);
      setSelectedFile(null);
      setEditingAvatar(false);
    } catch (err) {
      console.error("Photo upload failed:", err);
    }
  }

  // Function for handling planetary travel
  // Checks fuel and jump status, performs the travel, and updates the user's location and fuel
  async function handlePlanetaryTravel() {
    if (user.current_fuel < 5.0 || isJumping) return;
    setIsJumping(true);
    setTravelStatus("");
    try {
      const updatedUser = await api.planetaryTravel(user.id);
      const nextPlanet = getPlanetByIndex(updatedUser.current_planet_index);
      setUser(updatedUser);
      setTravelStatus(`HYPERDRIVE JUMP COMPLETE — ARRIVED AT ${nextPlanet.name.toUpperCase()}`);
    } catch (err) {
      setTravelStatus(err.message);
    } finally {
      setIsJumping(false);
    }
  }

  // Function for rendering the explorer's avatar
  // Displays either a preset icon or a custom uploaded image
  function renderAvatar() {
    if (user.avatar_url?.startsWith("icon:")) {
      const found = PRESET_ICONS.find((i) => i.id === user.avatar_url);
      return <span>{found ? found.symbol : "👨‍🚀"}</span>;
    }
    return <img src={user.avatar_url} alt={user.username} className={styles.avatarImg} />;
  }

  return (
    <div>
      <div className={styles.grid}>
        {/* Left Column: Explorer Dossier & Fuel Economy */}
        <div className={styles.column}>
          <RivetPanel
            title="Explorer Dossier"
            rightSlot={
              <button
                type="button"
                className="steel-btn"
                style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                onClick={() => setEditingAvatar((prev) => !prev)}
              >
                {editingAvatar ? "Close" : "Edit ID"}
              </button>
            }
          >
            <div>
              <div
                className={styles.avatarBox}
                onClick={() => setEditingAvatar((prev) => !prev)}
                title="Click to change explorer avatar"
              >
                {renderAvatar()}
              </div>
              <div className="crt-screen" style={{ flex: 1, margin: "12px 0px 12px 0px" }}>
                <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
                  {user.username.toUpperCase()}
                </div>
                <div style={{ color: "var(--glow-amber)", marginTop: "4px" }}>
                  RANK: {user.rank_title.toUpperCase()}
                </div>
                <div style={{ fontSize: "0.78rem", opacity: 0.8, marginTop: "4px" }}>
                  BADGES: {earnedKeys.size} / {BADGE_CATALOG.length}
                </div>
              </div>
            </div>

            {editingAvatar && (
              <div className="recessed-box" style={{ marginBottom: "16px" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem", justifyContent: "center", display: "flex" }}>
                  SELECT CREW INSIGNIA:
                </div>
                <div className={styles.avatarGrid}>
                  {PRESET_ICONS.map((icon) => (
                    <button
                      key={icon.id}
                      type="button"
                      className={`steel-btn ${styles.iconChoice}`}
                      onClick={() => handleSelectIcon(icon.id)}
                    >
                      {icon.symbol}
                    </button>
                  ))}
                </div>

                <div className={styles.uploadSectionLabel}>
                  OR UPLOAD PORTRAIT PHOTO:
                </div>
                <form onSubmit={handleFileUpload} className={styles.uploadForm}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className={styles.fileInput}
                  />
                  <button
                    type="submit"
                    className="steel-btn btn-orange"
                    disabled={!selectedFile}
                  >
                    Upload
                  </button>
                </form>
              </div>
            )}

            <div className={styles.fuelStats}>
              <div className={`crt-screen ${styles.fuelCard}`}>
                <span style={{ fontSize: "0.72rem", opacity: 0.8 }}>CURRENT RESERVE</span>
                <div className={styles.fuelRow}>
                  <img src={fuelCellImg} alt="Fuel" style={{ width: "20px", height: "20px" }} />
                  <span>{Number(user.current_fuel).toFixed(1)}</span>
                </div>
              </div>

              <div className={`crt-screen ${styles.fuelCard}`}>
                <span style={{ fontSize: "0.72rem", opacity: 0.8 }}>LIFETIME EARNED</span>
                <div className={styles.fuelRow}>
                  <img src={fuelCellImg} alt="Fuel" style={{ width: "20px", height: "20px" }} />
                  <span>{Number(user.lifetime_fuel).toFixed(1)}</span>
                </div>
              </div>
            </div>

            <div className={styles.navLinks}>
              <Link to="/task" className="steel-btn btn-orange">
                Missions ({user.missions_completed} Completed)
              </Link>
              <Link to="/notes" className="steel-btn">
                Mission Log ({user.notes_created} Logs)
              </Link>
              <Link to="/journal" className="steel-btn">
                Journal ({user.journal_entries_count} Entries)
              </Link>
              <Link to="/mini-games" className="steel-btn">
                Mini-Games
              </Link>
            </div>
          </RivetPanel>
        </div>

        {/* Right Column: Planetary Travel & 25-Badge Trophy Bay */}
        <div className={styles.column}>
          <RivetPanel
            title={`Planetary Navigation • Sector ${String(currentPlanet.index).padStart(2, "0")}: ${currentPlanet.name}`}
          >
            <div className={styles.travelViewport}>
              <div
                className={`crt-screen ${styles.planetScreen}`}
                style={{ padding: 0 }}
                onClick={() => setShowLargePlanet(true)}
              >
                <img
                  src={currentPlanet.image}
                  alt={currentPlanet.name}
                  className={styles.planetImg}
                />
                <span className={styles.zoomHint}>[CLICK TO ENLARGE VIEWPORT]</span>
              </div>

              {travelStatus && (
                <div className="crt-screen" style={{ color: "var(--glow-amber)", fontSize: "0.85rem" }}>
                  {travelStatus}
                </div>
              )}

              <div className={styles.travelControls}>
                <div className="crt-screen" style={{ padding: "8px 12px", fontSize: "0.82rem" }}>
                  SECTORS EXPLORED: {user.planets_visited} / 50 • JUMP COST: 5.0 CELLS
                </div>

                <button
                  type="button"
                  className="steel-btn btn-orange"
                  disabled={user.current_fuel < 5.0 || isJumping}
                  onClick={handlePlanetaryTravel}
                >
                  {isJumping ? "Engaging Hyperdrive..." : "Initiate Travel (-5.0 Fuel)"}
                </button>
              </div>
            </div>
          </RivetPanel>

          <RivetPanel title={`Commendation Badges (${earnedKeys.size} / ${BADGE_CATALOG.length})`}>
            <div className={styles.badgeGrid}>
              {BADGE_CATALOG.map((badge) => {
                const isEarned = earnedKeys.has(badge.key);
                return (
                  <div
                    key={badge.key}
                    className={`recessed-box ${styles.badgeCard} ${
                      !isEarned ? styles.badgeLocked : ""
                    }`}
                    title={isEarned ? `Unlocked: ${badge.label}` : `Locked — Reach ${badge.label}`}
                  >
                    <img src={badge.image} alt={badge.label} className={styles.badgeImg} />
                    <span className={styles.badgeName}>{badge.label}</span>
                  </div>
                );
              })}
            </div>
          </RivetPanel>
        </div>
      </div>

      {/* Fullscreen Planet Modal */}
      {showLargePlanet && (
        <div className={styles.modalBackdrop} onClick={() => setShowLargePlanet(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <RivetPanel
              title={`High-Res Orbital Scan • ${currentPlanet.name.toUpperCase()} (Sector ${currentPlanet.index})`}
              rightSlot={
                <button
                  type="button"
                  className="steel-btn btn-red"
                  onClick={() => setShowLargePlanet(false)}
                >
                  Close Scan
                </button>
              }
            >
              <img
                src={currentPlanet.image}
                alt={currentPlanet.name}
                className={styles.modalImg}
              />
            </RivetPanel>
          </div>
        </div>
      )}
    </div>
  );
}
