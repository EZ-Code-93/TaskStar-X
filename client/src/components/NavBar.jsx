import { NavLink } from 'react-router'
import styles from '../styles/NavBar.module.css'

function NavBar() {
  return (
    <div className={styles.container}>
      <NavLink to="/">Home</NavLink>
      <NavLink to="/profile">Profile</NavLink>
      <NavLink to="/task">Task</NavLink>
      <NavLink to="/notes">Notes</NavLink>
      <NavLink to="/assistant">Assistant</NavLink>
      <NavLink to="/journal">Journal</NavLink>
    </div>
  )
}

export default NavBar