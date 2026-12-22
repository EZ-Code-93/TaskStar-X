import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";
import { mountAsteroidsGame } from "../mini-games/asteroids";
import styles from "../styles/Asteroids.module.css";

// Asteroids Mini-Game Component
export default function Asteroids({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, lives: 3, wave: 1, mode: "playing" });
  const [fuelEarned, setFuelEarned] = useState(0);

  // Initialize the Asteroids game when the component mounts
  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  // Update the onUserUpdate ref whenever it changes
  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountAsteroidsGame(canvasRef.current, {
      onHudUpdate: setHud,
      onRestart: () => setFuelEarned(0),
      onWaveCleared: async (waveCleared) => {
        const res = await fetch("/api/mini-games/asteroids/wave-reward", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ wave_cleared: waveCleared }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setFuelEarned((prev) => prev + Number(data.reward ?? 1));
        if (onUserUpdateRef.current) {
          onUserUpdateRef.current((prev) =>
            prev
              ? {
                  ...prev,
                  current_fuel: data.current_fuel ?? prev.current_fuel,
                  lifetime_fuel: data.lifetime_fuel ?? prev.lifetime_fuel,
                  rank_title: data.rank_title ?? prev.rank_title,
                }
              : prev
          );
        }
      },
    });
    // Store the game instance in the ref for later use
    gameRef.current = instance;
    return () => {
      instance.destroy();
      gameRef.current = null;
    };
  }, []);

  return (
    <RivetPanel>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", gap: "1.25rem", fontFamily: "monospace" }}>
            <span>SCORE: {hud.score}</span>
            <span>FUEL-CELLS EARNED: {fuelEarned}</span>
            <span>WAVE: {hud.wave}</span>
            <span>HULLS: {hud.lives}</span>
          </div>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              className="steel-btn"
              onClick={() => gameRef.current?.restart()}
            >
              Relaunch
            </button>
            <Link to="/mini-games" className="steel-btn">
              Back to Mini-Games
            </Link>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            maxWidth: "760px",
            height: "auto",
            display: "block",
            margin: "0 auto",
            borderRadius: "4px",
            border: "2px solid #2e3b33",
          }}
        />

        <p style={{ margin: 0, textAlign: "center", fontSize: "0.85rem", opacity: 0.8 }}>
          Rotate: Left/Right or A/D • Thrust: Up or W • Fire: Space • Restart: R
        </p>
      </div>
    </RivetPanel>
  );
}