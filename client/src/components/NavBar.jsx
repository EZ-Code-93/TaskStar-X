import { NavLink } from "react-router";
import styles from "../styles/NavBar.module.css";

// Navigation Bar Component for the main console navigation
export default function NavBar() {
  const navItems = [
    { to: "/", label: "Command Deck" },
    { to: "/task", label: "Missions" },
    { to: "/notes", label: "Mission Log" },
    { to: "/journal", label: "Journal" },
    { to: "/recipes", label: "Recipes" },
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