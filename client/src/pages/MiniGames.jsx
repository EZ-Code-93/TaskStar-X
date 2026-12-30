import { useEffect, useState } from "react";
import { Link } from "react-router";
import RivetPanel from "../components/RivetPanel";
import { SCORE_SAVED_EVENT } from "../services/highScoreHelpers";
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
  const [openLeaderboard, setOpenLeaderboard] = useState(null); // Key of the game whose leaderboard is open

  useEffect(() => {
    function loadGames() {
      fetch("/api/mini-games", { credentials: "include" })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to load mini-games."))))
        .then((data) => setGames(data.games || []))
        .catch((err) => setError(err.message));
    }

    loadGames();
    // A run's score is saved as the player leaves the game, so refresh once it arrives
    window.addEventListener(SCORE_SAVED_EVENT, loadGames);
    return () => window.removeEventListener(SCORE_SAVED_EVENT, loadGames);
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
                badges: data.badges ?? prev.badges,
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
      <div className={styles["gameGrid"]}>
        <div className={styles["gameGridHeader"]}>
          <h2>Auxiliary Recreation Bay</h2>
          <p>
            Rank: {user?.rank_title || "Cadet"} • Available Fuel: {Number(user?.current_fuel ?? 0).toFixed(1)}
          </p>
        </div>

        {error && (
          <p className={styles["error-message"]} role="alert">
            {error}
          </p>
        )}

        {games.map((game) => {
          const hasRank = meetsRank(user?.rank_title, game.min_rank);
          const hasFuel = Number(user?.current_fuel ?? 0) >= game.unlock_cost;
          const canUnlock = hasRank && hasFuel && loadingKey !== game.key;
          const leaderboard = game.leaderboard || [];
          const topScore = leaderboard[0];
          const isOpen = openLeaderboard === game.key;

          return (
            <div
              key={game.key}
              className={`recessed-box ${styles["gameGridItem"]}`}
            >
              <div className={styles["gameRow"]}>
                <div className={styles["gameTitle"]}>
                  <h3>{game.title}</h3>
                  <p>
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

              <div className={styles["scoreRow"]}>
                <span>
                  YOUR BEST: <strong>{game.high_score > 0 ? game.high_score.toLocaleString() : "—"}</strong>
                </span>
                <span className={styles["topScore"]}>
                  TOP SCORE:{" "}
                  <strong>
                    {topScore ? `${topScore.score.toLocaleString()} — ${topScore.username}` : "—"}
                  </strong>
                </span>
                <button
                  type="button"
                  className={`steel-btn ${styles["leaderboardBtn"]}`}
                  aria-expanded={isOpen}
                  aria-controls={`leaderboard-${game.key}`}
                  onClick={() => setOpenLeaderboard(isOpen ? null : game.key)}
                >
                  Leaderboard {isOpen ? "▲" : "▼"}
                </button>
              </div>

              {isOpen && (
                <div id={`leaderboard-${game.key}`} className={styles["leaderboard"]}>
                  {leaderboard.length === 0 ? (
                    <p>No scores yet. Be the first on the board!</p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Rank</th>
                          <th scope="col">Explorer</th>
                          <th scope="col">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((entry) => (
                          <tr key={entry.rank} className={entry.is_you ? styles["yourRow"] : ""}>
                            <td>{entry.rank}</td>
                            <td>
                              {entry.username}
                              {entry.is_you && " (You)"}
                            </td>
                            <td>{entry.score.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </RivetPanel>
  );
}