import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";
import { mountAsteroidsGame } from "../mini-games/asteroids";
import { useHighScore } from "../services/highScoreHelpers";
import styles from "../styles/Asteroids.module.css";

// Asteroids Mini-Game Component
export default function Asteroids({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, lives: 3, wave: 1, mode: "playing" });
  const [fuelEarned, setFuelEarned] = useState(0);
  const { trackScore, saveScore } = useHighScore("asteroids");

  // Initialize the Asteroids game when the component mounts
  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  // Update the onUserUpdate ref whenever it changes
  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountAsteroidsGame(canvasRef.current, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        trackScore(nextHud);
      },
      onRestart: () => {
        saveScore(); // Keep the score from a run that was cut short
        setFuelEarned(0);
      },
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
                  badges: data.badges ?? prev.badges,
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
  }, [trackScore, saveScore]);

  return (
    <RivetPanel>
      <div className={styles["asteroidsContainer"]}>
        <div
          className={styles["asteroidsHeader"]}
        >
          <div className={styles["asteroidsStats"]}>
            <span>SCORE: {hud.score}</span>
            <span>FUEL-CELLS EARNED: {fuelEarned}</span>
            <span>WAVE: {hud.wave}</span>
            <span>HULLS: {hud.lives}</span>
          </div>

          <div className={styles["asteroidsControls"]}>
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
          className={styles["asteroidsCanvas"]}
        />

        <p className={styles["asteroidsInstructions"]}>
          Rotate: Left/Right or A/D • Thrust: Up or W • Fire: Space • Restart: R • +1 Fuel Cell / Wave Cleared
        </p>
      </div>
    </RivetPanel>
  );
}