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

    if (trackedUserIdRef.current !== user.id) {
      trackedUserIdRef.current = user.id;
      const saved = loadSeenBadgeKeys(user.id);
      const baseline = saved ? new Set([...saved, ...currentKeys]) : new Set(currentKeys);
      prevBadgeKeysRef.current = baseline;
      saveSeenBadgeKeys(user.id, baseline);
      return;
    }

    const newlyEarned = user.badges.filter((badge) => {
      const key = getBadgeKey(badge);
      return key && !prevBadgeKeysRef.current.has(key);
    });

    if (newlyEarned.length === 0) return;

    const updatedSeen = new Set([...prevBadgeKeysRef.current, ...currentKeys]);
    prevBadgeKeysRef.current = updatedSeen;
    saveSeenBadgeKeys(user.id, updatedSeen);

    setBadgeQueue((prev) => [...prev, ...newlyEarned]);
    playBadgeUnlock();
  }, [user?.id, user?.badges, playBadgeUnlock]);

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