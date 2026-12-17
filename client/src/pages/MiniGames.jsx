import { useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";

const MINI_GAME_CATALOG = [
  {
    key: "asteroids",
    title: "ASTEROIDS",
    route: "/mini-games/asteroids",
    description: "Vector-radar debris interception. Rotate, thrust, and clear incoming waves.",
  },
];

function getStorageKey(user) {
  return `taskstarx_unlocked_games_${user?.id || "guest"}`;
}

export default function MiniGames({ user }) {
  const storageKey = getStorageKey(user);
  const [unlockedKeys, setUnlockedKeys] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  function handleUnlock(gameKey) {
    if (unlockedKeys.includes(gameKey)) return;
    const next = [...unlockedKeys, gameKey];
    setUnlockedKeys(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  }

  return (
    <RivetPanel>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: "0 0 0.25rem" }}>Auxiliary Recreation Bay</h2>
          <p style={{ margin: 0, opacity: 0.85 }}>
            Unlock onboard training modules and launch active CRT simulations.
          </p>
        </div>

        {MINI_GAME_CATALOG.map((game) => {
          const isUnlocked = unlockedKeys.includes(game.key);
          return (
            <div
              key={game.key}
              className="recessed-box"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                padding: "1rem",
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 0.25rem" }}>{game.title}</h3>
                <p style={{ margin: 0, opacity: 0.85 }}>{game.description}</p>
              </div>

              {isUnlocked ? (
                <Link to={game.route} className="steel-btn btn-orange">
                  Launch {game.title}
                </Link>
              ) : (
                <button
                  type="button"
                  className="steel-btn"
                  onClick={() => handleUnlock(game.key)}
                >
                  Unlock Module
                </button>
              )}
            </div>
          );
        })}
      </div>
    </RivetPanel>
  );
}