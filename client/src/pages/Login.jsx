import { useState, useEffect } from "react";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Login.module.css";

export default function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [apod, setApod] = useState(null);

  useEffect(() => {
    api
      .getApod()
      .then((data) => setApod(data))
      .catch(() => setApod(null)); // Gracefully falls back to dark space background if offline
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const userData = isSignup
        ? await api.signup({ username, password })
        : await api.login({ username, password });
      onLogin(userData);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDemoLogin() {
    try {
      const userData = await api.login({ username: "ezra", password: "password123" });
      onLogin(userData);
    } catch (err) {
      setError("Demo account not found—run python seed.py in server/ first.");
    }
  }

  const backdropStyle = apod?.image_url
    ? { backgroundImage: `url("${apod.image_url}")` }
    : undefined;

  return (
    <div className={styles.viewportBackdrop} style={backdropStyle}>
      <div className={styles.wrapper}>
        <RivetPanel title={isSignup ? "Register New Explorer" : "TaskStar-X • Crew Terminal"}>
          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div className={`crt-screen ${styles.errorScreen}`}>{error}</div>}

            <input
              className="steel-input"
              placeholder="Callsign (Username)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              className="steel-input"
              type="password"
              placeholder="Access Code (Password)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" className="steel-btn btn-orange">
              {isSignup ? "Initialize Explorer Profile" : "Engage Console"}
            </button>

            <div className={styles.secondaryActions}>
              <button type="button" className="steel-btn" onClick={() => setIsSignup((p) => !p)}>
                {isSignup ? "Back to Login" : "New Explorer"}
              </button>
              <button type="button" className="steel-btn" onClick={handleDemoLogin}>
                Demo Login (Ezra)
              </button>
            </div>
          </form>
        </RivetPanel>
      </div>

      {apod?.title && (
        <div className={styles.apodCaption}>
          EXT. VIEWPORT // NASA APOD: {apod.title.toUpperCase()} ({apod.date})
        </div>
      )}
    </div>
  );
}