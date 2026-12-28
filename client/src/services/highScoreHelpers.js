import { useEffect, useRef, useState } from "react";

// Fired after a score is saved so the Mini-Games page can refresh its scores
export const SCORE_SAVED_EVENT = "taskstarx:score-saved";

async function postScore(gameKey, score) {
  try {
    const res = await fetch(`/api/mini-games/${gameKey}/high-score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      keepalive: true, // Lets the save finish even if the tab is closing
      body: JSON.stringify({ score }),
    });
    if (res.ok) window.dispatchEvent(new Event(SCORE_SAVED_EVENT));
  } catch (err) {
    console.error("Could not save the score:", err);
  }
}

// --- High Score Hook ---
// Remembers the score of the current run and sends it when the run ends.
// The server only keeps it if it beats the player's best.
export function useHighScore(gameKey) {
  const scoreRef = useRef(0);

  const [helpers] = useState(() => {
    // Sends the current run's score once, then clears it
    function saveScore() {
      const score = scoreRef.current;
      scoreRef.current = 0;
      if (score > 0) postScore(gameKey, score);
    }

    // Call with every HUD update
    function trackScore(hud) {
      scoreRef.current = hud.score;
      if (hud.mode === "gameover") saveScore();
    }

    return { saveScore, trackScore };
  });

  // Save an unfinished run when the player leaves the page or closes the tab
  useEffect(() => {
    window.addEventListener("pagehide", helpers.saveScore);
    return () => {
      window.removeEventListener("pagehide", helpers.saveScore);
      helpers.saveScore();
    };
  }, [helpers]);

  return helpers;
}