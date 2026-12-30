import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "./RivetPanel";
import { mountSnakeGame } from "../mini-games/snake";
import { useHighScore } from "../services/highScoreHelpers";
import styles from "../styles/Snake.module.css";

export default function Snake({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, stage: 1, length: 3, mode: "playing" });
  const [fuelEarned, setFuelEarned] = useState(0);
  const { trackScore, saveScore } = useHighScore("snake");

  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountSnakeGame(canvasRef.current, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        trackScore(nextHud);
      },
      onRestart: () => {
        saveScore(); // Keep the score from a run that was cut short
        setFuelEarned(0);
      },
      onWaveCleared: async (stageCleared) => {
        const res = await fetch("/api/mini-games/snake/wave-reward", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ wave_cleared: stageCleared }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setFuelEarned((prev) => prev + Number(data.reward ?? 1));
        if (onUserUpdateRef.current) {
          onUserUpdateRef.current((prev) =>
            prev
              ? {
                  ...prev,
                  current_fuel: data.current_fuel,
                  lifetime_fuel: data.lifetime_fuel,
                  rank_title: data.rank_title ?? prev.rank_title,
                  badges: data.badges ?? prev.badges,
                }
              : prev
          );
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
      <div className={styles["snakeContainer"]}>
        <div
          className={styles["snakeHeader"]}
        >
          <div className={styles["snakeStats"]}>
            <span>SCORE: {hud.score}</span>
            <span>STAGE: {hud.stage}</span>
            <span>LENGTH: {hud.length}</span>
            <span>Fuel_Cells Earned: {fuelEarned}</span>
          </div>

          <div className={styles["snakeControls"]}>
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
          className={styles["snakeCanvas"]}
        />

        <p className={styles["snakeInstructions"]}>
          Steer: Arrow Keys or WASD • Restart: R • +1 Fuel Cell / 5 pickups
        </p>
      </div>
    </RivetPanel>
  );
}