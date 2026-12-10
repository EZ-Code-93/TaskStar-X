import { useState } from "react";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Login.module.css";

export default function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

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

  return (
    <div className={styles.wrapper}>
      <RivetPanel title={isSignup ? "Register New Explorer" : "Crew Terminal Authentication"}>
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
  );
}