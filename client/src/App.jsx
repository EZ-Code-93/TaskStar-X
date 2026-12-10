import { useState, useEffect } from "react";
import { Routes, Route } from "react-router";
import { api } from "./services/localApi";
import Header from "./components/Header.jsx";
import NavBar from "./components/NavBar.jsx";
import Login from "./pages/Login.jsx";
import Home from "./pages/Home.jsx";
import Profile from "./pages/Profile.jsx";
import Task from "./pages/Task.jsx";
import Notes from "./pages/Notes.jsx";
import Assistant from "./pages/Assistant.jsx";
import Journal from "./pages/Journal.jsx";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .checkSession()
      .then((userData) => setUser(userData))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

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
          <main style={{ marginTop: "20px" }}>
            <Routes>
              <Route path="/" element={<Home user={user} />} />
              <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
              <Route path="/task" element={<Task user={user} setUser={setUser} />} />
              <Route path="/notes" element={<Notes user={user} setUser={setUser} />} />
              <Route path="/assistant" element={<Assistant user={user} />} />
              <Route path="/journal" element={<Journal user={user} setUser={setUser} />} />
            </Routes>
          </main>
        </>
      )}
    </div>
  );
}

export default App;