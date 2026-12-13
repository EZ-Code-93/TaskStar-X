import { useState, useEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router";
import { api } from "./services/localApi";
import { useSound } from "./components/SoundContext.jsx";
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
import { AnimatePresence } from "motion/react";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const { playTransition } = useSound();
  const isInitialMount = useRef(true);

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
              </Routes>
            </AnimatePresence>
          </main>
        </>
      )}
    </div>
  );
}

export default App;