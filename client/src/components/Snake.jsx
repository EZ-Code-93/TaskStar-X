import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "./RivetPanel";
import { mountSnakeGame } from "../mini-games/snake";
import styles from "../styles/Snake.module.css";

export default function Snake({ onUserUpdate }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onUserUpdateRef = useRef(onUserUpdate);
  const [hud, setHud] = useState({ score: 0, stage: 1, length: 3, mode: "playing" });
  const [fuelEarned, setFuelEarned] = useState(0);

  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountSnakeGame(canvasRef.current, {
      onHudUpdate: setHud,
      onRestart: () => setFuelEarned(0),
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
          <div style={{ display: "flex", gap: "1.25rem", fontFamily: "monospace", flexWrap: "wrap" }}>
            <span>SCORE: {hud.score}</span>
            <span>STAGE: {hud.stage}</span>
            <span>LENGTH: {hud.length}</span>
            <span>Fuel_Cells Earned: {fuelEarned}</span>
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
            maxWidth: "720px",
            height: "auto",
            display: "block",
            margin: "0 auto",
            borderRadius: "4px",
            border: "2px solid #2e3b33",
          }}
        />

        <p style={{ margin: 0, textAlign: "center", fontSize: "0.85rem", opacity: 0.8 }}>
          Steer: Arrow Keys or WASD • +1 Fuel Cell every 5 pickups • Restart: R
        </p>
      </div>
    </RivetPanel>
  );
}