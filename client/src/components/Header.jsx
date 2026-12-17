import fuelCellImg from "../assets/fuel_cell.png";
import styles from "../styles/Header.module.css";
import { useSound } from "../components/SoundContext.jsx";

// Header Component for displaying user telemetry and controls in the console header
export default function Header({ user, onLogout }) {
  const { soundEnabled, toggleSound } = useSound();

  return (
    <header className={styles.container}>
      <div>
        <h1 className={styles.logo}>TASKSTAR-X</h1>
        <span className={styles.subtitle}>DEEP SPACE COMMAND CONSOLE</span>
      </div>

      {user && (
        <div className={styles.telemetryGroup}>
          <div className="crt-screen" style={{ padding: "6px 12px", fontSize: "0.85rem" }}>
            <div>OP: {user.username.toUpperCase()}</div>
            <div>RANK: {user.rank_title.toUpperCase()}</div>
          </div>

          <div className="crt-screen" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "11px 12px" }}>
            <img src={fuelCellImg} alt="Fuel Cell" style={{ width: "22px", height: "22px" }} />
            <span>{Number(user.current_fuel).toFixed(1)} CELLS</span>
          </div>

          <button type="button" className="steel-btn" onClick={toggleSound}>
            SFX: {soundEnabled ? "ON" : "OFF"}
          </button>

          <button className="steel-btn btn-red" onClick={onLogout}>
            Sign Off
          </button>
        </div>
      )}
    </header>
  );
}