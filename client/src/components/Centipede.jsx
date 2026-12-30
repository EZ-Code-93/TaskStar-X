import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "./RivetPanel";
import { mountCentipedeGame } from "../mini-games/centipede";
import { useHighScore } from "../services/highScoreHelpers";
import styles from "../styles/Centipede.module.css";

// Centipede Mini-Game Component
export default function Centipede({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, lives: 3, wave: 1, centipedesLeft: 3, mode: "playing" });
  const [fuelEarned, setFuelEarned] = useState(0);
  const { trackScore, saveScore } = useHighScore("centipede");

  // Keep the latest onUserUpdate available to the running game
  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  // Start the game when the page opens and stop it when the page closes
  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountCentipedeGame(canvasRef.current, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        trackScore(nextHud);
      },
      onRestart: () => {
        saveScore(); // Keep the score from a run that was cut short
        setFuelEarned(0);
      },
      onWaveCleared: async (waveCleared) => {
        try {
          const res = await fetch("/api/mini-games/centipede/wave-reward", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ wave_cleared: waveCleared }),
          });
          if (!res.ok) return;
          const data = await res.json();
          setFuelEarned((prev) => prev + Number(data.reward ?? 0));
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
        } catch (err) {
          console.error("Could not save the wave reward:", err);
        }
      },
    });
    gameRef.current = instance;
    return () => {
      instance.destroy();
      gameRef.current = null;
    };
  }, [trackScore, saveScore]);

  return (
    <RivetPanel>
      <div className={styles.centipedeContainer}>
        <div className={styles.centipedeHeader}>
          <div className={styles.centipedeStats}>
            <span>SCORE: {hud.score}</span>
            <span>FUEL-CELLS EARNED: {fuelEarned}</span>
            <span>WAVE: {hud.wave}</span>
            <span>CENTIPEDES LEFT: {hud.centipedesLeft}</span>
            <span>HULLS: {hud.lives}</span>
          </div>

          <div className={styles.centipedeControls}>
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

        <canvas ref={canvasRef} className={styles.centipedeCanvas} />

        <p className={styles.centipedeInstructions}>
          Move: Mouse, Arrow Keys or WASD • Fire: Hold Space or Click • Restart: R • +3 Fuel Cells / Wave Cleared
        </p>
      </div>
    </RivetPanel>
  );
}