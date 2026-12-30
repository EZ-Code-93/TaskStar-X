import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "./RivetPanel";
import { mountBrickBreakerGame } from "../mini-games/brickBreaker";
import { useHighScore } from "../services/highScoreHelpers";
import styles from "../styles/BrickBreaker.module.css";

// Brick Breaker Mini-Game Component
export default function BrickBreaker({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, mode: "ready" });
  const [fuelEarned, setFuelEarned] = useState(0);
  const { trackScore, saveScore } = useHighScore("brick-breaker");

  // Keep the latest onUserUpdate available to the running game
  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  // Start the game when the page opens and stop it when the page closes
  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountBrickBreakerGame(canvasRef.current, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        trackScore(nextHud);
      },
      onRestart: () => {
        saveScore(); // Keep the score from a run that was cut short
        setFuelEarned(0);
      },
      onWaveCleared: async (levelCleared) => {
        try {
          const res = await fetch("/api/mini-games/brick-breaker/wave-reward", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ wave_cleared: levelCleared }),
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
          console.error("Could not save the level reward:", err);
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
      <div className={styles.brickBreakerContainer}>
        <div className={styles.brickBreakerHeader}>
          <div className={styles.brickBreakerStats}>
            <span>SCORE: {hud.score}</span>
            <span>FUEL-CELLS EARNED: {fuelEarned}</span>
            <span>LEVEL: {hud.level}</span>
            <span>HULLS: {hud.lives}</span>
          </div>

          <div className={styles.brickBreakerControls}>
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

        <canvas ref={canvasRef} className={styles.brickBreakerCanvas} />

        <p className={styles.brickBreakerInstructions}>
          Move: Mouse, Left/Right or A/D • Launch: Space or Click • Restart: R • +2 Fuel Cells / Level Cleared
        </p>
      </div>
    </RivetPanel>
  );
}