import { useEffect, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/MiniGames.module.css";

// Rank order and utility function for checking if a user meets the required rank for a mini-game
const RANK_ORDER = ["Cadet", "Pilot", "Navigator", "Lieutenant", "Commander"];

function meetsRank(userRank, minRank) {
  return RANK_ORDER.indexOf(userRank) >= RANK_ORDER.indexOf(minRank);
}

// MiniGames Page Component for displaying and managing available mini-games
// Handles unlocking games based on user rank and fuel availability
export default function MiniGames({ user, onUserUpdate }) {
  const [games, setGames] = useState([]);
  const [error, setError] = useState("");
  const [loadingKey, setLoadingKey] = useState(null);

  useEffect(() => {
    fetch("/api/mini-games", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to load mini-games."))))
      .then((data) => setGames(data.games || []))
      .catch((err) => setError(err.message));
  }, []);

  async function handleUnlock(gameKey) {
    setError("");
    setLoadingKey(gameKey);
    try {
      const res = await fetch(`/api/mini-games/${gameKey}/unlock`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to unlock module.");
        return;
      }

      setGames((prev) =>
        prev.map((g) => (g.key === gameKey ? { ...g, unlocked: true } : g))
      );
      if (onUserUpdate) {
        onUserUpdate((prev) =>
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
    } finally {
      setLoadingKey(null);
    }
  }

  return (
    <RivetPanel>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: "0 0 0.25rem" }}>Auxiliary Recreation Bay</h2>
          <p style={{ margin: 0, opacity: 0.85 }}>
            Rank: {user?.rank_title || "Cadet"} • Available Fuel: {Number(user?.current_fuel ?? 0).toFixed(1)}
          </p>
        </div>

        {error && (
          <p style={{ margin: 0, color: "#ffb84d" }} role="alert">
            {error}
          </p>
        )}

        {games.map((game) => {
          const hasRank = meetsRank(user?.rank_title, game.min_rank);
          const hasFuel = Number(user?.current_fuel ?? 0) >= game.unlock_cost;
          const canUnlock = hasRank && hasFuel && loadingKey !== game.key;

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
                <p style={{ margin: 0, opacity: 0.85 }}>
                  Requires Rank: {game.min_rank} • Cost: {game.unlock_cost} Fuel Cells • Reward: +{game.wave_reward} Fuel-Cell / {game.reward_unit || "Wave"}
                </p>
              </div>

              {game.unlocked ? (
                <Link to={game.route} className="steel-btn btn-orange">
                  Launch {game.title}
                </Link>
              ) : (
                <button
                  type="button"
                  className="steel-btn"
                  disabled={!canUnlock}
                  onClick={() => handleUnlock(game.key)}
                >
                  {!hasRank
                    ? `Requires ${game.min_rank} Rank`
                    : !hasFuel
                    ? `Requires ${game.unlock_cost} Fuel-Cells`
                    : loadingKey === game.key
                    ? "Unlocking..."
                    : `Unlock (${game.unlock_cost} Fuel-Cells)`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </RivetPanel>
  );
}