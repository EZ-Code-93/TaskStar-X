import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";
import { mountAsteroidsGame } from "../mini-games/asteroids";

export default function Asteroids() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [hud, setHud] = useState({ score: 0, lives: 3, wave: 1, mode: "playing" });

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const instance = mountAsteroidsGame(canvasRef.current, {
      onHudUpdate: setHud,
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
          <div style={{ display: "flex", gap: "1.25rem", fontFamily: "monospace" }}>
            <span>SCORE: {hud.score}</span>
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