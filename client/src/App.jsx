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
  return typeof badge === "string" ? badge : badge.key || badge.id || badge.name;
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
    if (!user) {
      trackedUserIdRef.current = null;
      prevBadgeKeysRef.current = new Set();
      setBadgeQueue([]);
      return;
    }

    const currentBadges = Array.isArray(user.badges) ? user.badges : [];
    const currentKeys = new Set(currentBadges.map(getBadgeKey));

    if (trackedUserIdRef.current !== user.id) {
      trackedUserIdRef.current = user.id;
      prevBadgeKeysRef.current = currentKeys;
      return;
    }

    const newlyEarned = currentBadges.filter(
      (badge) => !prevBadgeKeysRef.current.has(getBadgeKey(badge))
    );
    prevBadgeKeysRef.current = currentKeys;

    if (newlyEarned.length > 0) {
      setBadgeQueue((prev) => [...prev, ...newlyEarned]);
      playBadgeUnlock();
    }
  }, [user, playBadgeUnlock]);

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
                <Route path="/mini-games" element={<SlideOverPage><MiniGames user={user} /></SlideOverPage>} />
                <Route path="/mini-games/asteroids" element={<SlideOverPage><Asteroids /></SlideOverPage>} />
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