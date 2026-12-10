import { NavLink } from "react-router";
import styles from "../styles/NavBar.module.css";

export default function NavBar() {
  const navItems = [
    { to: "/", label: "Command Deck" },
    { to: "/task", label: "Missions" },
    { to: "/notes", label: "Mission Log" },
    { to: "/journal", label: "Ship's Journal" },
    { to: "/assistant", label: "Onboard Computer" },
    { to: "/profile", label: "Explorer Profile" },
  ];

  return (
    <nav className={styles.container}>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `steel-btn ${isActive ? "btn-orange" : ""}`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}