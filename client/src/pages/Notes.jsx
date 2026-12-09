import styles from '../styles/Notes.module.css'
import NavBar from '../components/NavBar.jsx'

function Notes() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <h1>Notes</h1>
      </div>
    </>
  )
}

export default Notes