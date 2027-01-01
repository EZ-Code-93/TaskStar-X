import { useState, useEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router";
import { api } from "./services/localApi";
import { useBadgeQueue } from "./services/badgeHelpers.js";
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
import Recipes from "./pages/Recipes.jsx";
import MiniGames from "./pages/MiniGames.jsx";
import Asteroids from "./components/Asteroids.jsx";
import Snake from "./components/Snake.jsx";
import BrickBreaker from "./components/BrickBreaker.jsx";
import Centipede from "./components/Centipede.jsx"; 

// --- Main Application Component ---
// Handles user session, routing, and badge notifications
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const { playTransition } = useSound();
  const isInitialMount = useRef(true);

  const { badgeQueue, handleDismissBadge } = useBadgeQueue(user);
  // Badges earned mid-game wait until the player leaves the game, so the popup never covers it
  const isPlaying = location.pathname.startsWith("/mini-games/");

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
                <Route path="/recipes" element={<SlideOverPage><Recipes user={user} setUser={setUser} /></SlideOverPage>} />
                <Route path="/mini-games" element={<SlideOverPage><MiniGames user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/asteroids" element={<SlideOverPage><Asteroids user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/snake" element={<SlideOverPage><Snake user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/brick-breaker" element={<SlideOverPage><BrickBreaker user={user} onUserUpdate={setUser} /></SlideOverPage>} />
                <Route path="/mini-games/centipede" element={<SlideOverPage><Centipede user={user} onUserUpdate={setUser} /></SlideOverPage>} />
              </Routes>
            </AnimatePresence>
          </main>
        </>
      )}
      <BadgeModal
        badge={isPlaying ? null : badgeQueue[0] || null}
        remainingCount={Math.max(0, badgeQueue.length - 1)}
        onDismiss={handleDismissBadge}
      />
    </div>
  );
}

export default App;