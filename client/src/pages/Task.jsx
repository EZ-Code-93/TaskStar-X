import styles from '../styles/Task.module.css'
import NavBar from '../components/NavBar.jsx'

function Task() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <h1>Task</h1>
      </div>
    </>
  )
}

export default Task