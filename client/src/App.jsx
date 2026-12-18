import { useState, useEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router";
import { api } from "./services/localApi";
import { useSound } from "./components/SoundContext.jsx";
import { AnimatePresence } from "motion/react";
import BadgeModal from "./components/BadgeUnlockModal.jsx";
import SlideOverPage from "./components/SlideOverPage.jsx";
import Header from "./components/Header.jsx";
import NavBar from "./components/NavBar.jsx";
import Login from "./pages/Login.jsx";
import Home from "./pages/Home.jsx";
import Profile from "./pages/Profile.jsx";
import Task from "./pages/Task.jsx";
import Notes from "./pages/Notes.jsx";
import Assistant from "./pages/Assistant.jsx";
import Journal from "./pages/Journal.jsx";
import MiniGames from "./pages/MiniGames.jsx";
import Asteroids from "./components/Asteroids.jsx";
import Snake from "./components/Snake.jsx";

// --- Badge Management Helpers ---
// Functions for handling badge keys and local storage of seen badges
function getBadgeKey(badge) {
  if (!badge) return null;
  if (typeof badge === "string") return badge;
  return badge.badge_key || badge.key || badge.id || badge.name || null;
}

function loadSeenBadgeKeys(userId) {
  try {
    const raw = localStorage.getItem(`taskstarx_seen_badges_${userId}`);
    return raw ? new Set(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveSeenBadgeKeys(userId, keySet) {
  try {
    localStorage.setItem(
      `taskstarx_seen_badges_${userId}`,
      JSON.stringify([...keySet])
    );
  } catch {
    // Ignore storage quota errors
  }
}

// --- Main Application Component ---
// Handles user session, routing, and badge notifications
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const { playTransition } = useSound();
  const isInitialMount = useRef(true);

  const { playBadgeUnlock } = useSound();
  const [badgeQueue, setBadgeQueue] = useState([]);
  const trackedUserIdRef = useRef(null);
  const prevBadgeKeysRef = useRef(new Set());
  
  useEffect(() => {
    api
      .checkSession()
      .then((userData) => setUser(userData))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (user) {
      playTransition();
    }
  }, [location.pathname]);

  // --- Logout Handler ---
  // Logs the user out and clears session data
  async function handleLogout() {
    await api.logout();
    setUser(null);
  }

  useEffect(() => {
    if (!user?.id) {
      trackedUserIdRef.current = null;
      prevBadgeKeysRef.current = new Set();
      setBadgeQueue([]);
      return;
    }

    // Do not wipe seen keys if a partial user update omits `badges`
    if (!Array.isArray(user.badges)) return;

    const currentKeys = user.badges.map(getBadgeKey).filter(Boolean);
    // Convert the current badge keys into a set for easy comparison
    if (trackedUserIdRef.current !== user.id) {
      trackedUserIdRef.current = user.id;
      const saved = loadSeenBadgeKeys(user.id);
      const baseline = saved ? new Set([...saved, ...currentKeys]) : new Set(currentKeys);
      prevBadgeKeysRef.current = baseline;
      saveSeenBadgeKeys(user.id, baseline);
      return;
    }
    // Determine which badges have been newly earned since the last check
    const newlyEarned = user.badges.filter((badge) => {
      const key = getBadgeKey(badge);
      return key && !prevBadgeKeysRef.current.has(key);
    });

    if (newlyEarned.length === 0) return;
    // Update the set of seen badge keys with the newly earned badges
    const updatedSeen = new Set([...prevBadgeKeysRef.current, ...currentKeys]);
    prevBadgeKeysRef.current = updatedSeen;
    saveSeenBadgeKeys(user.id, updatedSeen);

    setBadgeQueue((prev) => [...prev, ...newlyEarned]);
    playBadgeUnlock();
  }, [user?.id, user?.badges, playBadgeUnlock]);
  // --- Badge Dismiss Handler ---
  // Removes the top badge from the queue and plays the unlock sound if more badges remain
  const handleDismissBadge = () => {
    setBadgeQueue((prev) => {
      const next = prev.slice(1);
      if (next.length > 0) {
        playBadgeUnlock();
      }
      return next;
    });
  };

  return (
    <div className="app-chassis">
      <Header user={user} onLogout={handleLogout} />

      {loading ? (
        <div className="crt-screen" style={{ textAlign: "center", padding: "2rem" }}>
          INITIALIZING SHIP SYSTEMS...
        </div>
      ) : !user ? (
        <Login onLogin={setUser} />
      ) : (
        <>
          <NavBar />

          <main style={{ marginTop: "20px", position: "relative", overflow: "hidden" }}>
            <AnimatePresence mode="sync">
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<SlideOverPage><Home user={user} /></SlideOverPage>} />
                <Route path="/profile" element={<SlideOverPage><Profile user={user} setUser={setUser} /></SlideOverPage>} />
                <Route path="/task" element={<SlideOverPage><Task user={user} setUser={setUser} /></SlideOverPage>} />
                <Route path="/notes" element={<SlideOverPage><Notes user={user} setUser={setUser} /></SlideOverPage>} />
                <Route path="/assistant" element={<SlideOverPage><Assistant user={user} /></SlideOverPage>} />
                <Route path="/journal" element={<SlideOverPage><Journal user={user} setUser={setUser} /></SlideOverPage>} />
                <Route path="/mini-games" element={<SlideOverPage><MiniGames user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/asteroids" element={<SlideOverPage><Asteroids user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/snake" element={<SlideOverPage><Snake user={user} onUserUpdate={setUser} /></SlideOverPage>} />
              </Routes>
            </AnimatePresence>
          </main>
        </>
      )}
      <BadgeModal
        badge={badgeQueue[0] || null}
        remainingCount={Math.max(0, badgeQueue.length - 1)}
        onDismiss={handleDismissBadge}
      />
    </div>
  );
}

export default App;